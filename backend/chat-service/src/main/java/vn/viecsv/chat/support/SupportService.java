package vn.viecsv.chat.support;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.viecsv.common.ApiException;
import vn.viecsv.common.realtime.RealtimePush;
import vn.viecsv.chat.support.SupportDtos.MessageView;
import vn.viecsv.chat.support.SupportDtos.ThreadSummary;
import vn.viecsv.chat.user.AdminProfile;
import vn.viecsv.chat.user.AdminProfileRepository;
import vn.viecsv.chat.user.User;
import vn.viecsv.chat.user.UserNames;
import vn.viecsv.chat.user.UserRepository;
import vn.viecsv.chat.user.UserRole;
import vn.viecsv.chat.user.UserStatus;

/**
 * Liên hệ quản trị viên: mỗi sinh viên / nhà tuyển dụng một cuộc trò chuyện với "Quản trị viên"
 * (hộp thư chung). Dùng được mọi lúc, kể cả khi tài khoản bị khóa.
 */
@Service
public class SupportService {

    private final SupportThreadRepository threads;
    private final SupportMessageRepository messages;
    private final UserRepository users;
    private final UserNames names;
    private final AdminProfileRepository admins;
    private final RealtimePush push;

    public SupportService(SupportThreadRepository threads, SupportMessageRepository messages,
                          UserRepository users, UserNames names, AdminProfileRepository admins, RealtimePush push) {
        this.admins = admins;
        this.push = push;
        this.threads = threads;
        this.messages = messages;
        this.users = users;
        this.names = names;
    }

    // ---------------------------------------------------------------- phía người dùng

    /** Tin nhắn của người dùng với quản trị viên (chưa từng nhắn thì trống). Đọc xong đánh dấu đã đọc. */
    @Transactional
    public List<MessageView> myMessages(Long uid, long after) {
        return threads.findByUser_Id(uid)
                .map(t -> read(t, false, uid, after))
                .orElse(List.of());
    }

    @Transactional
    public MessageView send(Long uid, String content) {
        User me = user(uid);
        // Chỉ tài khoản đang bị khóa mới nhắn được cho quản trị viên (để giải trình). Tài khoản bình thường
        // dùng mục Góp ý (nhà tuyển dụng) hoặc Báo xấu (sinh viên).
        if (me.getStatus() != UserStatus.locked) {
            throw new ApiException(HttpStatus.FORBIDDEN,
                    "Mục nhắn tin với quản trị viên chỉ dành cho tài khoản đang bị khóa.", "SUPPORT_CLOSED");
        }
        // Bị khóa tin nhắn (spam / quấy rối quản trị viên): vẫn đọc được, không gửi được
        if (me.isChatLocked()) {
            throw new ApiException(HttpStatus.FORBIDDEN,
                    "Bạn đã bị khóa nhắn tin với quản trị viên" + (me.getChatLockReason() != null ? " (lý do: " + me.getChatLockReason() + ")" : "") + ".",
                    "CHAT_LOCKED");
        }
        SupportThread t = threads.findByUser_Id(uid).orElseGet(() -> threads.save(new SupportThread(user(uid), Instant.now())));
        return post(t, uid, false, content);
    }

    @Transactional(readOnly = true)
    public long myUnread(Long uid) {
        return messages.unreadForUser(uid);
    }

    // ---------------------------------------------------------------- phía quản trị

    @Transactional(readOnly = true)
    public List<ThreadSummary> list() {
        List<SupportThread> all = threads.findAll();
        if (all.isEmpty()) {
            return List.of();
        }
        Map<Long, SupportMessage> last = messages.findLastMessages(all.stream().map(SupportThread::getId).toList())
                .stream().collect(Collectors.toMap(m -> m.getThread().getId(), Function.identity()));
        Map<Long, Long> unread = unreadMap();
        return all.stream()
                .sorted(Comparator.comparing(SupportService::activityAt).reversed())
                .map(t -> summary(t, last.get(t.getId()), unread.getOrDefault(t.getId(), 0L)))
                .toList();
    }

    @Transactional(readOnly = true)
    public ThreadSummary get(Long threadId) {
        return summaryOf(thread(threadId));
    }

