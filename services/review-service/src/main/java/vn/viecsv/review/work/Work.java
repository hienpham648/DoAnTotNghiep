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
 * Làm xong: lúc nhà tuyển dụng xác nhận, chậm nhất là {@link #AUTO_DONE_AFTER} sau khi nhận (nhà tuyển dụng không
 * xác nhận thì tự coi là làm xong, để không ai chặn được bên kia đánh giá). Từ lúc làm xong, hai bên có
 * {@link #REVIEW_WINDOW} để đánh giá nhau.
 */
@Entity
@Table(name = "works")
public class Work {

    public static final String APPLICATION = "application";
    public static final String PICK = "pick";

    /** Nhà tuyển dụng không xác nhận sau chừng này kể từ lúc nhận thì tự coi là đã làm xong. */
    public static final Duration AUTO_DONE_AFTER = Duration.ofDays(14);
    /** Hạn đánh giá tính từ lúc làm xong. */
    public static final Duration REVIEW_WINDOW = Duration.ofDays(14);

    private static final String NOT_WORKED = "not_worked";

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

    /** Dữ liệu cũ: sinh viên tự xác nhận làm xong (chức năng đã bỏ ngày 30/10/2026) */
    @Column(name = "student_done_at", updatable = false)
    private Instant studentDoneAt;

    /** Dữ liệu cũ: kết luận tranh chấp "đã làm xong" (chức năng đã bỏ); not_worked thì không được đánh giá */
    @Column(name = "dispute_result", updatable = false)
    private String disputeResult;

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

    /** Lúc tự coi là làm xong nếu nhà tuyển dụng không xác nhận. */
    public Instant autoDoneAt() {
        return since.plus(AUTO_DONE_AFTER);
    }

    /** Lúc làm xong: nhà tuyển dụng xác nhận (hoặc sinh viên tự xác nhận ở dữ liệu cũ), chậm nhất là autoDoneAt. */
    public Instant doneAt() {
        Instant done = autoDoneAt();
        for (Instant t : new Instant[] {employerDoneAt, studentDoneAt}) {
            if (t != null && t.isBefore(done)) {
                done = t;
            }
        }
        return done;
    }

    public boolean isDone(Instant now) {
        return !now.isBefore(doneAt());
    }

    /** Dữ liệu cũ: quản trị viên đã xác định sinh viên chưa đi làm, lần làm việc không được đánh giá. */
    public boolean isNotWorked() {
        return NOT_WORKED.equals(disputeResult);
    }

    /** Hạn cuối để đánh giá: 14 ngày sau khi làm xong. */
    public Instant reviewDeadline() {
        return doneAt().plus(REVIEW_WINDOW);
    }

    public boolean isReviewOpen(Instant now) {
        return isDone(now) && !isNotWorked() && now.isBefore(reviewDeadline());
    }

    public Long getId() { return id; }
    public String getKind() { return kind; }
    public Long getSourceId() { return sourceId; }
    public Company getCompany() { return company; }
    public Student getStudent() { return student; }
    public String getContext() { return context; }
    public Instant getSince() { return since; }
    public Instant getEmployerDoneAt() { return employerDoneAt; }
}
