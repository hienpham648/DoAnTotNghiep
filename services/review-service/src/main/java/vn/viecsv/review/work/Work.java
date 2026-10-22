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
import java.time.Instant;
import vn.viecsv.review.user.Company;
import vn.viecsv.review.user.Student;

/**
 * Một "lần làm việc" giữa một sinh viên và một nhà tuyển dụng: đơn ứng tuyển đã được nhận (kind = application),
 * hoặc lần chốt ứng viên (kind = pick, chức năng đã bỏ, chỉ còn dữ liệu cũ).
 * Lần làm việc mới do recruitment-service báo qua sự kiện recruitment.work khi nhà tuyển dụng nhận một hồ sơ.
 * Nhà tuyển dụng xác nhận đã làm xong thì hai bên mới đánh giá nhau được.
 */
@Entity
@Table(name = "works")
public class Work {

    public static final String APPLICATION = "application";
    public static final String PICK = "pick";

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

    public boolean isDone() {
        return employerDoneAt != null;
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
