package vn.viecsv.backend.chat;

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
import vn.viecsv.backend.notification.NotificationService;
import vn.viecsv.backend.chat.ChatDtos.ConversationSummary;
import vn.viecsv.backend.chat.ChatDtos.MessageView;
import vn.viecsv.backend.chat.ChatDtos.PickStatus;
import vn.viecsv.backend.chat.ChatDtos.PickView;
import vn.viecsv.backend.common.ApiException;
import vn.viecsv.backend.job.Application;
import vn.viecsv.backend.job.ApplicationRepository;
import vn.viecsv.backend.job.JobEnums.ApplicationStatus;
import vn.viecsv.backend.job.JobEnums.JobStatus;
import vn.viecsv.backend.post.StudentPost;
import vn.viecsv.backend.post.StudentPostRepository;
import vn.viecsv.backend.user.Company;
import vn.viecsv.backend.user.CompanyRepository;
import vn.viecsv.backend.user.StudentProfile;
import vn.viecsv.backend.user.VerificationStatus;

/**
 * Chốt ứng viên và nhắn tin giữa sinh viên, nhà tuyển dụng.
 *
 * Quy tắc mở cuộc trò chuyện:
 * - Sinh viên: phải có đơn ứng tuyển (chưa hủy) vào tin của nhà tuyển dụng đó.
 * - Nhà tuyển dụng: phải chốt ứng viên trước, bằng cách chốt từ tin tìm việc của sinh viên
 *   hoặc nhận (accepted) đơn ứng tuyển.
 * Cuộc trò chuyện đã mở thì hai bên nhắn qua lại bình thường.
 */
@Service
public class ChatService {

    private final ConversationRepository conversations;
    private final ChatMessageRepository messages;
    private final CandidatePickRepository picks;
    private final ApplicationRepository applications;
    private final StudentPostRepository posts;
    private final CompanyRepository companies;

    private final NotificationService notifications;

