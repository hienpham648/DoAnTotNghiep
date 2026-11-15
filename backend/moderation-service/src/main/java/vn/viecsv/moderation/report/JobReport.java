package vn.viecsv.moderation.report;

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
import java.util.List;
import vn.viecsv.moderation.user.Student;

/**
 * Báo xấu một tin tuyển dụng: sinh viên báo cho quản trị viên biết tin có dấu hiệu lừa đảo.
 * Tin tuyển dụng thuộc recruitment-service: ở đây chỉ giữ mã tin.
 */
@Entity
@Table(name = "job_reports")
public class JobReport {

    /** pending: chờ quản trị viên xem; resolved: đã xử lý (gỡ tin); dismissed: đã xem, không vi phạm. */
    public enum ReportStatus { pending, resolved, dismissed }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "job_id", nullable = false)
    private Long jobId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "reporter_id")
    private Student reporter;

    @Column(nullable = false)
    private String reason;

    @Enumerated(EnumType.STRING)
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

    /** Khóa các ảnh minh chứng (tối đa 3) trong kho file, cách nhau bằng dấu phẩy. Null khi không gửi ảnh. */
    @Column(name = "image_keys")
    private String imageKeys;

    protected JobReport() {
    }

    public JobReport(Long jobId, Student reporter, String reason, Instant createdAt) {
        this.jobId = jobId;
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

    public void attachImages(List<String> keys) {
        this.imageKeys = keys.isEmpty() ? null : String.join(",", keys);
    }

    /** Khóa các ảnh minh chứng, theo thứ tự sinh viên đã chọn. */
    public List<String> imageKeyList() {
        return imageKeys == null || imageKeys.isBlank() ? List.of() : List.of(imageKeys.split(","));
    }

    public Long getId() { return id; }
    public Long getJobId() { return jobId; }
    public Student getReporter() { return reporter; }
    public String getReason() { return reason; }
    public ReportStatus getStatus() { return status; }
    public String getAdminNote() { return adminNote; }
    public Instant getHandledAt() { return handledAt; }
    public Instant getCreatedAt() { return createdAt; }
}
