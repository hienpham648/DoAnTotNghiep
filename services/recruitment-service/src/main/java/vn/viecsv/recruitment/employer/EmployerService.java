package vn.viecsv.recruitment.employer;

import java.time.Instant;
import java.util.Arrays;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.viecsv.recruitment.job.Cities;
import vn.viecsv.recruitment.notification.NotificationService;
import vn.viecsv.common.ApiException;
import vn.viecsv.recruitment.employer.EmployerDtos.Applicant;
import vn.viecsv.recruitment.employer.EmployerDtos.Dashboard;
import vn.viecsv.recruitment.employer.EmployerDtos.JobApplicants;
import vn.viecsv.recruitment.employer.EmployerDtos.JobCreateRequest;
import vn.viecsv.recruitment.employer.EmployerDtos.MyJob;
import vn.viecsv.recruitment.employer.EmployerDtos.Pricing;
import vn.viecsv.recruitment.employer.EmployerDtos.TierPrice;
import vn.viecsv.recruitment.employer.EmployerDtos.RecentApplication;
import vn.viecsv.recruitment.employer.EmployerDtos.ReviewRequest;
import vn.viecsv.recruitment.job.Application;
import vn.viecsv.recruitment.job.ApplicationRepository;
import vn.viecsv.recruitment.job.Category;
import vn.viecsv.recruitment.job.CategoryRepository;
import vn.viecsv.recruitment.job.Job;
import vn.viecsv.recruitment.job.JobDtos.JobSummary;
import vn.viecsv.recruitment.job.JobEnums.ApplicationStatus;
import vn.viecsv.recruitment.job.JobEnums.EmploymentType;
import vn.viecsv.recruitment.job.JobEnums.JobShift;
import vn.viecsv.recruitment.job.JobEnums.JobStatus;
import vn.viecsv.recruitment.job.JobEnums.JobTier;
import vn.viecsv.recruitment.job.JobEnums.SalaryUnit;
import vn.viecsv.recruitment.job.JobRepository;
import vn.viecsv.recruitment.user.VerificationStatus;
import vn.viecsv.recruitment.user.Availability;
import vn.viecsv.recruitment.user.Company;
import vn.viecsv.recruitment.user.CompanyRepository;
import vn.viecsv.recruitment.user.StudentProfile;

/**
 * Chức năng tuyển dụng của nhà tuyển dụng (hồ sơ doanh nghiệp nằm ở identity-service): đăng và quản lý tin (UC18), xem ứng viên (UC19, UC20),
 * duyệt / từ chối hồ sơ (UC21), thống kê tin của mình (UC23).
 * Mọi thao tác đều kiểm tra tin thuộc đúng công ty của người đang đăng nhập.
 */
@Service
public class EmployerService {

    private final CompanyRepository companies;
    private final CategoryRepository categories;
    private final JobRepository jobs;
    private final ApplicationRepository applications;

    private final NotificationService notifications;

    private final Cities cities;

    public EmployerService(CompanyRepository companies, CategoryRepository categories, JobRepository jobs,
                           ApplicationRepository applications,
                           NotificationService notifications, Cities cities) {
        this.companies = companies;
        this.categories = categories;
        this.jobs = jobs;
        this.applications = applications;
        this.notifications = notifications;
        this.cities = cities;
    }

