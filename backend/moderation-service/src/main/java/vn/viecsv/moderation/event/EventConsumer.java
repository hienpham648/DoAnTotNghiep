package vn.viecsv.moderation.event;

import java.time.Instant;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;
import vn.viecsv.common.events.CompanyEvent;
import vn.viecsv.common.events.StudentEvent;
import vn.viecsv.common.events.Topics;
import vn.viecsv.moderation.user.Company;
import vn.viecsv.moderation.user.CompanyRepository;
import vn.viecsv.moderation.user.Student;
import vn.viecsv.moderation.user.StudentRepository;

/**
 * Nhận sự kiện từ Kafka (Consumer): identity.student, identity.company cập nhật bản sao tên, email sinh viên
 * và tên công ty, để trang Báo xấu và Góp ý của quản trị viên hiện được người gửi mà không phải gọi identity-service.
 * Xử lý lặp lại được (nhận trùng chỉ ghi đè cùng giá trị).
 */
@Component
public class EventConsumer {

    private final JsonMapper json;
    private final StudentRepository students;
    private final CompanyRepository companies;

    public EventConsumer(JsonMapper json, StudentRepository students, CompanyRepository companies) {
        this.json = json;
        this.students = students;
        this.companies = companies;
    }

    @KafkaListener(topics = Topics.IDENTITY_STUDENT)
    @Transactional
    public void onStudent(String payload) {
        StudentEvent e = json.readValue(payload, StudentEvent.class);
        if (e.fullName() == null) {
            // Cột tên bắt buộc: bỏ qua thay vì lỗi mãi (Kafka sẽ giao lại và chặn các sự kiện sau)
            return;
        }
        Instant now = Instant.now();
        students.findById(e.userId()).ifPresentOrElse(s -> s.sync(e.fullName(), e.email(), now),
                () -> students.save(new Student(e.userId(), e.fullName(), e.email(), now)));
    }

    @KafkaListener(topics = Topics.IDENTITY_COMPANY)
    @Transactional
    public void onCompany(String payload) {
        CompanyEvent e = json.readValue(payload, CompanyEvent.class);
        if (e.companyName() == null) {
            return;
        }
        Instant now = Instant.now();
        companies.findById(e.userId()).ifPresentOrElse(c -> c.rename(e.companyName(), now),
                () -> companies.save(new Company(e.userId(), e.companyName(), now)));
    }
}
