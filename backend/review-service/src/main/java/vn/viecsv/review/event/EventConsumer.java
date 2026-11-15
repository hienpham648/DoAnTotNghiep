package vn.viecsv.review.event;

import java.time.Instant;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;
import vn.viecsv.common.events.CompanyEvent;
import vn.viecsv.common.events.StudentEvent;
import vn.viecsv.common.events.Topics;
import vn.viecsv.common.events.WorkEvent;
import vn.viecsv.review.user.Company;
import vn.viecsv.review.user.CompanyRepository;
import vn.viecsv.review.user.Student;
import vn.viecsv.review.user.StudentRepository;
import vn.viecsv.review.work.Work;
import vn.viecsv.review.work.WorkRepository;

/**
 * Nhận sự kiện từ Kafka (Consumer):
 * - identity.student, identity.company: cập nhật bản sao tên sinh viên, tên công ty.
 * - recruitment.work: nhà tuyển dụng vừa nhận một hồ sơ, ghi lại lần làm việc để sau này nhà tuyển dụng đánh giá sinh viên.
 * Mọi sự kiện xử lý lặp lại được (nhận trùng không gây sai).
 */
@Component
public class EventConsumer {

    private final JsonMapper json;
    private final StudentRepository students;
    private final CompanyRepository companies;
    private final WorkRepository works;

    public EventConsumer(JsonMapper json, StudentRepository students, CompanyRepository companies, WorkRepository works) {
        this.json = json;
        this.students = students;
        this.companies = companies;
        this.works = works;
    }

    @KafkaListener(topics = Topics.IDENTITY_STUDENT)
    @Transactional
    public void onStudent(String payload) {
        StudentEvent e = json.readValue(payload, StudentEvent.class);
        if (e.fullName() == null) {
            // Cột tên bắt buộc: bỏ qua thay vì lỗi mãi (Kafka sẽ giao lại và chặn các sự kiện sau)
            return;
        }
        student(e.userId(), e.fullName()).rename(e.fullName(), Instant.now());
    }

    @KafkaListener(topics = Topics.IDENTITY_COMPANY)
    @Transactional
    public void onCompany(String payload) {
        CompanyEvent e = json.readValue(payload, CompanyEvent.class);
        if (e.companyName() == null) {
            return;
        }
        company(e.userId(), e.companyName()).rename(e.companyName(), Instant.now());
    }

    @KafkaListener(topics = Topics.RECRUITMENT_WORK)
    @Transactional
    public void onWork(String payload) {
        WorkEvent e = json.readValue(payload, WorkEvent.class);
        if (works.findByKindAndSourceId(Work.APPLICATION, e.applicationId()).isPresent()) {
            return;
        }
        works.save(new Work(Work.APPLICATION, e.applicationId(), company(e.companyId(), e.companyName()),
                student(e.studentId(), e.studentName()), e.context(), e.since(), Instant.now(), e.employmentType()));
    }

    /** Bản sao sinh viên; chưa có (sự kiện hồ sơ chưa tới) thì tạo bằng tên đang biết. */
    private Student student(Long userId, String name) {
        return students.findById(userId).orElseGet(() -> students.save(new Student(userId, name, Instant.now())));
    }

    private Company company(Long userId, String name) {
        return companies.findById(userId).orElseGet(() -> companies.save(new Company(userId, name, Instant.now())));
    }
}
