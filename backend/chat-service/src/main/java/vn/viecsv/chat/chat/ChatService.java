package vn.viecsv.chat.chat;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.viecsv.common.ApiException;
import vn.viecsv.common.realtime.RealtimePush;
import vn.viecsv.chat.chat.ChatDtos.ConversationSummary;
import vn.viecsv.chat.chat.ChatDtos.MessageView;
import vn.viecsv.chat.chat.RecruitmentClient.ApplicationRef;
import vn.viecsv.chat.user.Company;
import vn.viecsv.chat.user.CompanyRepository;
import vn.viecsv.chat.user.StudentProfile;
import vn.viecsv.chat.user.StudentProfileRepository;

/**
 * Nhắn tin giữa sinh viên và nhà tuyển dụng.
 *
 * Quy tắc mở cuộc trò chuyện:
 * - Sinh viên: phải có đơn ứng tuyển (chưa hủy) vào tin của nhà tuyển dụng đó.
 * - Nhà tuyển dụng: phải nhận (accepted) đơn ứng tuyển của sinh viên trước.
 * Đơn ứng tuyển do recruitment-service quản lý: mở từ đơn thì dịch vụ này gọi sang recruitment-service để kiểm tra.
 * Các cuộc trò chuyện mở từ việc chốt ứng viên trước đây (chức năng đã bỏ ngày 23/10/2026) vẫn dùng bình thường.
 * Cuộc trò chuyện đã mở thì hai bên nhắn qua lại bình thường, không cần dịch vụ nào khác.
 */
@Service
public class ChatService {

    private final ConversationRepository conversations;
    private final ChatMessageRepository messages;
    private final StudentProfileRepository students;
    private final CompanyRepository companies;
    private final RecruitmentClient recruitment;
    private final vn.viecsv.chat.user.UserRepository users;
    private final RealtimePush push;

    public ChatService(ConversationRepository conversations, ChatMessageRepository messages,
                       StudentProfileRepository students, CompanyRepository companies,
                       RecruitmentClient recruitment, vn.viecsv.chat.user.UserRepository users, RealtimePush push) {
        this.users = users;
        this.push = push;
        this.conversations = conversations;
        this.messages = messages;
        this.students = students;
        this.companies = companies;
        this.recruitment = recruitment;
    }

    // ---------------------------------------------------------------- trò chuyện

    @Transactional(readOnly = true)
    public List<ConversationSummary> list(Long uid, boolean student) {
        List<Conversation> convs = student ? conversations.findByStudent_UserId(uid) : conversations.findByCompany_UserId(uid);
        if (convs.isEmpty()) {
            return List.of();
        }
        Map<Long, ChatMessage> last = messages.findLastMessages(convs.stream().map(Conversation::getId).toList())
                .stream().collect(Collectors.toMap(m -> m.getConversation().getId(), Function.identity()));
        Map<Long, Long> unread = unreadMap(uid, student);
        return convs.stream()
                .sorted(Comparator.comparing(ChatService::activityAt).reversed())
                .map(c -> summary(c, uid, student, last.get(c.getId()), unread.getOrDefault(c.getId(), 0L)))
                .toList();
    }

    @Transactional(readOnly = true)
    public ConversationSummary get(Long uid, Long conversationId) {
        Conversation c = participant(uid, conversationId);
        return summaryOf(c, uid);
    }

    /** Mở cuộc trò chuyện từ một đơn ứng tuyển (đã có thì trả lại cuộc cũ). */
    @Transactional
    public ConversationSummary open(Long uid, boolean student, Long applicationId) {
        ApplicationRef a = recruitment.application(applicationId);
        if (!(student ? a.studentId() : a.companyId()).equals(uid)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy đơn ứng tuyển.");
        }
        if (student && "cancelled".equals(a.status())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Bạn đã rút hồ sơ này. Hãy ứng tuyển lại để nhắn tin với nhà tuyển dụng.");
        }
        Conversation existing = conversations.findByStudent_UserIdAndCompany_UserId(a.studentId(), a.companyId())
                .orElse(null);
        // Nhà tuyển dụng phải chốt (nhận) ứng viên mới được nhắn trước; sinh viên đã nhắn trước thì trả lời được
        if (!student && existing == null && !"accepted".equals(a.status())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Hãy nhận (chốt) ứng viên này trước khi nhắn tin.");
        }
        Conversation c = existing != null ? existing
                : create(a.studentId(), a.companyId(), "Ứng tuyển: " + a.jobTitle());
        return summaryOf(c, uid);
    }

    /**
     * Tin nhắn của cuộc trò chuyện. {@code after} = 0: 200 tin gần nhất; lớn hơn 0: chỉ tin mới hơn
     * (web gọi định kỳ vài giây một lần). Đọc xong thì đánh dấu đã đọc.
     */
    @Transactional
    public List<MessageView> messages(Long uid, Long conversationId, long after) {
        Conversation c = participant(uid, conversationId);
        List<ChatMessage> list;
        if (after > 0) {
            list = messages.findTop200ByConversation_IdAndIdGreaterThanOrderByIdAsc(c.getId(), after);
        } else {
            list = new ArrayList<>(messages.findTop200ByConversation_IdOrderByIdDesc(c.getId()));
            Collections.reverse(list);
        }
        // Vừa đọc xong: số tin chưa đọc đổi, báo cho các tab / máy khác của chính người này cập nhật theo
        if (!list.isEmpty() && c.markRead(uid, list.getLast().getId())) {
            push.push(uid, "unread:messages", "list:chat");
        }
        return list.stream().map(m -> view(m, uid)).toList();
    }

