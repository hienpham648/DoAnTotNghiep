package vn.viecsv.chat.replica;

import java.time.Instant;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;
import vn.viecsv.common.events.CityEvent;
import vn.viecsv.common.events.CompanyEvent;
import vn.viecsv.common.events.StudentEvent;
import vn.viecsv.common.events.Topics;
import vn.viecsv.common.events.UserEvent;
import vn.viecsv.chat.user.AdminProfile;
import vn.viecsv.chat.user.AdminProfileRepository;
import vn.viecsv.chat.user.Company;
import vn.viecsv.chat.user.CompanyRepository;
import vn.viecsv.chat.user.StudentProfile;
import vn.viecsv.chat.user.StudentProfileRepository;
import vn.viecsv.chat.user.User;
import vn.viecsv.chat.user.UserRepository;
import vn.viecsv.chat.user.UserRole;
import vn.viecsv.chat.user.UserStatus;

/**
 * Nhận sự kiện từ Kafka (Consumer):
 * - identity.user, identity.student, identity.company: cập nhật bản sao tài khoản và hồ sơ, để hiện tên
 *   người trò chuyện mà không phải gọi sang identity-service.
 * - recruitment.city: thành phố đổi tên thì sửa theo trong bản sao doanh nghiệp.
 * Thông báo và email do notification-service lo.
 *
 * Xử lý lỗi thì Kafka giao lại sự kiện; dịch vụ này tắt thì sự kiện chờ trong Kafka và được xử lý khi bật lại.
 */
@Component
public class EventConsumer {

    private final JsonMapper json;
    private final UserRepository users;
    private final StudentProfileRepository students;
    private final CompanyRepository companies;
    private final AdminProfileRepository admins;

    public EventConsumer(JsonMapper json, UserRepository users, StudentProfileRepository students,
                         CompanyRepository companies, AdminProfileRepository admins) {
        this.json = json;
        this.users = users;
        this.students = students;
        this.companies = companies;
        this.admins = admins;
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
