package vn.viecsv.recruitment.job;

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
import java.time.LocalDate;
import java.util.LinkedHashSet;
import java.util.Set;
import org.hibernate.annotations.BatchSize;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import vn.viecsv.recruitment.job.JobEnums.EmploymentType;
import vn.viecsv.recruitment.job.JobEnums.JobShift;
import vn.viecsv.recruitment.job.JobEnums.JobStatus;
import vn.viecsv.recruitment.job.JobEnums.JobTier;
import vn.viecsv.recruitment.job.JobEnums.SalaryUnit;
import vn.viecsv.recruitment.user.Company;

@Entity
@Table(name = "jobs")
public class Job {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "company_id")
    private Company company;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "category_id")
    private Category category;

    @Column(nullable = false)
    private String title;

    @Column(nullable = false)
    private String description;

    /** Mỗi dòng một ý */
    private String requirements;

    /** Mỗi dòng một ý */
    private String benefits;

    @Column(nullable = false)
    private String city;

    @Column(nullable = false)
    private String address;

    @Column(name = "salary_min", nullable = false)
    private int salaryMin;

    @Column(name = "salary_max", nullable = false)
    private int salaryMax;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(name = "salary_unit", nullable = false)
    private SalaryUnit salaryUnit;

    @Column(nullable = false)
    private short slots;

    @Column(nullable = false)
    private LocalDate deadline;

    /** Vị trí nơi làm việc trên bản đồ (không bắt buộc) */
    private Double latitude;

    private Double longitude;

    /** Bán thời gian hoặc thời vụ */
    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(name = "employment_type", nullable = false)
    private EmploymentType employmentType = EmploymentType.part_time;

    /** Loại tin: thường, nổi bật, tuyển gấp */
    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(nullable = false)
    private JobTier tier = JobTier.standard;

    /** Tin dùng lượt miễn phí của tài khoản (mỗi tài khoản tối đa một tin) */
    @Column(name = "free_post", nullable = false)
    private boolean freePost;

    @Column(name = "paid_at")
    private Instant paidAt;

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
    @CollectionTable(name = "job_shifts", joinColumns = @JoinColumn(name = "job_id"))
    @Column(name = "shift", nullable = false)
    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @BatchSize(size = 50)
    private Set<JobShift> shifts = new LinkedHashSet<>();

    protected Job() {
    }

    public Job(Company company, Category category, String title, String description, String requirements,
               String benefits, String city, String address, int salaryMin, int salaryMax, SalaryUnit salaryUnit,
               int slots, LocalDate deadline, Double latitude, Double longitude, Set<JobShift> shifts,
               EmploymentType employmentType, JobTier tier, Instant createdAt) {
        this.company = company;
        this.category = category;
        this.title = title;
        this.description = description;
        this.requirements = requirements;
        this.benefits = benefits;
        this.city = city;
        this.address = address;
        this.salaryMin = salaryMin;
        this.salaryMax = salaryMax;
        this.salaryUnit = salaryUnit;
        this.slots = (short) slots;
        this.deadline = deadline;
        this.latitude = latitude;
        this.longitude = longitude;
        this.shifts = new LinkedHashSet<>(shifts);
        this.employmentType = employmentType;
        this.tier = tier;
        this.createdAt = createdAt;
    }

    /** Đang tuyển và còn hạn nộp: sinh viên thấy và ứng tuyển được. */
    public boolean isOpen(LocalDate today) {
        return status == JobStatus.approved && !deadline.isBefore(today);
    }

    /** Duyệt và hiển thị ngay, không thu phí: tin dùng lượt miễn phí của tài khoản. */
    public void approveFree(Long adminId, Instant now) {
        status = JobStatus.approved;
        freePost = true;
        rejectReason = null;
        reviewedBy = adminId;
        reviewedAt = now;
    }

    /** Duyệt nội dung; tin chỉ hiển thị sau khi nhà tuyển dụng thanh toán phí đăng tin. */
    public void awaitPayment(Long adminId, Instant now) {
        status = JobStatus.awaiting_payment;
        rejectReason = null;
        reviewedBy = adminId;
        reviewedAt = now;
    }

    /** Đã nhận tiền: tin bắt đầu hiển thị (trừ khi nhà tuyển dụng đã tự đóng tin trước đó). */
    public void markPaid(Instant now) {
        paidAt = now;
        if (status == JobStatus.awaiting_payment) {
            status = JobStatus.approved;
        }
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
    public Company getCompany() { return company; }
    public Category getCategory() { return category; }
    public String getTitle() { return title; }
    public String getDescription() { return description; }
    public String getRequirements() { return requirements; }
    public String getBenefits() { return benefits; }
    public String getCity() { return city; }
    public String getAddress() { return address; }
    public int getSalaryMin() { return salaryMin; }
    public int getSalaryMax() { return salaryMax; }
    public SalaryUnit getSalaryUnit() { return salaryUnit; }
    public int getSlots() { return slots; }
    public LocalDate getDeadline() { return deadline; }
    public Double getLatitude() { return latitude; }
    public Double getLongitude() { return longitude; }
    public EmploymentType getEmploymentType() { return employmentType; }
    public JobTier getTier() { return tier; }
    public boolean isFreePost() { return freePost; }
    public Instant getPaidAt() { return paidAt; }
    public JobStatus getStatus() { return status; }
    public String getRejectReason() { return rejectReason; }
    public Instant getCreatedAt() { return createdAt; }
    public Set<JobShift> getShifts() { return shifts; }
}