    private Company company(Long companyId) {
        return companies.findById(companyId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy hồ sơ nhà tuyển dụng."));
    }

    // ---------------------------------------------------------------- tổng quan

    @Transactional(readOnly = true)
    public Dashboard dashboard(Long companyId) {
        Company company = company(companyId);
        List<RecentApplication> recent = applications
                .findTop5ByJob_Company_UserIdAndStatusNotOrderByCreatedAtDesc(companyId, ApplicationStatus.cancelled)
                .stream()
                .map(a -> new RecentApplication(a.getId(), a.getStudent().getFullName(), a.getJob().getId(),
                        a.getJob().getTitle(), a.getCreatedAt(), a.getStatus().name()))
                .toList();
        return new Dashboard(
                jobs.countByCompany_UserIdAndStatus(companyId, JobStatus.approved),
                jobs.countByCompany_UserIdAndStatus(companyId, JobStatus.pending),
                applications.countByJob_Company_UserIdAndStatus(companyId, ApplicationStatus.pending),
                applications.countByJob_Company_UserIdAndStatus(companyId, ApplicationStatus.accepted),
                recent,
                company.getVerificationStatus().name(),
                company.getRejectReason());
    }

    @Transactional(readOnly = true)
    public List<MyJob> myJobs(Long companyId) {
        // Đếm đơn theo (tin, trạng thái) bằng một câu truy vấn, thay vì đếm từng tin
        Map<Long, long[]> counts = new HashMap<>();
        for (Object[] row : applications.countByJobAndStatus(companyId)) {
            ApplicationStatus status = (ApplicationStatus) row[1];
            if (status == ApplicationStatus.cancelled) {
                continue;
            }
            long[] c = counts.computeIfAbsent((Long) row[0], k -> new long[2]);
            c[0] += (Long) row[2];
            if (status == ApplicationStatus.accepted) {
                c[1] += (Long) row[2];
            }
        }
        return jobs.findByCompany_UserIdOrderByCreatedAtDesc(companyId).stream()
                .map(j -> {
                    long[] c = counts.getOrDefault(j.getId(), new long[2]);
                    return new MyJob(JobSummary.from(j), c[0], c[1]);
                })
                .toList();
    }

    /**
     * Bảng giá ba loại tin. Mỗi tài khoản có một lượt đăng tin thường miễn phí,
     * tự áp dụng cho tin thường đầu tiên được quản trị viên duyệt.
     */
    @Transactional(readOnly = true)
    public Pricing pricing(Long companyId) {
        List<TierPrice> tiers = Arrays.stream(JobTier.values()).map(t -> new TierPrice(t.name(), t.price())).toList();
        return new Pricing(tiers, !jobs.existsByCompany_UserIdAndFreePostTrue(companyId));
    }

    /**
     * Đăng tin mới: luôn ở trạng thái chờ quản trị viên duyệt.
     * Doanh nghiệp phải được quản trị viên xác minh trước mới đăng tin được (chống tin lừa đảo).
     */
    @Transactional
    public JobSummary createJob(Long companyId, JobCreateRequest req) {
        if (req.salaryMax() < req.salaryMin()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Lương tối đa phải lớn hơn hoặc bằng lương tối thiểu.");
        }
        if ((req.latitude() == null) != (req.longitude() == null)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Vị trí trên bản đồ thiếu vĩ độ hoặc kinh độ.");
        }
        Company company = company(companyId);
        if (company.getVerificationStatus() != VerificationStatus.verified) {
            throw new ApiException(HttpStatus.FORBIDDEN,
                    "Doanh nghiệp chưa được xác minh nên chưa đăng tin được. Hãy cập nhật đầy đủ hồ sơ doanh nghiệp và chờ quản trị viên xác minh.",
                    "COMPANY_NOT_VERIFIED");
        }
        Category category = categories.findById(req.categoryId())
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Ngành nghề không hợp lệ."));
        Set<JobShift> shifts = new LinkedHashSet<>();
        req.shifts().forEach(s -> shifts.add(JobShift.valueOf(s)));

        Job job = new Job(company, category, req.title().trim(), req.description().trim(),
                trimToNull(req.requirements()), trimToNull(req.benefits()), cities.require(req.city()), req.address().trim(),
                req.salaryMin(), req.salaryMax(), SalaryUnit.valueOf(req.salaryUnit()), req.slots(), req.deadline(),
                req.latitude(), req.longitude(), shifts, EmploymentType.valueOf(req.employmentType()),
                req.tier() == null ? JobTier.standard : JobTier.valueOf(req.tier()), Instant.now());
        Job saved = jobs.save(job);
        notifications.notifyAdmins("job_pending", "Tin tuyển dụng mới chờ duyệt",
                company.getCompanyName() + ": " + saved.getTitle(), "/admin/jobs");
        return JobSummary.from(saved);
    }

    @Transactional
    public JobSummary closeJob(Long companyId, Long jobId) {
        Job job = ownJob(companyId, jobId);
        // Tin đang chờ thanh toán cũng đóng được: nhà tuyển dụng đổi ý, không đăng nữa
        if (job.getStatus() != JobStatus.approved && job.getStatus() != JobStatus.awaiting_payment) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Chỉ đóng được tin đang tuyển hoặc đang chờ thanh toán.");
        }
        job.close();
        return JobSummary.from(job);
    }

