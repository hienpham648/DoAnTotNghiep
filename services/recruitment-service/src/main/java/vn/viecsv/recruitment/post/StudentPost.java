package vn.viecsv.recruitment.post;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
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
import java.util.LinkedHashSet;
import java.util.Set;
import org.hibernate.annotations.BatchSize;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import vn.viecsv.recruitment.job.Category;
import vn.viecsv.recruitment.job.JobEnums.JobShift;
import vn.viecsv.recruitment.job.JobEnums.JobStatus;
import vn.viecsv.recruitment.job.JobEnums.SalaryUnit;
import vn.viecsv.recruitment.user.StudentProfile;

/**
 * Tin tìm việc sinh viên tự đăng (kèm CV). Chờ quản trị viên duyệt rồi mới hiện công khai,
 * giống tin tuyển dụng.
 */
@Entity
@Table(name = "student_posts")
public class StudentPost {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "student_id")
    private StudentProfile student;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "category_id")
    private Category category;

    @Column(nullable = false)
    private String title;

    @Column(nullable = false)
    private String description;

    @Column(nullable = false)
    private String city;

    @Column(name = "expected_salary")
    private Integer expectedSalary;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(name = "salary_unit")
    private SalaryUnit salaryUnit;

    /** Bản chụp CV lúc đăng tin */
    @Column(name = "cv_file_key")
    private String cvFileKey;

    @Column(name = "cv_file_name")
    private String cvFileName;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(nullable = false)
    private JobStatus status = JobStatus.pending;

    @Column(name = "reject_reason")
    private String rejectReason;

    @Column(name = "reviewed_by")
    private Long reviewedBy;

    @Column(name = "reviewed_at")
    private Instant reviewedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @ElementCollection
    @CollectionTable(name = "student_post_shifts", joinColumns = @JoinColumn(name = "post_id"))
    @Column(name = "shift", nullable = false)
    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @BatchSize(size = 50)
    private Set<JobShift> shifts = new LinkedHashSet<>();

    protected StudentPost() {
    }

    public StudentPost(StudentProfile student, Category category, String title, String description, String city,
                       Integer expectedSalary, SalaryUnit salaryUnit, Set<JobShift> shifts,
                       String cvFileKey, String cvFileName, Instant createdAt) {
        this.student = student;
        this.category = category;
        this.title = title;
        this.description = description;
        this.city = city;
        this.expectedSalary = expectedSalary;
        this.salaryUnit = salaryUnit;
        this.shifts = new LinkedHashSet<>(shifts);
        this.cvFileKey = cvFileKey;
        this.cvFileName = cvFileKey == null ? null : cvFileName;
        this.createdAt = createdAt;
    }

    /** Sinh viên sửa nội dung tin. cvFileKey: bản chụp CV mới (null thì giữ bản đang có). */
    public void update(Category category, String title, String description, String city, Integer expectedSalary,
                       SalaryUnit salaryUnit, Set<JobShift> shifts, String cvFileKey, String cvFileName) {
        this.category = category;
        this.title = title;
        this.description = description;
        this.city = city;
        this.expectedSalary = expectedSalary;
        this.salaryUnit = salaryUnit;
        this.shifts.retainAll(shifts);
        this.shifts.addAll(shifts);
        if (cvFileKey != null) {
            this.cvFileKey = cvFileKey;
            this.cvFileName = cvFileName;
        }
    }

    /** Sau khi sửa: tin quay về chờ quản trị viên duyệt (tin đang hiển thị thì tạm ẩn cho tới khi được duyệt lại). */
    public void resubmit() {
        status = JobStatus.pending;
        rejectReason = null;
        reviewedBy = null;
        reviewedAt = null;
    }

    public void approve(Long adminId, Instant now) {
        status = JobStatus.approved;
        rejectReason = null;
        reviewedBy = adminId;
        reviewedAt = now;
    }

    public void reject(Long adminId, String reason, Instant now) {
        status = JobStatus.rejected;
        rejectReason = reason;
        reviewedBy = adminId;
        reviewedAt = now;
    }

    public void close() {
        status = JobStatus.closed;
    }

    public Long getId() { return id; }
    public StudentProfile getStudent() { return student; }
    public Category getCategory() { return category; }
    public String getTitle() { return title; }
    public String getDescription() { return description; }
    public String getCity() { return city; }
    public Integer getExpectedSalary() { return expectedSalary; }
    public SalaryUnit getSalaryUnit() { return salaryUnit; }
    public String getCvFileKey() { return cvFileKey; }
    public String getCvFileName() { return cvFileName; }
    public JobStatus getStatus() { return status; }
    public String getRejectReason() { return rejectReason; }
    public Instant getCreatedAt() { return createdAt; }
    public Set<JobShift> getShifts() { return shifts; }
}
