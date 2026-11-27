package vn.viecsv.recruitment.admin;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.viecsv.common.ApiException;
import vn.viecsv.common.web.Paging;
import vn.viecsv.recruitment.admin.AdminDtos.CategoryCount;
import vn.viecsv.recruitment.admin.AdminDtos.CompanyToVerify;
import vn.viecsv.recruitment.admin.AdminDtos.Dashboard;
import vn.viecsv.recruitment.admin.AdminDtos.ReviewJob;
import vn.viecsv.recruitment.job.ApplicationRepository;
import vn.viecsv.recruitment.job.Job;
import vn.viecsv.recruitment.job.JobChanges;
import vn.viecsv.recruitment.job.JobDtos.CompanyInfo;
import vn.viecsv.recruitment.job.JobDtos.JobSummary;
import vn.viecsv.recruitment.job.JobEnums.ApplicationStatus;
import vn.viecsv.recruitment.job.JobEnums.JobStatus;
import vn.viecsv.recruitment.job.JobEnums.JobTier;
import vn.viecsv.recruitment.job.JobFees;
import vn.viecsv.recruitment.job.JobRepository;
import vn.viecsv.recruitment.job.JobSearch;
import vn.viecsv.recruitment.notification.NotificationService;
import vn.viecsv.recruitment.billing.PaymentClient;
import vn.viecsv.recruitment.user.CompanyRepository;
import vn.viecsv.recruitment.user.StudentProfileRepository;
import vn.viecsv.recruitment.user.VerificationStatus;

/**
 * Chức năng tuyển dụng của quản trị viên: kiểm duyệt tin (UC26), thống kê (UC28).
 * Quản lý người dùng và xác minh nhà tuyển dụng nằm ở identity-service.
 */
@Service
public class AdminService {

    private static final Logger log = LoggerFactory.getLogger(AdminService.class);

    private final StudentProfileRepository students;
    private final CompanyRepository companies;
    private final JobRepository jobs;
    private final ApplicationRepository applications;
    private final NotificationService notifications;
    private final PaymentClient payments;
    private final JobChanges jobChanges;

    public AdminService(StudentProfileRepository students, CompanyRepository companies, JobRepository jobs,
                        ApplicationRepository applications, NotificationService notifications,
                        PaymentClient payments, JobChanges jobChanges) {
        this.students = students;
        this.companies = companies;
        this.jobs = jobs;
        this.applications = applications;
        this.notifications = notifications;
        this.payments = payments;
        this.jobChanges = jobChanges;
    }

    /**
     * Số sinh viên, số doanh nghiệp và danh sách chờ xác minh lấy từ bản sao hồ sơ trong schema recruitment;
     * doanh thu hỏi payment-service. payment-service tạm ngừng thì hai ô doanh thu để trống (null),
     * phần còn lại của trang vẫn hiện bình thường.
     */
    @Transactional(readOnly = true)
    public Dashboard dashboard() {
        PaymentClient.Summary paid = null;
        try {
            paid = payments.summary();
        } catch (ApiException e) {
            log.warn("Không lấy được doanh thu từ payment-service: {}", e.getMessage());
        }
        List<CategoryCount> byCategory = applications.countByCategory(ApplicationStatus.cancelled).stream()
                .map(r -> new CategoryCount((String) r[0], (Long) r[1]))
                .toList();
        List<CompanyToVerify> toVerify = companies.findAll().stream()
                // Hồ sơ còn thiếu thông tin thì chưa đưa vào danh sách chờ quản trị viên duyệt
                .filter(c -> c.getVerificationStatus() == VerificationStatus.pending && c.isProfileComplete())
                .map(c -> new CompanyToVerify(CompanyInfo.from(c), c.getTaxCode(), c.getEmail()))
                .toList();
        return new Dashboard(
                students.count(),
                companies.count(),
                jobs.count(JobSearch.open(LocalDate.now())),
                applications.countByStatusNot(ApplicationStatus.cancelled),
                jobs.findByStatusOrderByCreatedAtDesc(JobStatus.pending).stream().map(JobSummary::from).toList(),
                byCategory,
                toVerify,
                jobs.countByStatus(JobStatus.awaiting_payment),
                paid == null ? null : paid.paidCount(),
                paid == null ? null : paid.revenue(),
                paid == null ? null : paid.passRevenue());
    }