    public ChatService(ConversationRepository conversations, ChatMessageRepository messages,
                       CandidatePickRepository picks, ApplicationRepository applications,
                       StudentPostRepository posts, CompanyRepository companies,
                       NotificationService notifications) {
        this.conversations = conversations;
        this.messages = messages;
        this.picks = picks;
        this.applications = applications;
        this.posts = posts;
        this.companies = companies;
        this.notifications = notifications;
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
        Application a = applications.findById(applicationId)
                .filter(x -> student
                        ? x.getStudent().getUserId().equals(uid)
                        : x.getJob().getCompany().getUserId().equals(uid))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy đơn ứng tuyển."));
        if (student && a.getStatus() == ApplicationStatus.cancelled) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Bạn đã hủy đơn này. Hãy ứng tuyển lại để nhắn tin với nhà tuyển dụng.");
        }
        Conversation existing = conversations
                .findByStudent_UserIdAndCompany_UserId(a.getStudent().getUserId(), a.getJob().getCompany().getUserId())
                .orElse(null);
        // Nhà tuyển dụng phải chốt (nhận) ứng viên mới được nhắn trước; sinh viên đã nhắn trước thì trả lời được
        if (!student && existing == null && a.getStatus() != ApplicationStatus.accepted) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Hãy nhận (chốt) ứng viên này trước khi nhắn tin.");
        }
        Conversation c = existing != null ? existing
                : conversations.save(new Conversation(a.getStudent(), a.getJob().getCompany(),
                        "Ứng tuyển: " + a.getJob().getTitle(), Instant.now()));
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
        if (!list.isEmpty()) {
            c.markRead(uid, list.getLast().getId());
        }
        return list.stream().map(m -> view(m, uid)).toList();
    }

    @Transactional
    public MessageView send(Long uid, Long conversationId, String content) {
        Conversation c = participant(uid, conversationId);
        String text = content.trim();
        if (text.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Tin nhắn trống.");
        }
        Instant now = Instant.now();
        ChatMessage m = messages.save(new ChatMessage(c, uid, text, now));
        c.touch(now);
        c.markRead(uid, m.getId());
        return view(m, uid);
    }

    @Transactional(readOnly = true)
    public long unread(Long uid, boolean student) {
        return unreadMap(uid, student).values().stream().mapToLong(Long::longValue).sum();
    }

    // ---------------------------------------------------------------- chốt ứng viên (nhà tuyển dụng)

    /** Chốt sinh viên của một tin tìm việc và mở cuộc trò chuyện. Chốt lại lần nữa không lỗi. */
    @Transactional
    public PickView pick(Long companyId, Long postId) {
        StudentPost post = posts.findById(postId)
                .filter(p -> p.getStatus() == JobStatus.approved)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy tin tìm việc."));
        Company company = companies.findById(companyId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy hồ sơ nhà tuyển dụng."));
        StudentProfile student = post.getStudent();
        // Chốt lại người đã chốt thì không sao; chốt người mới thì doanh nghiệp phải được xác minh
        if (company.getVerificationStatus() != VerificationStatus.verified
                && picks.findByCompany_UserIdAndStudent_UserId(companyId, student.getUserId()).isEmpty()) {
            throw new ApiException(HttpStatus.FORBIDDEN,
                    "Doanh nghiệp chưa được xác minh nên chưa chốt ứng viên được. Hãy cập nhật hồ sơ doanh nghiệp và chờ quản trị viên xác minh.",
                    "COMPANY_NOT_VERIFIED");
        }
        Instant now = Instant.now();
        CandidatePick existing = picks.findByCompany_UserIdAndStudent_UserId(companyId, student.getUserId()).orElse(null);
        CandidatePick pick = existing != null ? existing : picks.save(new CandidatePick(company, post, now));
        Conversation c = conversations.findByStudent_UserIdAndCompany_UserId(student.getUserId(), companyId)
                .orElseGet(() -> conversations.save(new Conversation(student, company,
                        "Chốt từ tin tìm việc: " + post.getTitle(), now)));
        // Chỉ báo lần chốt đầu tiên
        if (existing == null) {
            notifications.notify(student.getUserId(), "picked", "Nhà tuyển dụng đã chốt bạn",
                    company.getCompanyName() + " quan tâm tin \"" + post.getTitle() + "\" và có thể nhắn tin cho bạn.",
                    "/student/messages/" + c.getId());
        }
        return pickView(pick, c.getId());
    }

    @Transactional(readOnly = true)
    public List<PickView> picks(Long companyId) {
        Map<Long, Long> convByStudent = conversations.findByCompany_UserId(companyId).stream()
                .collect(Collectors.toMap(c -> c.getStudent().getUserId(), Conversation::getId));
        return picks.findByCompany_UserIdOrderByCreatedAtDesc(companyId).stream()
                .map(p -> pickView(p, convByStudent.get(p.getStudent().getUserId())))
                .toList();
    }

    @Transactional(readOnly = true)
    public PickStatus pickStatus(Long companyId, Long postId) {
        StudentPost post = posts.findById(postId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy tin tìm việc."));
        Long studentId = post.getStudent().getUserId();
        boolean picked = picks.findByCompany_UserIdAndStudent_UserId(companyId, studentId).isPresent();
        Long convId = picked
                ? conversations.findByStudent_UserIdAndCompany_UserId(studentId, companyId).map(Conversation::getId).orElse(null)
                : null;
        boolean verified = companies.findById(companyId)
                .map(c -> c.getVerificationStatus() == VerificationStatus.verified).orElse(false);
        return new PickStatus(picked, convId, verified);
    }

    // ----------------------------------------------------------------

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
        if (student) {
            Company co = c.getCompany();
            partnerName = co.getCompanyName();
            partnerDetail = co.getCity();
            partnerCompanyId = co.getUserId();
        } else {
            StudentProfile s = c.getStudent();
            partnerName = s.getFullName();
            partnerDetail = Stream.of(s.getMajor(), s.getSchool())
                    .filter(x -> x != null && !x.isBlank())
                    .collect(Collectors.joining(" · "));
            partnerCompanyId = null;
        }
        // Hồ sơ có thể chưa điền thành phố / trường / ngành: để trống thì trả null, không lỗi
        return new ConversationSummary(c.getId(), partnerName,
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

    private static PickView pickView(CandidatePick p, Long conversationId) {
        StudentProfile s = p.getStudent();
        StudentPost post = p.getPost();
        return new PickView(p.getId(), s.getFullName(), s.getSchool(), s.getMajor(),
                post == null ? null : post.getId(), post == null ? null : post.getTitle(),
                post != null && post.getStatus() == JobStatus.approved,
                p.getCreatedAt(), conversationId);
    }
}