    @Transactional
    public MessageView send(Long uid, Long conversationId, String content) {
        Conversation c = participant(uid, conversationId);
        // Bên kia đã bị khóa hoặc đã xóa tài khoản thì không gửi tiếp được (vẫn đọc được tin cũ)
        Long partner = c.isStudent(uid) ? c.getCompany().getUserId() : c.getStudent().getUserId();
        users.findById(partner).filter(u -> u.getStatus() == vn.viecsv.chat.user.UserStatus.locked).ifPresent(u -> {
            throw new ApiException(HttpStatus.FORBIDDEN, "Tài khoản bên kia đã bị khóa hoặc đã xóa nên không gửi tin được nữa.", "PARTNER_UNAVAILABLE");
        });
        String text = content.trim();
        if (text.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Tin nhắn trống.");
        }
        Instant now = Instant.now();
        ChatMessage m = messages.save(new ChatMessage(c, uid, text, now));
        c.touch(now);
        c.markRead(uid, m.getId());
        // Báo ngay cho hai bên (sau khi giao dịch ghi xong): bên nhận thấy tin mới và số chưa đọc tăng,
        // bên gửi (các tab khác) thấy tin vừa gửi. Mỗi bên tự gọi lại API để lấy dữ liệu.
        push.push(partner, "chat:" + c.getId(), "list:chat", "unread:messages");
        push.push(uid, "chat:" + c.getId(), "list:chat");
        return view(m, uid);
    }

    @Transactional(readOnly = true)
    public long unread(Long uid, boolean student) {
        return unreadMap(uid, student).values().stream().mapToLong(Long::longValue).sum();
    }

    // ----------------------------------------------------------------

    /**
     * Tên hai bên lấy từ bản sao hồ sơ. Bản sao chưa kịp tới (tài khoản vừa tạo, sự kiện còn trong Kafka)
     * thì báo bận để người dùng thử lại sau giây lát.
     */
    private Conversation create(Long studentId, Long companyId, String topic) {
        StudentProfile student = students.findById(studentId).orElseThrow(ChatService::notSyncedYet);
        Company company = companies.findById(companyId).orElseThrow(ChatService::notSyncedYet);
        return conversations.save(new Conversation(student, company, topic, Instant.now()));
    }

    private static ApiException notSyncedYet() {
        return new ApiException(HttpStatus.SERVICE_UNAVAILABLE,
                "Hệ thống đang đồng bộ dữ liệu, vui lòng thử lại sau giây lát.", "SERVICE_UNAVAILABLE");
    }

    private Conversation participant(Long uid, Long conversationId) {
        return conversations.findById(conversationId)
                .filter(c -> c.isStudent(uid) || c.isCompany(uid))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy cuộc trò chuyện."));
    }

    private ConversationSummary summaryOf(Conversation c, Long uid) {
        boolean student = c.isStudent(uid);
        ChatMessage last = messages.findLastMessages(List.of(c.getId())).stream().findFirst().orElse(null);
        return summary(c, uid, student, last, unreadMap(uid, student).getOrDefault(c.getId(), 0L));
    }

    private Map<Long, Long> unreadMap(Long uid, boolean student) {
        List<Object[]> rows = student ? messages.unreadForStudent(uid) : messages.unreadForCompany(uid);
        return rows.stream().collect(Collectors.toMap(r -> (Long) r[0], r -> (Long) r[1]));
    }

    private static ConversationSummary summary(Conversation c, Long uid, boolean student, ChatMessage last, long unread) {
        String partnerName;
        String partnerDetail;
        Long partnerCompanyId;
        Long partnerId;
        if (student) {
            Company co = c.getCompany();
            partnerId = co.getUserId();
            partnerName = co.getCompanyName();
            partnerDetail = co.getCity();
            partnerCompanyId = co.getUserId();
        } else {
            StudentProfile s = c.getStudent();
            partnerId = s.getUserId();
            partnerName = s.getFullName();
            partnerDetail = Stream.of(s.getMajor(), s.getSchool())
                    .filter(x -> x != null && !x.isBlank())
                    .collect(Collectors.joining(" · "));
            partnerCompanyId = null;
        }
        // Hồ sơ có thể chưa điền thành phố / trường / ngành: để trống thì trả null, không lỗi
        return new ConversationSummary(c.getId(), partnerId, partnerName,
                partnerDetail == null || partnerDetail.isBlank() ? null : partnerDetail,
                partnerCompanyId, c.getTopic(),
                last == null ? null : last.getContent(),
                last != null && last.getSenderId().equals(uid),
                last == null ? null : last.getCreatedAt(),
                unread, c.getCreatedAt());
    }

    private static Instant activityAt(Conversation c) {
        return c.getLastMessageAt() != null ? c.getLastMessageAt() : c.getCreatedAt();
    }

    private static MessageView view(ChatMessage m, Long uid) {
        return new MessageView(m.getId(), m.getSenderId().equals(uid), m.getContent(), m.getCreatedAt());
    }
}
