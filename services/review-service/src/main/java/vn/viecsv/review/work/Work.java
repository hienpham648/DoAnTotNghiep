package vn.viecsv.review.work;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.Duration;
import java.time.Instant;
import vn.viecsv.review.user.Company;
import vn.viecsv.review.user.Student;

/**
 * Một "lần làm việc" giữa một sinh viên và một nhà tuyển dụng: đơn ứng tuyển đã được nhận (kind = application),
 * hoặc lần chốt ứng viên (kind = pick, chức năng đã bỏ, chỉ còn dữ liệu cũ).
 * Lần làm việc mới do recruitment-service báo qua sự kiện recruitment.work khi nhà tuyển dụng nhận một hồ sơ.
 *
 * Làm xong: nhà tuyển dụng xác nhận, hoặc sinh viên tự xác nhận khi đã quá {@link #SELF_CONFIRM_AFTER} kể từ lúc
 * được nhận mà nhà tuyển dụng chưa xác nhận. Từ lúc làm xong, hai bên có {@link #REVIEW_WINDOW} để đánh giá nhau.
 * Nhà tuyển dụng xác nhận mà sinh viên cho biết chưa đi làm thì thành tranh chấp, quản trị viên xem xét.
 */
@Entity
@Table(name = "works")
public class Work {

    public static final String APPLICATION = "application";
    public static final String PICK = "pick";

    /** Nhà tuyển dụng không xác nhận sau chừng này kể từ lúc nhận thì sinh viên tự xác nhận được. */
    public static final Duration SELF_CONFIRM_AFTER = Duration.ofDays(14);
    /** Hạn đánh giá tính từ lúc làm xong (hoặc lúc quản trị viên giải quyết tranh chấp). */
    public static final Duration REVIEW_WINDOW = Duration.ofDays(14);

    public static final String WORKED = "worked";
    public static final String NOT_WORKED = "not_worked";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String kind;

    /** Mã đơn ứng tuyển / mã lần chốt bên recruitment-service */
    @Column(name = "source_id", nullable = false)
    private Long sourceId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "company_id")
    private Company company;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "student_id")
    private Student student;

    /** Việc mà lần làm việc nói tới: tên tin tuyển dụng lúc nhận hồ sơ */
    @Column(nullable = false)
    private String context;

    /** Lúc nhà tuyển dụng nhận hồ sơ */
    @Column(nullable = false)
    private Instant since;

    @Column(name = "employer_done_at")
    private Instant employerDoneAt;

    /** Sinh viên tự xác nhận đã làm xong (nhà tuyển dụng không xác nhận sau 14 ngày) */
    @Column(name = "student_done_at")
    private Instant studentDoneAt;

    /** Sinh viên cho biết chưa đi làm dù nhà tuyển dụng đã xác nhận làm xong */
    @Column(name = "disputed_at")
    private Instant disputedAt;

    @Column(name = "dispute_note")
    private String disputeNote;

    @Column(name = "dispute_resolved_at")
    private Instant disputeResolvedAt;

    @Column(name = "dispute_resolved_by")
    private Long disputeResolvedBy;

    /** worked / not_worked, null khi chưa giải quyết */
    @Column(name = "dispute_result")
    private String disputeResult;

    @Column(name = "dispute_admin_note")
    private String disputeAdminNote;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected Work() {
    }

    public Work(String kind, Long sourceId, Company company, Student student, String context, Instant since,
                Instant now) {
        this.kind = kind;
        this.sourceId = sourceId;
        this.company = company;
        this.student = student;
        this.context = context;
        this.since = since;
        this.createdAt = now;
    }

    public void confirmDone(Instant now) {
        employerDoneAt = now;
    }

    public void confirmDoneByStudent(Instant now) {
        studentDoneAt = now;
    }

    public void dispute(String note, Instant now) {
        disputedAt = now;
        disputeNote = note;
    }

    public void resolveDispute(Long adminId, boolean worked, String note, Instant now) {
        disputeResolvedAt = now;
        disputeResolvedBy = adminId;
        disputeResult = worked ? WORKED : NOT_WORKED;
        disputeAdminNote = note;
    }

    public boolean isDone() {
        return employerDoneAt != null || studentDoneAt != null;
    }

    /** Lúc làm xong: lần xác nhận sớm nhất của hai bên; null khi chưa làm xong. */
    public Instant doneAt() {
        if (employerDoneAt == null) {
            return studentDoneAt;
        }
        return studentDoneAt == null || employerDoneAt.isBefore(studentDoneAt) ? employerDoneAt : studentDoneAt;
    }

    /** Sinh viên phản đối và quản trị viên chưa xem xét. */
    public boolean isDisputePending() {
        return disputedAt != null && disputeResolvedAt == null;
    }

    /** Quản trị viên xác định sinh viên chưa đi làm: lần làm việc không còn được đánh giá. */
    public boolean isNotWorked() {
        return NOT_WORKED.equals(disputeResult);
    }

    /**
     * Hạn cuối để đánh giá: 14 ngày sau khi làm xong, hoặc sau khi quản trị viên giải quyết tranh chấp
     * (để hai bên còn thời gian đánh giá). Null khi chưa làm xong.
     */
    public Instant reviewDeadline() {
        Instant start = doneAt();
        if (start == null) {
            return null;
        }
        if (disputeResolvedAt != null && disputeResolvedAt.isAfter(start)) {
            start = disputeResolvedAt;
        }
        return start.plus(REVIEW_WINDOW);
    }

    /** Đang trong hạn đánh giá và không vướng tranh chấp. */
    public boolean isReviewOpen(Instant now) {
        return isDone() && !isDisputePending() && !isNotWorked() && now.isBefore(reviewDeadline());
    }

    /** Lúc sinh viên được tự xác nhận làm xong (nếu nhà tuyển dụng chưa xác nhận). */
    public Instant selfConfirmFrom() {
        return since.plus(SELF_CONFIRM_AFTER);
    }

    /** Sinh viên phản đối được khi nhà tuyển dụng đã xác nhận, sinh viên chưa phản đối lần nào và còn hạn đánh giá. */
    public boolean canDispute(Instant now) {
        return employerDoneAt != null && studentDoneAt == null && disputedAt == null && now.isBefore(reviewDeadline());
    }

    public Long getId() { return id; }
    public String getKind() { return kind; }
    public Long getSourceId() { return sourceId; }
    public Company getCompany() { return company; }
    public Student getStudent() { return student; }
    public String getContext() { return context; }
    public Instant getSince() { return since; }
    public Instant getEmployerDoneAt() { return employerDoneAt; }
    public Instant getStudentDoneAt() { return studentDoneAt; }
    public Instant getDisputedAt() { return disputedAt; }
    public String getDisputeNote() { return disputeNote; }
    public Instant getDisputeResolvedAt() { return disputeResolvedAt; }
    public String getDisputeResult() { return disputeResult; }
    public String getDisputeAdminNote() { return disputeAdminNote; }
}
