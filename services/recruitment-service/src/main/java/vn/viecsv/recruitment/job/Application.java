package vn.viecsv.recruitment.job;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.Instant;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import vn.viecsv.recruitment.job.JobEnums.ApplicationStatus;
import vn.viecsv.recruitment.user.StudentProfile;

/**
 * Đơn ứng tuyển của sinh viên vào một tin tuyển dụng.
 */
@Entity
@Table(name = "applications")
public class Application {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "job_id")
    private Job job;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "student_id")
    private StudentProfile student;

    private String message;

    /** Bản chụp CV lúc ứng tuyển (không đổi khi sinh viên đổi CV sau này) */
    @Column(name = "cv_file_key")
    private String cvFileKey;

    @Column(name = "cv_file_name")
    private String cvFileName;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(nullable = false)
    private ApplicationStatus status = ApplicationStatus.pending;

    private String feedback;

    @Column(name = "reviewed_at")
    private Instant reviewedAt;

    /** Thời điểm nhà tuyển dụng xác nhận sinh viên đã làm xong; có rồi thì hai bên mới đánh giá nhau được */
    @Column(name = "employer_done_at")
    private Instant employerDoneAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected Application() {
    }

    /**
     * @param cvFileKey khóa bản chụp CV (file riêng của đơn này, null nếu sinh viên chưa có CV)
     */
    public Application(Job job, StudentProfile student, String message, String cvFileKey, String cvFileName,
                       Instant createdAt) {
        this.job = job;
        this.student = student;
        this.message = message;
        this.cvFileKey = cvFileKey;
        this.cvFileName = cvFileKey == null ? null : cvFileName;
        this.createdAt = createdAt;
    }

    public void cancel() {
        status = ApplicationStatus.cancelled;
    }

    public void confirmDone(Instant now) {
        employerDoneAt = now;
    }

    public Instant getEmployerDoneAt() { return employerDoneAt; }

    public void review(ApplicationStatus decision, String feedback, Instant now) {
        this.status = decision;
        this.feedback = feedback;
        this.reviewedAt = now;
    }

    public Long getId() { return id; }
    public Job getJob() { return job; }
    public StudentProfile getStudent() { return student; }
    public String getMessage() { return message; }
    public String getCvFileKey() { return cvFileKey; }
    public String getCvFileName() { return cvFileName; }
    public ApplicationStatus getStatus() { return status; }
    public String getFeedback() { return feedback; }
    public Instant getReviewedAt() { return reviewedAt; }
    public Instant getCreatedAt() { return createdAt; }
}
