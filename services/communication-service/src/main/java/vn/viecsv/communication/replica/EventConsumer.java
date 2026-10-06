package vn.viecsv.communication.replica;

import java.time.Instant;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.kafka.support.KafkaHeaders;
import org.springframework.messaging.handler.annotation.Header;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;
import vn.viecsv.common.events.CityEvent;
import vn.viecsv.common.events.CompanyEvent;
import vn.viecsv.common.events.EmailEvent;
import vn.viecsv.common.events.NotificationEvent;
import vn.viecsv.common.events.StudentEvent;
import vn.viecsv.common.events.Topics;
import vn.viecsv.common.events.UserEvent;
import vn.viecsv.communication.mail.EmailSender;
import vn.viecsv.communication.notification.NotificationMailer;
import vn.viecsv.communication.notification.NotificationService;
import vn.viecsv.communication.user.AdminProfile;
import vn.viecsv.communication.user.AdminProfileRepository;
import vn.viecsv.communication.user.Company;
import vn.viecsv.communication.user.CompanyRepository;
import vn.viecsv.communication.user.StudentProfile;
import vn.viecsv.communication.user.StudentProfileRepository;
import vn.viecsv.communication.user.User;
import vn.viecsv.communication.user.UserRepository;
import vn.viecsv.communication.user.UserRole;
import vn.viecsv.communication.user.UserStatus;

/**
 * Nhận sự kiện từ Kafka (Consumer):
 * - identity.user, identity.student, identity.company: cập nhật bản sao tài khoản và hồ sơ, để hiện tên
 *   người trò chuyện mà không phải gọi sang identity-service.
 * - notification.requested: tạo thông báo cho người dùng.
 * - email.requested: gửi email qua Brevo.
 *
 * Xử lý lỗi (ví dụ Brevo không trả lời) thì Kafka giao lại sự kiện; dịch vụ này tắt thì sự kiện chờ trong Kafka
 * và được xử lý khi bật lại, nên thông báo và email không mất.
 */
@Component
public class EventConsumer {

    private final JsonMapper json;
    private final UserRepository users;
    private final StudentProfileRepository students;
    private final CompanyRepository companies;
    private final AdminProfileRepository admins;
    private final NotificationService notifications;
    private final NotificationMailer mailer;
    private final EmailSender emailSender;

    public EventConsumer(JsonMapper json, UserRepository users, StudentProfileRepository students,
                         CompanyRepository companies, AdminProfileRepository admins,
                         NotificationService notifications, EmailSender emailSender,
                         NotificationMailer mailer) {
        this.json = json;
        this.users = users;
        this.students = students;
        this.companies = companies;
        this.admins = admins;
        this.notifications = notifications;
        this.emailSender = emailSender;
        this.mailer = mailer;
    }

    @KafkaListener(topics = Topics.IDENTITY_USER)
    @Transactional
    public void onUser(String payload) {
        UserEvent e = json.readValue(payload, UserEvent.class);
        UserRole role = UserRole.valueOf(e.role());
        User u = users.findById(e.userId()).orElseGet(() -> users.save(new User(e.userId(), e.email(), role)));
        u.sync(e.email(), UserStatus.valueOf(e.status()), e.lockReason(), e.chatLocked(), e.chatLockReason(),
                Instant.now());
        if (role == UserRole.admin && e.name() != null) {
            admins.findById(e.userId())
                    .ifPresentOrElse(a -> a.setFullName(e.name()),
                            () -> admins.save(new AdminProfile(e.userId(), e.name())));
        }
    }

    @KafkaListener(topics = Topics.IDENTITY_STUDENT)
    @Transactional
    public void onStudent(String payload) {
        StudentEvent e = json.readValue(payload, StudentEvent.class);
        StudentProfile p = students.findById(e.userId())
                .orElseGet(() -> students.save(new StudentProfile(e.userId(), e.fullName())));
        p.sync(e.fullName(), e.school(), e.major());
    }

    @KafkaListener(topics = Topics.IDENTITY_COMPANY)
    @Transactional
    public void onCompany(String payload) {
        CompanyEvent e = json.readValue(payload, CompanyEvent.class);
        Company c = companies.findById(e.userId())
                .orElseGet(() -> companies.save(new Company(e.userId(), e.companyName())));
        c.sync(e.companyName(), e.city());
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

    /** Danh mục thành phố đổi tên: sửa theo trong bản sao doanh nghiệp (hiện cạnh tên ở khung chat). */
    @KafkaListener(topics = Topics.RECRUITMENT_CITY)
    @Transactional
    public void onCity(String payload) {
        CityEvent e = json.readValue(payload, CityEvent.class);
        if (CityEvent.SAVED.equals(e.type()) && e.oldName() != null) {
            companies.renameCity(e.oldName(), e.name());
        }
    }
}
