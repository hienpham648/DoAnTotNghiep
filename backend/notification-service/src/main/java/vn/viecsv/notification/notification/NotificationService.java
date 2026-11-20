package vn.viecsv.notification.notification;

import java.time.Instant;
import java.util.List;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.viecsv.common.realtime.RealtimePush;
import vn.viecsv.notification.user.UserRepository;
import vn.viecsv.notification.user.UserRole;

/**
 * Tạo và đọc thông báo. Thông báo được tạo khi nhận sự kiện notification.requested từ Kafka
 * (xem EventConsumer); các dịch vụ khác không ghi trực tiếp vào bảng notifications.
 */
@Service
public class NotificationService {

    public record NotificationView(Long id, String type, String title, String body, String link, boolean read,
                                   Instant createdAt) {
    }

    /** email: địa chỉ sẽ nhận thư (email đăng nhập của tài khoản). */
    public record EmailSettingView(boolean enabled, String email) {
    }

    public record EmailSettingRequest(boolean enabled) {
    }

    /** Kênh báo số thông báo chưa xem của một người đã đổi (web: refreshUnread('notifications')). */
    private static final String CHANNEL = "unread:notifications";

    private final NotificationRepository notifications;
    private final UserRepository users;
    private final EmailSettingRepository emailSettings;
    private final RealtimePush push;

    public NotificationService(NotificationRepository notifications, UserRepository users,
                               EmailSettingRepository emailSettings, RealtimePush push) {
        this.push = push;
        this.notifications = notifications;
        this.users = users;
        this.emailSettings = emailSettings;
    }

    // ---------------------------------------------------------------- email khi có việc quan trọng

    @Transactional(readOnly = true)
    public EmailSettingView emailSetting(Long userId) {
        boolean enabled = emailSettings.findById(userId).map(EmailSetting::isEnabled).orElse(true);
        return new EmailSettingView(enabled, users.findById(userId).map(u -> u.getEmail()).orElse(null));
    }

    @Transactional
    public EmailSettingView setEmailSetting(Long userId, boolean enabled) {
        Instant now = Instant.now();
        emailSettings.findById(userId).ifPresentOrElse(s -> s.set(enabled, now),
                () -> emailSettings.save(new EmailSetting(userId, enabled, now)));
        return new EmailSettingView(enabled, users.findById(userId).map(u -> u.getEmail()).orElse(null));
    }

    // ---------------------------------------------------------------- thông báo ở cái chuông

    /** Gửi thông báo cho một người. */
    @Transactional
    public void notify(Long userId, String type, String title, String body, String link) {
        notifications.save(new Notification(userId, type, title, body, link, Instant.now()));
        // Báo ngay cho cái chuông của người nhận (sau khi ghi xong), web tự gọi lại API lấy số chưa xem
        push.push(userId, CHANNEL);
    }

    /** Gửi cho mọi quản trị viên (ví dụ có tin mới chờ duyệt). Danh sách quản trị viên lấy từ bản sao tài khoản. */
    @Transactional
    public void notifyAdmins(String type, String title, String body, String link) {
        Instant now = Instant.now();
        List<Long> adminIds = users.findByRole(UserRole.admin).stream().map(a -> a.getId()).toList();
        adminIds.forEach(id -> notifications.save(new Notification(id, type, title, body, link, now)));
        push.push(adminIds, CHANNEL);
    }

    @Transactional(readOnly = true)
    public List<NotificationView> latest(Long userId, int limit) {
        return notifications.findByUserIdOrderByIdDesc(userId, PageRequest.of(0, Math.clamp(limit, 1, 50))).stream()
                .map(n -> new NotificationView(n.getId(), n.getType(), n.getTitle(), n.getBody(), n.getLink(),
                        n.getReadAt() != null, n.getCreatedAt()))
                .toList();
    }

    @Transactional(readOnly = true)
    public long unread(Long userId) {
        return notifications.countByUserIdAndReadAtIsNull(userId);
    }

    @Transactional
    public void markAllRead(Long userId) {
        notifications.markAllRead(userId, Instant.now());
        push.push(userId, CHANNEL); // các tab / máy khác của người này tắt dấu đỏ theo
    }

    @Transactional
    public void markRead(Long userId, Long id) {
        notifications.markRead(id, userId, Instant.now());
        push.push(userId, CHANNEL);
    }
}
