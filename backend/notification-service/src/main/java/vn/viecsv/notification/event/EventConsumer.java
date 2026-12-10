package vn.viecsv.notification.event;

import java.time.Instant;
import java.util.UUID;
import org.apache.kafka.clients.consumer.ConsumerRecord;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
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
 * Xử lý lỗi (ví dụ database không trả lời) thì thử lại giãn dần, vẫn lỗi thì cất vào hàng đợi lỗi (KafkaErrorConfig);
 * dịch vụ này tắt thì sự kiện chờ trong Kafka và được xử lý khi bật lại, nên thông báo và email không mất.
 * Sự kiện có thể tới hai lần, ProcessedEvents giữ cho thông báo và email không bị lặp.
 */
@Component
public class EventConsumer {

    private final JsonMapper json;
    private final UserRepository users;
    private final NotificationService notifications;
    private final NotificationMailer mailer;
    private final EmailSender emailSender;
    private final ProcessedEvents processed;
    private final TransactionTemplate tx;

    public EventConsumer(JsonMapper json, UserRepository users, NotificationService notifications,
                         NotificationMailer mailer, EmailSender emailSender, ProcessedEvents processed,
                         PlatformTransactionManager transactions) {
        this.json = json;
        this.users = users;
        this.notifications = notifications;
        this.mailer = mailer;
        this.emailSender = emailSender;
        this.processed = processed;
        this.tx = new TransactionTemplate(transactions);
    }

    @KafkaListener(topics = Topics.IDENTITY_USER)
    @Transactional
    public void onUser(String payload) {
        UserEvent e = json.readValue(payload, UserEvent.class);
        Instant now = Instant.now();
        users.findById(e.userId()).ifPresentOrElse(u -> u.sync(e.email(), now),
                () -> users.save(new User(e.userId(), e.email(), UserRole.valueOf(e.role()), now)));
    }

    @KafkaListener(topics = Topics.NOTIFICATION_REQUESTED)
    public void onNotification(ConsumerRecord<String, String> record) {
        NotificationEvent e = json.readValue(record.value(), NotificationEvent.class);
        UUID id = ProcessedEvents.idOf(record);
        // Ghi nhận mã sự kiện và tạo thông báo trong cùng transaction: lỗi thì bỏ cả hai, lần giao lại làm từ đầu
        boolean fresh = Boolean.TRUE.equals(tx.execute(status -> {
            if (!processed.mark(id)) {
                return false;
            }
            if (e.toAdmins()) {
                notifications.notifyAdmins(e.type(), e.title(), e.body(), e.link());
            } else {
                notifications.notify(e.userId(), e.type(), e.title(), e.body(), e.link());
            }
            return true;
        }));
        if (fresh && !e.toAdmins()) {
            // Việc quan trọng thì gửi thêm email (xem NotificationMailer). Thời điểm sự kiện lên Kafka được truyền vào
            // để không gửi email cho sự kiện cũ được đọc lại
            mailer.mail(e.userId(), e.type(), e.title(), e.body(), e.link(), Instant.ofEpochMilli(record.timestamp()));
        }
    }

    @KafkaListener(topics = Topics.EMAIL_REQUESTED)
    public void onEmail(ConsumerRecord<String, String> record) {
        UUID id = ProcessedEvents.idOf(record);
        if (processed.seen(id)) {
            return;
        }
        EmailEvent e = json.readValue(record.value(), EmailEvent.class);
        // Gửi lỗi thì ném ra ngoài: chưa ghi nhận nên được thử lại
        emailSender.send(e.to(), e.subject(), e.html(), e.devSummary());
        processed.mark(id);
    }
}