    /**
     * Quản trị viên mở cuộc trao đổi giải trình với một tài khoản đang bị khóa (chưa có thì tạo).
     * Không có kênh nhắn tin chung giữa quản trị viên với sinh viên, nhà tuyển dụng: chỉ tài khoản bị khóa mới giải trình.
     */
    @Transactional
    public ThreadSummary openForUser(Long userId) {
        User u = user(userId);
        if (u.getRole() == UserRole.admin) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Không thể nhắn tin với tài khoản quản trị viên.");
        }
        requireLocked(u);
        SupportThread t = threads.findByUser_Id(userId).orElseGet(() -> threads.save(new SupportThread(u, Instant.now())));
        return summaryOf(t);
    }

    @Transactional
    public List<MessageView> adminMessages(Long adminId, Long threadId, long after) {
        return read(thread(threadId), true, adminId, after);
    }

    /** Quản trị viên trả lời giải trình. Tài khoản đã được mở khóa thì cuộc trao đổi chỉ còn để xem lại. */
    @Transactional
    public MessageView adminSend(Long adminId, Long threadId, String content) {
        SupportThread t = thread(threadId);
        requireLocked(t.getUser());
        return post(t, adminId, true, content);
    }

    /** Chỉ trao đổi với tài khoản đang bị khóa (giải trình, kháng nghị). */
    private static void requireLocked(User u) {
        if (u.getStatus() != UserStatus.locked) {
            throw new ApiException(HttpStatus.FORBIDDEN,
                    "Chỉ trao đổi được với tài khoản đang bị khóa. Tài khoản này không bị khóa nên cuộc trao đổi chỉ còn để xem lại.",
                    "SUPPORT_CLOSED");
        }
    }

    @Transactional(readOnly = true)
    public long adminUnread() {
        return unreadMap().values().stream().mapToLong(Long::longValue).sum();
    }

    // ----------------------------------------------------------------

    private List<MessageView> read(SupportThread t, boolean admin, Long viewerId, long after) {
        List<SupportMessage> list;
        if (after > 0) {
            list = messages.findTop200ByThread_IdAndIdGreaterThanOrderByIdAsc(t.getId(), after);
        } else {
            list = new ArrayList<>(messages.findTop200ByThread_IdOrderByIdDesc(t.getId()));
            Collections.reverse(list);
        }
        // Vừa đọc xong thì số tin chưa đọc đổi: báo để các tab / máy khác (hoặc các quản trị viên khác) cập nhật
        if (!list.isEmpty() && t.markRead(admin, list.getLast().getId())) {
            if (admin) {
                push.push(adminIds(), "unread:adminSupport", "list:adminSupport");
            } else {
                push.push(t.getUser().getId(), "unread:support");
            }
        }
        Map<Long, String> adminNames = new HashMap<>();
        return list.stream().map(m -> view(m, admin, adminNames)).toList();
    }

    private MessageView post(SupportThread t, Long senderId, boolean admin, String content) {
        String text = content.trim();
        if (text.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Tin nhắn trống.");
        }
        Instant now = Instant.now();
        SupportMessage m = messages.save(new SupportMessage(t, senderId, admin, text, now));
        t.touch(now);
        t.markRead(admin, m.getId());
        // Báo ngay cho bên kia (sau khi giao dịch ghi xong), mỗi bên tự gọi lại API để lấy tin
        String thread = "adminSupport:" + t.getId();
        if (admin) {
            push.push(t.getUser().getId(), "support:me", "unread:support");
            push.push(adminIds(), thread, "list:adminSupport");
        } else {
            push.push(adminIds(), thread, "list:adminSupport", "unread:adminSupport");
            push.push(t.getUser().getId(), "support:me");
        }
        return view(m, admin, new HashMap<>());
    }

    /** Mã mọi quản trị viên (lấy từ bản sao hồ sơ quản trị viên): hộp thư giải trình là hộp thư chung. */
    private List<Long> adminIds() {
        return admins.findAll().stream().map(AdminProfile::getUserId).toList();
    }

    private MessageView view(SupportMessage m, boolean viewerIsAdmin, Map<Long, String> adminNames) {
        String sender = m.isFromAdmin() && m.getSenderId() != null
                ? adminNames.computeIfAbsent(m.getSenderId(), id -> users.findById(id).map(names::of).orElse("Quản trị viên"))
                : null;
        return new MessageView(m.getId(), m.isFromAdmin() == viewerIsAdmin, m.isFromAdmin(), sender,
                m.getContent(), m.getCreatedAt());
    }

    private ThreadSummary summaryOf(SupportThread t) {
        SupportMessage last = messages.findLastMessages(List.of(t.getId())).stream().findFirst().orElse(null);
        return summary(t, last, unreadMap().getOrDefault(t.getId(), 0L));
    }

    private ThreadSummary summary(SupportThread t, SupportMessage last, long unread) {
        User u = t.getUser();
        boolean locked = u.getStatus() == UserStatus.locked;
        return new ThreadSummary(t.getId(), u.getId(), names.of(u), u.getEmail(), u.getRole().name(), locked,
                locked ? u.getLockReason() : null, u.isChatLocked(), u.getChatLockReason(),
                last == null ? null : last.getContent(),
                last != null && last.isFromAdmin(),
                last == null ? null : last.getCreatedAt(),
                unread, t.getCreatedAt());
    }

    private Map<Long, Long> unreadMap() {
        return messages.unreadForAdmin().stream().collect(Collectors.toMap(r -> (Long) r[0], r -> (Long) r[1]));
    }

    private static Instant activityAt(SupportThread t) {
        return t.getLastMessageAt() != null ? t.getLastMessageAt() : t.getCreatedAt();
    }

    private SupportThread thread(Long id) {
        return threads.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy cuộc trò chuyện."));
    }

    private User user(Long id) {
        return users.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy tài khoản."));
    }
}
