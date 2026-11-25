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
 * Một "lần làm việc" giữa một sinh viên và một nhà tuyển dụng: một đơn ứng tuyển đã được nhận (kind = application).
 * Lần làm việc mới do recruitment-service báo qua sự kiện recruitment.work khi nhà tuyển dụng nhận một hồ sơ.
 *
 * Làm xong: cả hai bên bấm "Đã làm xong", không giới hạn thời gian làm việc (việc làm lâu dài thì bấm khi nghỉ).
 * Một bên bấm trước thì bên kia có {@link #CONFIRM_WAIT} để bấm theo, quá hạn thì tự coi như đã bấm (để một bên không
 * chặn được việc đánh giá bằng cách không bấm). Từ lúc làm xong, hai bên có {@link #REVIEW_WINDOW} để đánh giá nhau.
 * Cột employment_type (hình thức làm việc) còn giữ nhưng không dùng nữa.
 */
@Entity
@Table(name = "works")
public class Work {

    public static final String APPLICATION = "application";

    /** Một bên đã xác nhận làm xong, bên kia không xác nhận sau chừng này thì tự coi như đã xác nhận. */
    public static final Duration CONFIRM_WAIT = Duration.ofDays(7);
    /** Hạn đánh giá tính từ lúc làm xong (cả hai bên đã xác nhận). */
    public static final Duration REVIEW_WINDOW = Duration.ofDays(7);

    private static final String NOT_WORKED = "not_worked";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String kind;

    /** Mã đơn ứng tuyển bên recruitment-service */
    @Column(name = "source_id", nullable = false)
    private Long sourceId;

    /** Hình thức làm việc của tin lúc nhận: part_time hoặc seasonal (null ở lần làm việc cũ) */
    @Column(name = "employment_type")
    private String employmentType;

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

    /** Lúc sinh viên bấm "Đã làm xong" */
    @Column(name = "student_done_at")
    private Instant studentDoneAt;

    /** Lúc đã báo cho recruitment-service biết lần làm việc hoàn thành (sự kiện review.work_done); null là chưa báo */
    @Column(name = "done_announced_at")
    private Instant doneAnnouncedAt;

    /** Dữ liệu cũ: kết luận tranh chấp "đã làm xong" (chức năng đã bỏ); not_worked thì không được đánh giá */
    @Column(name = "dispute_result", updatable = false)
    private String disputeResult;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected Work() {
    }

    public Work(String kind, Long sourceId, Company company, Student student, String context, Instant since,
                Instant now, String employmentType) {
        this.employmentType = employmentType;
        this.kind = kind;
        this.sourceId = sourceId;
        this.company = company;
        this.student = student;
        this.context = context;
        this.since = since;
        this.createdAt = now;
    }

    /** Nhà tuyển dụng (employer = true) hoặc sinh viên bấm "Đã làm xong". Bấm lại không đổi gì. */
    public void confirmDone(boolean employer, Instant now) {
        if (employer && employerDoneAt == null) {
            employerDoneAt = now;
        } else if (!employer && studentDoneAt == null) {
            studentDoneAt = now;
        }
    }

    /** Bên này (employer = true là nhà tuyển dụng) đã bấm "Đã làm xong" chưa. */
    public boolean confirmedBy(boolean employer) {
        return (employer ? employerDoneAt : studentDoneAt) != null;
    }

    /** Lúc bên bấm trước bấm "Đã làm xong"; null khi chưa ai bấm. */
    public Instant firstConfirmedAt() {
        if (employerDoneAt == null) {
            return studentDoneAt;
        }
        return studentDoneAt == null || employerDoneAt.isBefore(studentDoneAt) ? employerDoneAt : studentDoneAt;
    }

    /**
     * Lúc làm xong: cả hai đã bấm thì là lúc bên sau bấm; mới một bên bấm thì là lúc bên kia hết hạn bấm theo
     * (tự coi như đã bấm); chưa ai bấm thì null.
     */
    public Instant doneAt() {
        if (employerDoneAt != null && studentDoneAt != null) {
            return employerDoneAt.isAfter(studentDoneAt) ? employerDoneAt : studentDoneAt;
        }
        Instant first = firstConfirmedAt();
        return first == null ? null : first.plus(CONFIRM_WAIT);
    }

    public boolean isDone(Instant now) {
        Instant done = doneAt();
        return done != null && !now.isBefore(done);
    }

    public void markDoneAnnounced(Instant now) {
        this.doneAnnouncedAt = now;
    }

    /** Dữ liệu cũ: quản trị viên đã xác định sinh viên chưa đi làm, lần làm việc không được đánh giá. */
    public boolean isNotWorked() {
        return NOT_WORKED.equals(disputeResult);
    }

    /** Hạn cuối để đánh giá: 7 ngày sau khi làm xong; null khi chưa có ai bấm "Đã làm xong". */
    public Instant reviewDeadline() {
        Instant done = doneAt();
        return done == null ? null : done.plus(REVIEW_WINDOW);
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
    public Instant getStudentDoneAt() { return studentDoneAt; }
    public Instant getDoneAnnouncedAt() { return doneAnnouncedAt; }
}