    @Transactional(readOnly = true)
    public JobApplicants applicants(Long companyId, Long jobId) {
        Job job = ownJob(companyId, jobId);
        List<Applicant> list = applications
                .findByJob_IdAndStatusNotOrderByCreatedAtAsc(jobId, ApplicationStatus.cancelled).stream()
                .map(this::toApplicant)
                .toList();
        long accepted = list.stream().filter(a -> a.status().equals(ApplicationStatus.accepted.name())).count();
        return new JobApplicants(JobSummary.from(job), accepted, list);
    }

    /**
     * UC21: nhận hoặc từ chối hồ sơ. Khóa dòng tin (SELECT ... FOR UPDATE) trước khi đếm số người đã nhận,
     * để hai lần bấm "Nhận" cùng lúc không vượt số lượng cần tuyển.
     */
    @Transactional
    public Applicant review(Long companyId, Long applicationId, ReviewRequest req) {
        Application a = applications.findById(applicationId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy đơn ứng tuyển."));
        Job job = jobs.findByIdForUpdate(a.getJob().getId()).orElseThrow();
        if (!job.getCompany().getUserId().equals(companyId)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy đơn ứng tuyển.");
        }
        if (a.getStatus() != ApplicationStatus.pending) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Đơn này đã được xử lý hoặc đã bị hủy.");
        }
        ApplicationStatus decision = ApplicationStatus.valueOf(req.decision());
        if (decision == ApplicationStatus.accepted
                && applications.countByJob_IdAndStatus(job.getId(), ApplicationStatus.accepted) >= job.getSlots()) {
            throw new ApiException(HttpStatus.CONFLICT, "Tin đã nhận đủ " + job.getSlots() + " người, không nhận thêm được.");
        }
        a.review(decision, trimToNull(req.feedback()), Instant.now());
        String what = "\"" + job.getTitle() + "\" - " + job.getCompany().getCompanyName()
                + (a.getFeedback() != null ? ". Phản hồi: " + a.getFeedback() : "");
        if (decision == ApplicationStatus.accepted) {
            notifications.notify(a.getStudent().getUserId(), "application_accepted", "Hồ sơ của bạn được nhận",
                    what, "/student/applications");
        } else {
            notifications.notify(a.getStudent().getUserId(), "application_rejected", "Hồ sơ chưa phù hợp",
                    what, "/student/applications");
        }
        return toApplicant(a);
    }

    /** UC20: CV ứng viên đã gửi kèm đơn; chỉ nhà tuyển dụng của tin đó xem được. */
    @Transactional(readOnly = true)
    public Application applicationWithCv(Long companyId, Long applicationId) {
        Application a = applications.findById(applicationId)
                .filter(x -> x.getJob().getCompany().getUserId().equals(companyId))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy đơn ứng tuyển."));
        if (a.getCvFileKey() == null) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Ứng viên không gửi kèm file CV.");
        }
        return a;
    }

    // ----------------------------------------------------------------

    private Job ownJob(Long companyId, Long jobId) {
        return jobs.findById(jobId)
                .filter(j -> j.getCompany().getUserId().equals(companyId))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy tin tuyển dụng."));
    }

    private Applicant toApplicant(Application a) {
        StudentProfile s = a.getStudent();
        return new Applicant(a.getId(), a.getStatus().name(), a.getMessage(), a.getFeedback(), a.getCreatedAt(),
                s.getFullName(), s.getEmail(), s.getPhone(), s.getSchool(), s.getMajor(), availabilityShifts(s),
                a.getCvFileName());
    }

    /** Tóm tắt lịch rảnh thành các ca: sáng / chiều / tối / đêm. */
    private static List<String> availabilityShifts(StudentProfile s) {
        Set<JobShift> result = new TreeSet<>();
        for (Availability a : s.getAvailability()) {
            result.add(JobShift.valueOf(a.getShift().name()));
        }
        return result.stream().map(Enum::name).toList();
    }

    private static String trimToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
