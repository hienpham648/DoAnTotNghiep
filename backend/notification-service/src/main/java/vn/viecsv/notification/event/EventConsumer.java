package vn.viecsv.notification.event;

import java.time.Instant;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.kafka.support.KafkaHeaders;
import org.springframework.messaging.handler.annotation.Header;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;
import vn.viecsv.common.events.EmailEvent;
import vn.viecsv.common.events.NotificationEvent;
import vn.viecsv.common.events.Topics;
import vn.viecsv.common.events.UserEvent;
import vn.viecsv.notification.mail.EmailSender;
import vn.viecsv.notification.notification.NotificationMailer;
import vn.viecsv.notification.notification.NotificationService;
import vn.viecsv.notification.user.User;
import vn.viecsv.notification.user.UserRepository;
import vn.viecsv.notification.user.UserRole;

/**
 * Nhận sự kiện từ Kafka (Consumer):
 * - identity.user: cập nhật bản sao tài khoản (email, vai trò).
 * - notification.requested: mọi dịch vụ gửi yêu cầu tạo thông báo vào đây; việc quan trọng thì gửi thêm email.
 * - email.requested: gửi email qua Brevo (mã OTP do identity-service yêu cầu).
 *
 * Xử lý lỗi (ví dụ database không trả lời) thì Kafka giao lại sự kiện; dịch vụ này tắt thì sự kiện chờ trong Kafka
 * và được xử lý khi bật lại, nên thông báo và email không mất.
 */
@Component
public class EventConsumer {

    private final JsonMapper json;
    private final UserRepository users;
    private final NotificationService notifications;
    private final NotificationMailer mailer;
    private final EmailSender emailSender;

    public EventConsumer(JsonMapper json, UserRepository users, NotificationService notifications,
                         NotificationMailer mailer, EmailSender emailSender) {
        this.json = json;
        this.users = users;
        this.notifications = notifications;
        this.mailer = mailer;
        this.emailSender = emailSender;
    }

    @KafkaListener(topics = Topics.IDENTITY_USER)
    @Transactional
    public void onUser(String payload) {
        UserEvent e = json.readValue(payload, UserEvent.class);
        Instant now = Instant.now();
        users.findById(e.userId()).ifPresentOrElse(u -> u.sync(e.email(), now),
                () -> users.save(new User(e.userId(), e.email(), UserRole.valueOf(e.role()), now)));
    }

    /** sentAt: thời điểm sự kiện được phát lên Kafka, để không gửi email cho sự kiện cũ được phát lại. */
    @KafkaListener(topics = Topics.NOTIFICATION_REQUESTED)
    public void onNotification(String payload, @Header(KafkaHeaders.RECEIVED_TIMESTAMP) long sentAt) {
        NotificationEvent e = json.readValue(payload, NotificationEvent.class);
        if (e.toAdmins()) {
            notifications.notifyAdmins(e.type(), e.title(), e.body(), e.link());
        } else {
            notifications.notify(e.userId(), e.type(), e.title(), e.body(), e.link());
            // Việc quan trọng thì gửi thêm email (xem NotificationMailer)
            mailer.mail(e.userId(), e.type(), e.title(), e.body(), e.link(), Instant.ofEpochMilli(sentAt));
        }
    }

    @KafkaListener(topics = Topics.EMAIL_REQUESTED)
    public void onEmail(String payload) {
        EmailEvent e = json.readValue(payload, EmailEvent.class);
        emailSender.send(e.to(), e.subject(), e.html(), e.devSummary());
    }
}
