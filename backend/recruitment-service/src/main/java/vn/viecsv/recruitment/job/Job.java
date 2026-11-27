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
import java.util.List;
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

    /** Số lượt xem trang chi tiết tin (JobViews tăng số này, đã lọc xem lại trong 30 phút) */
    @Column(name = "view_count", nullable = false)
    private int viewCount;

    /** Tin yêu cầu ứng viên có file CV trong hồ sơ; false là việc không cần CV */
    @Column(name = "cv_required", nullable = false)
    private boolean cvRequired;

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

    /** Ảnh đính kèm: mỗi ảnh một mục dạng "khóa file:số byte", cách nhau bằng dấu phẩy (tối đa 5 ảnh) */
    @Column(name = "image_keys")
    private String imageKeys;

    /** Ngành học phù hợp với tin, cách nhau bằng dấu phẩy (không bắt buộc), dùng để gợi ý đúng chuyên ngành */
    @Column(name = "target_majors")
    private String targetMajors;

    /** Số giờ mỗi ca (bắt buộc khi trả lương theo giờ), dùng để ước tính thu nhập mỗi tuần */
    @Column(name = "hours_per_shift")
    private Double hoursPerShift;

    /** Số buổi làm mỗi tuần, từ daysMin tới daysMax (1 tới 7). Tin cũ để trống */
    @Column(name = "days_min")
    private Short daysMin;

    @Column(name = "days_max")
    private Short daysMax;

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

    /** Nội dung tin (JSON) ngay trước khi nhà tuyển dụng sửa, để quản trị viên so sánh khi duyệt lại; xem JobChanges */
    @Column(name = "previous_version")
    private String previousVersion;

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
               EmploymentType employmentType, JobTier tier, boolean cvRequired, Instant createdAt) {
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
        this.cvRequired = cvRequired;
        this.createdAt = createdAt;
    }

    /** Đang tuyển và còn hạn nộp: sinh viên thấy và ứng tuyển được. */
    public boolean isOpen(LocalDate today) {
        return status == JobStatus.approved && !deadline.isBefore(today);
    }

    /** Quản trị viên đã gỡ vì vi phạm: tin đóng kèm lý do (nhà tuyển dụng tự đóng thì không có lý do). */
    public boolean isRemovedForViolation() {
        return status == JobStatus.closed && rejectReason != null;
    }

    /** Ai cũng mở được trang tin: tin đang hiển thị, hoặc tin đã đóng mà không phải bị gỡ vì vi phạm. */
    public boolean isPublicPage() {
        return status == JobStatus.approved || status == JobStatus.closed && !isRemovedForViolation();
    }

    /** Các mục ảnh dạng "khóa file:số byte". */
    public List<String> imageEntries() {
        return imageKeys == null || imageKeys.isBlank() ? List.of() : List.of(imageKeys.split(","));
    }

    /** Khóa file của từng ảnh trong kho lưu trữ, đúng thứ tự. */
    public List<String> imageKeys() {
        return imageEntries().stream().map(e -> e.substring(0, e.lastIndexOf(':'))).toList();
    }

    /** Dung lượng từng ảnh (byte), đúng thứ tự ảnh. */
    public List<Long> imageSizes() {
        return imageEntries().stream().map(e -> Long.parseLong(e.substring(e.lastIndexOf(':') + 1))).toList();
    }

    public int imageCount() {
        return imageEntries().size();
    }

    /** Tổng dung lượng ảnh (byte), dùng để tính phí đăng tin. */
    public long imageBytes() {
        return imageEntries().stream().mapToLong(e -> Long.parseLong(e.substring(e.lastIndexOf(':') + 1))).sum();
    }

    public void setImageEntries(List<String> entries) {
        this.imageKeys = entries.isEmpty() ? null : String.join(",", entries);
    }

    public String getTargetMajors() { return targetMajors; }
    public Double getHoursPerShift() { return hoursPerShift; }
    public Integer getDaysMin() { return daysMin == null ? null : daysMin.intValue(); }
    public Integer getDaysMax() { return daysMax == null ? null : daysMax.intValue(); }

    public void setSchedule(Double hoursPerShift, Integer daysMin, Integer daysMax) {
        this.hoursPerShift = hoursPerShift;
        this.daysMin = daysMin == null ? null : daysMin.shortValue();
        this.daysMax = daysMax == null ? null : daysMax.shortValue();
    }

    /**
     * Ước tính thu nhập mỗi tuần {thấp nhất, cao nhất} (đồng, làm tròn tới nghìn), null khi không tính được.
     * Theo giờ: lương × số giờ mỗi ca × số buổi. Theo ca: lương × số buổi. Theo tháng: không tính.
     */
    public int[] weeklyIncome() {
        if (daysMin == null || daysMax == null || salaryUnit == SalaryUnit.month) {
            return null;
        }
        double perDay;
        double perDayMax;
        if (salaryUnit == SalaryUnit.hour) {
            if (hoursPerShift == null) {
                return null;
            }
            perDay = salaryMin * hoursPerShift;
            perDayMax = salaryMax * hoursPerShift;
        } else {
            perDay = salaryMin;
            perDayMax = salaryMax;
        }
        return new int[] { roundK(perDay * daysMin), roundK(perDayMax * daysMax) };
    }

    private static int roundK(double v) {
        return (int) (Math.round(v / 1000.0) * 1000);
    }

    public void setTargetMajors(String majors) {
        this.targetMajors = majors == null || majors.isBlank() ? null : majors.trim();
    }

    public List<String> targetMajorList() {
        return targetMajors == null ? List.of()
                : java.util.Arrays.stream(targetMajors.split(",")).map(String::trim).filter(s -> !s.isEmpty()).toList();
    }

    /** Tin đã trả phí hoặc dùng lượt miễn phí: duyệt lại sau khi sửa thì không thu phí lần nữa. */
    public boolean isPaidFor() {
        return freePost || paidAt != null;
    }

    /** Nhà tuyển dụng sửa nội dung tin. Loại tin và hạn nộp đổi bằng changeTierAndDeadline (chỉ khi tin chưa tính phí). */
    public void update(Category category, String title, String description, String requirements, String benefits,
                       String city, String address, int salaryMin, int salaryMax, SalaryUnit salaryUnit, int slots,
                       Double latitude, Double longitude, Set<JobShift> shifts, EmploymentType employmentType,
                       boolean cvRequired) {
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
        this.latitude = latitude;
        this.longitude = longitude;
        this.shifts.retainAll(shifts);
        this.shifts.addAll(shifts);
        this.employmentType = employmentType;
        this.cvRequired = cvRequired;
    }

    public void changeTierAndDeadline(JobTier tier, LocalDate deadline) {
        this.tier = tier;
        this.deadline = deadline;
    }

    /**
     * Ghi nhớ nội dung trước khi sửa. Chỉ ghi lần đầu: sửa tiếp nhiều lần trước khi được duyệt lại thì
     * vẫn giữ bản mà quản trị viên đã xem.
     */
    public void rememberVersion(String snapshot) {
        if (previousVersion == null) {
            previousVersion = snapshot;
        }
    }

    public String getPreviousVersion() { return previousVersion; }

    /** Sau khi sửa: tin quay về chờ quản trị viên duyệt (tin đang hiển thị thì tạm ẩn cho tới khi được duyệt lại). */
    public void resubmit() {
        status = JobStatus.pending;
        rejectReason = null;
        reviewedBy = null;
        reviewedAt = null;
    }

    /** Duyệt lại một tin đã tính phí: hiển thị ngay. */
    public void approve(Long adminId, Instant now) {
        status = JobStatus.approved;
        rejectReason = null;
        reviewedBy = adminId;
        reviewedAt = now;
        previousVersion = null;
    }

    /** Duyệt và hiển thị ngay, không thu phí: tin dùng lượt miễn phí của tài khoản. */
    public void approveFree(Long adminId, Instant now) {
        status = JobStatus.approved;
        freePost = true;
        rejectReason = null;
        reviewedBy = adminId;
        reviewedAt = now;
        previousVersion = null;
    }

    /** Duyệt nội dung; tin chỉ hiển thị sau khi nhà tuyển dụng thanh toán phí đăng tin. */
    public void awaitPayment(Long adminId, Instant now) {
        status = JobStatus.awaiting_payment;
        rejectReason = null;
        reviewedBy = adminId;
        reviewedAt = now;
        previousVersion = null;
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
        previousVersion = null;
    }

    public void close() {
        status = JobStatus.closed;
    }

    /** Quản trị viên gỡ tin vi phạm: đóng hẳn (không sửa, không gửi duyệt lại), ghi lý do. Phí đã trả không hoàn. */
    public void removeForViolation(Long adminId, String reason, Instant now) {
        status = JobStatus.closed;
        rejectReason = reason;
        reviewedBy = adminId;
        reviewedAt = now;
        previousVersion = null;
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
    public int getViewCount() { return viewCount; }
    public boolean isCvRequired() { return cvRequired; }
    public JobTier getTier() { return tier; }
    public boolean isFreePost() { return freePost; }
    public Instant getPaidAt() { return paidAt; }
    public JobStatus getStatus() { return status; }
    public String getRejectReason() { return rejectReason; }
    public Instant getCreatedAt() { return createdAt; }
    public Set<JobShift> getShifts() { return shifts; }
}
