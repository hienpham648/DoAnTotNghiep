package vn.viecsv.recruitment.report;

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
import vn.viecsv.recruitment.job.Job;
import vn.viecsv.recruitment.user.StudentProfile;

/**
 * Báo xấu một tin tuyển dụng: sinh viên báo cho quản trị viên biết tin có dấu hiệu lừa đảo.
 */
@Entity
@Table(name = "job_reports")
public class JobReport {

    /** pending: chờ quản trị viên xem; resolved: đã xử lý (gỡ tin); dismissed: đã xem, không vi phạm. */
    public enum ReportStatus { pending, resolved, dismissed }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "job_id")
    private Job job;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "reporter_id")
    private StudentProfile reporter;

    @Column(nullable = false)
    private String reason;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(nullable = false)
    private ReportStatus status = ReportStatus.pending;

    /** Ghi chú của quản trị viên khi xử lý */
    @Column(name = "admin_note")
    private String adminNote;

    @Column(name = "handled_by")
    private Long handledBy;

    @Column(name = "handled_at")
    private Instant handledAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected JobReport() {
    }

    public JobReport(Job job, StudentProfile reporter, String reason, Instant createdAt) {
        this.job = job;
        this.reporter = reporter;
        this.reason = reason;
        this.createdAt = createdAt;
    }

    public void handle(ReportStatus result, Long adminId, String note, Instant now) {
        this.status = result;
        this.handledBy = adminId;
        this.adminNote = note;
        this.handledAt = now;
    }

    public Long getId() { return id; }
    public Job getJob() { return job; }
    public StudentProfile getReporter() { return reporter; }
    public String getReason() { return reason; }
    public ReportStatus getStatus() { return status; }
    public String getAdminNote() { return adminNote; }
    public Instant getHandledAt() { return handledAt; }
    public Instant getCreatedAt() { return createdAt; }
}
