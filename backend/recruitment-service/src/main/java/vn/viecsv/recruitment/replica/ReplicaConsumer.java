package vn.viecsv.recruitment.replica;

import java.util.LinkedHashSet;
import java.util.Set;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;
import vn.viecsv.common.events.CompanyEvent;
import vn.viecsv.common.events.StudentEvent;
import vn.viecsv.common.events.Topics;
import vn.viecsv.recruitment.user.Availability;
import vn.viecsv.recruitment.user.Company;
import vn.viecsv.recruitment.user.CompanyRepository;
import vn.viecsv.recruitment.user.Skill;
import vn.viecsv.recruitment.user.SkillRepository;
import vn.viecsv.recruitment.user.StudentProfile;
import vn.viecsv.recruitment.user.StudentProfileRepository;
import vn.viecsv.recruitment.user.VerificationStatus;
import vn.viecsv.recruitment.user.WorkShift;

/**
 * Nhận sự kiện từ identity-service (Consumer) và cập nhật bản sao hồ sơ sinh viên, doanh nghiệp
 * trong schema recruitment. Nhờ bản sao này, tìm việc, ứng tuyển, gợi ý chạy được mà không phải gọi
 * sang identity-service, kể cả khi identity-service đang ngừng.
 *
 * Mỗi sự kiện mang toàn bộ trạng thái hiện tại nên chỉ việc ghi đè; nhận trùng hay nhận lại từ đầu đều đúng.
 * Xử lý lỗi thì Kafka giao lại sự kiện (dịch vụ tắt giữa chừng cũng không mất).
 */
@Component
public class ReplicaConsumer {

    private final JsonMapper json;
    private final StudentProfileRepository students;
    private final CompanyRepository companies;
    private final SkillRepository skills;

    public ReplicaConsumer(JsonMapper json, StudentProfileRepository students, CompanyRepository companies,
                           SkillRepository skills) {
        this.json = json;
        this.students = students;
        this.companies = companies;
        this.skills = skills;
    }

    @KafkaListener(topics = Topics.IDENTITY_STUDENT)
    @Transactional
    public void onStudent(String payload) {
        StudentEvent e = json.readValue(payload, StudentEvent.class);
        StudentProfile p = students.findById(e.userId())
                .orElseGet(() -> students.save(new StudentProfile(e.userId(), e.fullName(), e.phone())));
        p.updateInfo(e.fullName(), e.phone(), e.dateOfBirth(), e.school(), e.major(), e.studyYear(), e.city(), e.bio());
        p.setEmail(e.email());
        p.setKind(e.profileKind(), e.graduationYear());
        p.setCv(e.cvKey(), e.cvFileName(), e.cvUploadedAt());
        p.setSearchable(Boolean.TRUE.equals(e.searchable()));

        Set<Skill> newSkills = new LinkedHashSet<>();
        if (e.skills() != null) {
            for (String name : e.skills()) {
                newSkills.add(skills.findByNameIgnoreCase(name).orElseGet(() -> skills.save(new Skill(name))));
            }
        }
        p.getSkills().retainAll(newSkills);
        p.getSkills().addAll(newSkills);

        Set<Availability> slots = new LinkedHashSet<>();
        if (e.availability() != null) {
            e.availability().forEach(s -> slots.add(new Availability(s.day(), WorkShift.valueOf(s.shift()))));
        }
        p.getAvailability().retainAll(slots);
        p.getAvailability().addAll(slots);
    }

    @KafkaListener(topics = Topics.IDENTITY_COMPANY)
    @Transactional
    public void onCompany(String payload) {
        CompanyEvent e = json.readValue(payload, CompanyEvent.class);
        Company c = companies.findById(e.userId())
                .orElseGet(() -> companies.save(new Company(e.userId(), e.companyName(), e.phone())));
        c.sync(e.email(), e.companyName(), e.taxCode(), e.industry(), e.companySize(), e.contactName(),
                e.contactEmail(), e.phone(), e.website(), e.address(), e.city(), e.description(),
                VerificationStatus.valueOf(e.verificationStatus()), e.rejectReason());
    }
}
