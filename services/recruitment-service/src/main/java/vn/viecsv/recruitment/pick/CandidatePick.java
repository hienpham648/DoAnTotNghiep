package vn.viecsv.recruitment.pick;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.Instant;
import vn.viecsv.recruitment.post.StudentPost;
import vn.viecsv.recruitment.user.Company;
import vn.viecsv.recruitment.user.StudentProfile;

/**
 * Nhà tuyển dụng chốt một sinh viên từ tin tìm việc. Chốt xong mới được nhắn tin cho sinh viên.
 */
@Entity
@Table(name = "candidate_picks")
public class CandidatePick {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "company_id")
    private Company company;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "student_id")
    private StudentProfile student;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "post_id")
    private StudentPost post;

    /** Thời điểm nhà tuyển dụng xác nhận sinh viên đã làm xong; có rồi thì hai bên mới đánh giá nhau được */
    @Column(name = "employer_done_at")
    private Instant employerDoneAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected CandidatePick() {
    }

    public CandidatePick(Company company, StudentPost post, Instant createdAt) {
        this.company = company;
        this.student = post.getStudent();
        this.post = post;
        this.createdAt = createdAt;
    }

    public void confirmDone(Instant now) {
        employerDoneAt = now;
    }

    public Instant getEmployerDoneAt() { return employerDoneAt; }

    public Long getId() { return id; }
    public Company getCompany() { return company; }
    public StudentProfile getStudent() { return student; }
    public StudentPost getPost() { return post; }
    public Instant getCreatedAt() { return createdAt; }
}
