package vn.viecsv.recruitment.review;

import java.util.List;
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
import vn.viecsv.recruitment.job.Application;
import vn.viecsv.recruitment.pick.CandidatePick;
import vn.viecsv.recruitment.user.Company;
import vn.viecsv.recruitment.user.StudentProfile;

/**
 * Một đánh giá sau khi làm việc. Gắn với đúng một "lần làm việc": đơn ứng tuyển đã được nhận (application)
 * hoặc lần chốt ứng viên từ tin tìm việc (pick).
 */
@Entity
@Table(name = "reviews")
public class Review {

    /**
     * to_student: nhà tuyển dụng đánh giá sinh viên; to_employer: sinh viên đánh giá nhà tuyển dụng.
     * Tên lớp phải là ReviewDirection: Hibernate lấy tên này để tìm kiểu ENUM review_direction trong database.
     */
    public enum ReviewDirection { to_student, to_employer }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(nullable = false)
    private ReviewDirection direction;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "company_id")
    private Company company;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "student_id")
    private StudentProfile student;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "application_id")
    private Application application;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "pick_id")
    private CandidatePick pick;

    /** Số sao, từ 1 đến 5 */
    @Column(nullable = false)
    private short rating;

    private String comment;

    /** Quản trị viên đã gỡ: không hiển thị, không tính vào điểm trung bình */
    @Column(nullable = false)
    private boolean hidden;

    @Column(name = "hidden_reason")
    private String hiddenReason;

    @Column(name = "hidden_by")
    private Long hiddenBy;

    @Column(name = "hidden_at")
    private Instant hiddenAt;

    /** Lý do người bị đánh giá nêu khi báo cáo cho quản trị viên; null là chưa bị báo cáo */
    @Column(name = "report_reason")
    private String reportReason;

    @Column(name = "reported_at")
    private Instant reportedAt;

    /** Quản trị viên đã xem xét báo cáo và giữ lại đánh giá */
    @Column(name = "report_kept_at")
    private Instant reportKeptAt;

    @Column(name = "report_note")
    private String reportNote;

    /** Khóa các ảnh minh chứng kèm báo cáo trong kho lưu file, cách nhau bằng dấu phẩy; null là không kèm ảnh. */
    @Column(name = "report_images")
    private String reportImages;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected Review() {
    }

    public Review(ReviewDirection direction, Company company, StudentProfile student, Application application,
                  CandidatePick pick, int rating, String comment, Instant createdAt) {
        this.direction = direction;
        this.company = company;
        this.student = student;
        this.application = application;
        this.pick = pick;
        this.rating = (short) rating;
        this.comment = comment;
        this.createdAt = createdAt;
    }

    public void hide(Long adminId, String reason, Instant now) {
        this.hidden = true;
        this.hiddenBy = adminId;
        this.hiddenReason = reason;
        this.hiddenAt = now;
    }

    /** imageKeys: khóa các ảnh minh chứng đã lưu vào kho file (có thể rỗng). */
    public void report(String reason, List<String> imageKeys, Instant now) {
        this.reportReason = reason;
        this.reportImages = imageKeys.isEmpty() ? null : String.join(",", imageKeys);
        this.reportedAt = now;
    }

    public void keepAfterReport(String note, Instant now) {
        this.reportKeptAt = now;
        this.reportNote = note;
    }

    /** Người bị đánh giá: sinh viên (chiều to_student) hoặc nhà tuyển dụng (chiều to_employer). */
    public Long subjectId() {
        return direction == ReviewDirection.to_student ? student.getUserId() : company.getUserId();
    }

    /**
     * Tình trạng báo cáo: null = chưa bị báo cáo; pending = chờ quản trị viên xem;
     * removed = quản trị viên đã gỡ đánh giá; kept = quản trị viên giữ lại đánh giá.
     */
    public String reportState() {
        if (reportedAt == null) {
            return null;
        }
        return hidden ? "removed" : reportKeptAt != null ? "kept" : "pending";
    }

    /** Người viết đánh giá: nhà tuyển dụng (chiều to_student) hoặc sinh viên (chiều to_employer). */
    public Long authorId() {
        return direction == ReviewDirection.to_student ? company.getUserId() : student.getUserId();
    }

    /** Việc mà đánh giá này nói tới: tên tin tuyển dụng, hoặc tin tìm việc đã được chốt. */
    public String context() {
        if (application != null) {
            return application.getJob().getTitle();
        }
        return pick.getPost() == null ? "Chốt ứng viên" : "Chốt từ tin tìm việc: " + pick.getPost().getTitle();
    }

    public Long getId() { return id; }
    public ReviewDirection getDirection() { return direction; }
    public Company getCompany() { return company; }
    public StudentProfile getStudent() { return student; }
    public Application getApplication() { return application; }
    public CandidatePick getPick() { return pick; }
    public int getRating() { return rating; }
    public String getComment() { return comment; }
    public boolean isHidden() { return hidden; }
    public String getHiddenReason() { return hiddenReason; }
    public String getReportReason() { return reportReason; }

    /** Khóa các ảnh minh chứng kèm báo cáo, theo thứ tự người báo cáo đã chọn. */
    public List<String> reportImageKeys() {
        return reportImages == null || reportImages.isBlank() ? List.of() : List.of(reportImages.split(","));
    }

    public Instant getReportedAt() { return reportedAt; }
    public String getReportNote() { return reportNote; }
    public Instant getCreatedAt() { return createdAt; }
}