    // ---------------------------------------------------------------- kiểm duyệt tin (UC26)

    @Transactional(readOnly = true)
    public List<ReviewJob> jobs(JobStatus status) {
        return jobs.findByStatusOrderByCreatedAtDesc(status).stream().map(this::reviewJob).toList();
    }

    /** Một trang tin theo trạng thái, mới nhất trước; database chỉ đọc đúng số tin của trang đó. */
    @Transactional(readOnly = true)
    public Page<ReviewJob> jobsPage(JobStatus status, int page, int size) {
        return jobs.findByStatus(status, PageRequest.of(Paging.index(page), Paging.size(size),
                Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("id")))).map(this::reviewJob);
    }

    private ReviewJob reviewJob(Job j) {
        return new ReviewJob(JobSummary.from(j), j.getDescription(), j.getRequirements(), j.getBenefits(),
                j.getPreviousVersion() != null, jobChanges.since(j), j.imageCount(), j.getTargetMajors());
    }

    /**
     * Duyệt nội dung tin. Tin thường đầu tiên của tài khoản được đăng miễn phí và hiển thị ngay;
     * các tin khác chuyển sang "chờ thanh toán", thanh toán xong (payment-service phát sự kiện payment.paid) mới hiển thị.
     * Duyệt trước, thu phí sau nên tin bị từ chối không mất tiền và không mất lượt miễn phí.
     * Tin đã tính phí rồi (được sửa và gửi duyệt lại) thì hiển thị ngay.
     */
    @Transactional
    public JobSummary approveJob(Long adminId, Long jobId) {
        Job job = pendingJob(jobId);
        Long companyId = job.getCompany().getUserId();
        if (job.isPaidFor()) {
            // Tin đã hiển thị trước đó, được sửa rồi gửi duyệt lại: không thu phí lần nữa
            job.approve(adminId, Instant.now());
            notifications.notify(companyId, "job_approved", "Tin tuyển dụng đã được duyệt lại",
                    "\"" + job.getTitle() + "\" đang hiển thị công khai trở lại.", "/jobs/" + job.getId());
        } else if (JobFees.freeEligible(job) && !jobs.existsByCompany_UserIdAndFreePostTrue(companyId)) {
            job.approveFree(adminId, Instant.now());
            notifications.notify(companyId, "job_approved", "Tin tuyển dụng đã được duyệt",
                    "\"" + job.getTitle() + "\" đang hiển thị công khai. Đây là tin miễn phí của tài khoản.",
                    "/jobs/" + job.getId());
        } else {
            job.awaitPayment(adminId, Instant.now());
            notifications.notify(companyId, "job_awaiting_payment", "Tin đã được duyệt, chờ thanh toán",
                    "\"" + job.getTitle() + "\": thanh toán " + String.format("%,d", JobFees.fee(job)).replace(',', '.')
                            + " đ phí đăng tin để tin hiển thị.", "/employer/jobs");
        }
        return JobSummary.from(job);
    }

    @Transactional
    public JobSummary rejectJob(Long adminId, Long jobId, String reason) {
        Job job = pendingJob(jobId);
        job.reject(adminId, reason.trim(), Instant.now());
        notifications.notify(job.getCompany().getUserId(), "job_rejected", "Tin tuyển dụng bị từ chối",
                "\"" + job.getTitle() + "\". Lý do: " + reason.trim(), "/employer/jobs");
        return JobSummary.from(job);
    }

    // ----------------------------------------------------------------

    private Job pendingJob(Long jobId) {
        Job job = jobs.findById(jobId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy tin tuyển dụng."));
        if (job.getStatus() != JobStatus.pending) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Tin này đã được kiểm duyệt.");
        }
        return job;
    }
}
