package vn.viecsv.review.review;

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
import vn.viecsv.review.user.Company;
import vn.viecsv.review.user.Student;
import vn.viecsv.review.work.Work;

/**
 * Một đánh giá sau khi làm việc. Gắn với đúng một "lần làm việc" (Work): đơn ứng tuyển đã được nhận,
 * hoặc lần chốt ứng viên trước đây. Cột application_id / pick_id giữ mã gốc bên recruitment-service để tra cứu.
 */
@Entity
@Table(name = "reviews")
public class Review {

    /**
     * to_student: nhà tuyển dụng đánh giá sinh viên (chiều duy nhất đang dùng). to_employer: sinh viên đánh giá
     * nhà tuyển dụng, chỉ còn trong dữ liệu cũ, không hiển thị.
     */
    public enum ReviewDirection { to_student, to_employer }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ReviewDirection direction;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "company_id")
    private Company company;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "student_id")
    private Student student;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "work_id")
    private Work work;

    /** Mã đơn ứng tuyển bên recruitment-service (khi lần làm việc là một đơn được nhận) */
    @Column(name = "application_id")
    private Long applicationId;

    /** Mã lần chốt ứng viên (dữ liệu cũ) */
    @Column(name = "pick_id")
    private Long pickId;

    /** Số sao, từ 1 đến 5 */
    @Column(nullable = false)
    private short rating;

    private String comment;

    /**
     * Hai tiêu chí chấm riêng, 1–5 sao; null với đánh giá viết trước khi có tiêu chí.
     * to_student: đúng giờ, thái độ. to_employer: trả lương đúng hẹn, công việc đúng mô tả.
     */
    @Column(name = "criterion1")
    private Short criterion1;

    @Column(name = "criterion2")
    private Short criterion2;

    /** Phản hồi công khai của người bị đánh giá, viết một lần, không sửa */
    private String reply;

    @Column(name = "replied_at")
    private Instant repliedAt;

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

    /**
     * Ảnh minh chứng nhà tuyển dụng gửi kèm khi chấm sinh viên từ 2 sao trở xuống: khóa trong kho lưu file,
     * cách nhau bằng dấu phẩy; null là không kèm ảnh.
     */
    @Column(name = "evidence_images")
    private String evidenceImages;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected Review() {
    }

    public Review(ReviewDirection direction, Work work, int rating, int criterion1, int criterion2, String comment,
                  Instant createdAt) {
        this.direction = direction;
        this.work = work;
        this.company = work.getCompany();
        this.student = work.getStudent();
        if (Work.APPLICATION.equals(work.getKind())) {
            this.applicationId = work.getSourceId();
        } else {
            this.pickId = work.getSourceId();
        }
        this.rating = (short) rating;
        this.criterion1 = (short) criterion1;
        this.criterion2 = (short) criterion2;
        this.comment = comment;
        this.createdAt = createdAt;
    }

    public void reply(String text, Instant now) {
        this.reply = text;
        this.repliedAt = now;
    }

    public void hide(Long adminId, String reason, Instant now) {
        this.hidden = true;
        this.hiddenBy = adminId;
        this.hiddenReason = reason;
        this.hiddenAt = now;
    }

    public void attachEvidence(List<String> imageKeys) {
        this.evidenceImages = imageKeys.isEmpty() ? null : String.join(",", imageKeys);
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

    /** Việc mà đánh giá này nói tới: tên tin tuyển dụng của lần làm việc. */
    public String context() {
        return work.getContext();
    }

    public Long getId() { return id; }
    public ReviewDirection getDirection() { return direction; }
    public Company getCompany() { return company; }
    public Student getStudent() { return student; }
    public Work getWork() { return work; }
    public int getRating() { return rating; }
    public String getComment() { return comment; }
    public Integer getCriterion1() { return criterion1 == null ? null : criterion1.intValue(); }
    public Integer getCriterion2() { return criterion2 == null ? null : criterion2.intValue(); }
    public String getReply() { return reply; }
    public Instant getRepliedAt() { return repliedAt; }
    public boolean isHidden() { return hidden; }
    public String getHiddenReason() { return hiddenReason; }
    public String getReportReason() { return reportReason; }

    /** Khóa các ảnh minh chứng kèm báo cáo, theo thứ tự người báo cáo đã chọn. */
    public List<String> reportImageKeys() {
        return reportImages == null || reportImages.isBlank() ? List.of() : List.of(reportImages.split(","));
    }

    /** Khóa các ảnh minh chứng kèm đánh giá thấp, theo thứ tự người viết đã chọn. */
    public List<String> evidenceImageKeys() {
        return evidenceImages == null || evidenceImages.isBlank() ? List.of() : List.of(evidenceImages.split(","));
    }

    public Instant getReportedAt() { return reportedAt; }
    public String getReportNote() { return reportNote; }
    public Instant getCreatedAt() { return createdAt; }
}
