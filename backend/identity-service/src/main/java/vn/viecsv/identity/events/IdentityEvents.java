package vn.viecsv.identity.events;

import java.util.Comparator;
import java.util.List;
import org.springframework.stereotype.Component;
import vn.viecsv.common.events.CompanyEvent;
import vn.viecsv.common.events.EventPublisher;
import vn.viecsv.common.events.StudentEvent;
import vn.viecsv.common.events.Topics;
import vn.viecsv.common.events.UserEvent;
import vn.viecsv.identity.user.Availability;
import vn.viecsv.identity.user.Company;
import vn.viecsv.identity.user.CompanyRepository;
import vn.viecsv.identity.user.Skill;
import vn.viecsv.identity.user.StudentProfile;
import vn.viecsv.identity.user.StudentProfileRepository;
import vn.viecsv.identity.user.User;
import vn.viecsv.identity.user.UserNames;
import vn.viecsv.identity.user.UserStatus;

/**
 * Phát sự kiện mỗi khi tài khoản hoặc hồ sơ thay đổi, để recruitment, chat, review, moderation và notification
 * cập nhật bản sao dữ liệu của mình. Mỗi sự kiện mang toàn bộ trạng thái hiện tại (không chỉ phần thay đổi),
 * nên bên nhận chỉ việc ghi đè và nhận trùng cũng không sai.
 *
 * Gọi trong transaction, sau khi đã sửa xong dữ liệu; sự kiện chỉ được gửi khi transaction thành công.
 */
@Component
public class IdentityEvents {

    private final EventPublisher publisher;
    private final UserNames names;
    private final StudentProfileRepository students;
    private final CompanyRepository companies;

    public IdentityEvents(EventPublisher publisher, UserNames names, StudentProfileRepository students,
                          CompanyRepository companies) {
        this.publisher = publisher;
        this.names = names;
        this.students = students;
        this.companies = companies;
    }

    /** Tài khoản và hồ sơ theo vai trò của nó (sinh viên hoặc doanh nghiệp) vừa thay đổi. */
    public void accountChanged(User user) {
        String key = String.valueOf(user.getId());
        publisher.publish(Topics.IDENTITY_USER, key, new UserEvent(user.getId(), user.getEmail(),
                user.getRole().name(), user.getStatus().name(), names.of(user), user.getLockReason(),
                user.isChatLocked(), user.getChatLockReason(), user.getCreatedAt()));
        switch (user.getRole()) {
            case student -> students.findById(user.getId())
                    .ifPresent(p -> publisher.publish(Topics.IDENTITY_STUDENT, key, studentEvent(p, user)));
            case employer -> companies.findById(user.getId())
                    .ifPresent(c -> publisher.publish(Topics.IDENTITY_COMPANY, key, companyEvent(c, user.getEmail())));
            case admin -> { }
        }
    }

    public static StudentEvent studentEvent(StudentProfile p, User user) {
        List<String> skills = p.getSkills().stream().map(Skill::getName).toList();
        List<StudentEvent.Slot> slots = p.getAvailability().stream()
                .sorted(Comparator.comparingInt(Availability::getDayOfWeek).thenComparing(Availability::getShift))
                .map(a -> new StudentEvent.Slot(a.getDayOfWeek(), a.getShift().name()))
                .toList();
        // Tài khoản bị khóa thì không hiện ở mục Tìm ứng viên, mở khóa thì hiện lại theo lựa chọn của sinh viên
        boolean searchable = p.isSearchable() && user.getStatus() == UserStatus.active;
        return new StudentEvent(p.getUserId(), user.getEmail(), p.getFullName(), p.getPhone(), p.getDateOfBirth(),
                p.getSchool(), p.getMajor(), p.getCity(), p.getStudyYear(), p.getBio(),
                p.getCvKey(), p.getCvFileName(), p.getCvUploadedAt(), skills, slots, searchable,
                p.getProfileKind(), p.getGraduationYear());
    }

    public static CompanyEvent companyEvent(Company c, String email) {
        return new CompanyEvent(c.getUserId(), email, c.getCompanyName(), c.getTaxCode(), c.getIndustry(),
                c.getCompanySize(), c.getContactName(), c.getContactEmail(), c.getPhone(), c.getWebsite(),
                c.getAddress(), c.getCity(), c.getDescription(), c.getVerificationStatus().name(),
                c.getRejectReason());
    }
}
