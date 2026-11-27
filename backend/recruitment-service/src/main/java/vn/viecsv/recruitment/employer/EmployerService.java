package vn.viecsv.recruitment.employer;

import java.time.Instant;
import java.time.LocalDate;
import java.util.Arrays;
import java.util.Comparator;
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
import vn.viecsv.recruitment.billing.PaymentClient;
import vn.viecsv.common.ApiException;
import vn.viecsv.common.events.EventPublisher;
import vn.viecsv.common.events.Topics;
import vn.viecsv.common.events.WorkEvent;
import vn.viecsv.recruitment.employer.EmployerDtos.Applicant;
import vn.viecsv.recruitment.employer.EmployerDtos.Dashboard;
import vn.viecsv.recruitment.employer.EmployerDtos.JobApplicants;
import vn.viecsv.recruitment.employer.EmployerDtos.JobCreateRequest;
import vn.viecsv.recruitment.employer.EmployerDtos.JobEdit;
import vn.viecsv.recruitment.employer.EmployerDtos.MyJob;
import vn.viecsv.recruitment.employer.EmployerDtos.FeeRules;
import vn.viecsv.recruitment.employer.EmployerDtos.Pricing;
import vn.viecsv.recruitment.job.JobFees;
import vn.viecsv.recruitment.employer.EmployerDtos.TierPrice;
import vn.viecsv.recruitment.employer.EmployerDtos.RecentApplication;
import vn.viecsv.recruitment.employer.EmployerDtos.ReviewRequest;
import vn.viecsv.recruitment.job.Application;
import vn.viecsv.recruitment.job.ApplicationRepository;
import vn.viecsv.recruitment.job.Category;
import vn.viecsv.recruitment.job.CategoryRepository;
import vn.viecsv.recruitment.job.Job;
import vn.viecsv.recruitment.job.JobChanges;
import vn.viecsv.recruitment.job.JobDtos.JobSummary;
import vn.viecsv.recruitment.job.JobEnums.ApplicationStatus;
import vn.viecsv.recruitment.job.JobEnums.EmploymentType;
import vn.viecsv.recruitment.job.JobEnums.JobShift;
import vn.viecsv.recruitment.job.JobEnums.JobStatus;
import vn.viecsv.recruitment.job.JobEnums.JobTier;
import vn.viecsv.recruitment.job.JobEnums.SalaryUnit;
import vn.viecsv.recruitment.job.JobRepository;
import vn.viecsv.recruitment.job.JobSearch;
import vn.viecsv.recruitment.user.VerificationStatus;
import vn.viecsv.recruitment.user.Availability;
import vn.viecsv.recruitment.user.Company;
import vn.viecsv.recruitment.user.CompanyRepository;
import vn.viecsv.recruitment.user.StudentProfile;
import vn.viecsv.recruitment.user.Skill;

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

    private final RatingClient ratings;
    private final EventPublisher events;

    private final PaymentClient payments;

    private final JobChanges jobChanges;

    public EmployerService(CompanyRepository companies, CategoryRepository categories, JobRepository jobs,
                           ApplicationRepository applications,
                           NotificationService notifications, Cities cities, RatingClient ratings,
                           PaymentClient payments, JobChanges jobChanges, EventPublisher events) {
        this.companies = companies;
        this.categories = categories;
        this.jobs = jobs;
        this.applications = applications;
        this.notifications = notifications;
        this.cities = cities;
        this.ratings = ratings;
        this.events = events;
        this.payments = payments;
        this.jobChanges = jobChanges;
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
                .map(a -> new RecentApplication(a.getId(), a.getStudent().getUserId(), a.getStudent().getFullName(),
                        a.getStudent().getSchool(), a.getStudent().getMajor(), a.getJob().getId(), a.getJob().getTitle(),
                        a.getCreatedAt(), a.getStatus().name(), a.getStage(), a.getViewedAt()))
                .toList();
        return new Dashboard(
                // Đang tuyển: đã đăng, còn hạn nộp và chưa đủ người (giống điều kiện sinh viên còn thấy tin)
                jobs.count(JobSearch.company(companyId).and(JobSearch.open(LocalDate.now()))),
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
        List<TierPrice> tiers = Arrays.stream(JobTier.values()).map(t -> new TierPrice(t.name(), t.perDay())).toList();
        return new Pricing(tiers, !jobs.existsByCompany_UserIdAndFreePostTrue(companyId),
                new FeeRules(JobFees.MAX_DAYS, JobFees.FREE_POST_MAX_DAYS, JobFees.IMAGE_PRICE,
                        JobFees.IMAGE_UNIT_BYTES, JobFees.MAX_IMAGES, JobFees.MAX_IMAGE_BYTES, JobFees.MIN_FEE));
    }

    /**
     * Đăng tin mới: luôn ở trạng thái chờ quản trị viên duyệt.
     * Doanh nghiệp phải được quản trị viên xác minh trước mới đăng tin được (chống tin lừa đảo).
     */
    @Transactional
    public JobSummary createJob(Long companyId, JobCreateRequest req) {
        checkContent(req);
        requireFutureDeadline(req.deadline());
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
                req.tier() == null ? JobTier.standard : JobTier.valueOf(req.tier()),
                Boolean.TRUE.equals(req.cvRequired()), Instant.now());
        job.setTargetMajors(req.targetMajors());
        job.setSchedule(checkSchedule(req), req.daysMin(), req.daysMax());
        Job saved = jobs.save(job);
        notifications.notifyAdmins("job_pending", "Tin tuyển dụng mới chờ duyệt",
                company.getCompanyName() + ": " + saved.getTitle(), "/admin/jobs");
        return JobSummary.from(saved);
    }

    /** Dữ liệu của một tin để đưa vào form sửa. */
    @Transactional(readOnly = true)
    public JobEdit jobForEdit(Long companyId, Long jobId) {
        Job job = ownJob(companyId, jobId);
        return new JobEdit(JobSummary.from(job), job.getDescription(), job.getRequirements(), job.getBenefits(),
                job.isPaidFor(), applications.countByJob_IdAndStatus(jobId, ApplicationStatus.accepted),
                job.imageSizes(), job.getTargetMajors());
    }

    /**
     * Sửa tin. Sửa xong tin luôn quay về "chờ duyệt": tin bị từ chối được xét lại, tin đang hiển thị tạm ẩn
     * cho tới khi quản trị viên duyệt lại (để nội dung mới cũng qua kiểm duyệt).
     * - Tin đã tính phí (đã thanh toán hoặc dùng lượt miễn phí): không đổi được loại tin và hạn nộp, vì phí
     *   đã tính theo hai thứ đó; duyệt lại thì hiển thị ngay, không thu phí lần nữa.
     * - Tin đang chờ thanh toán: mã thanh toán đang chờ bị bỏ, vì loại tin và số tiền có thể đổi.
     * - Tin đã đóng: không sửa được.
     */
    @Transactional
    public JobSummary updateJob(Long companyId, Long jobId, JobCreateRequest req) {
        // Khóa dòng tin: sửa tin và các thao tác khác trên tin đó (thanh toán, nhận ứng viên) không chạy chồng nhau
        Job job = jobs.findByIdForUpdate(jobId)
                .filter(j -> j.getCompany().getUserId().equals(companyId))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy tin tuyển dụng."));
        if (job.getStatus() == JobStatus.closed) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Tin đã đóng không sửa được. Bạn có thể đăng tin mới.");
        }
        // Tin đã tính phí (đã thanh toán hoặc dùng lượt miễn phí) thì không sửa được nữa: phí tính theo nội dung lúc thanh toán
        if (job.isPaidFor()) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "Tin đã thanh toán phí đăng tin nên không sửa được nữa. Muốn đổi nội dung, hãy đóng tin và đăng tin mới.",
                    "JOB_FEE_LOCKED");
        }
        checkContent(req);
        if (job.getStatus() == JobStatus.awaiting_payment) {
            // Hủy mã thanh toán đang chờ bên payment-service. Nếu tiền vừa về đúng lúc này thì tin thành
            // "đã thanh toán" và đi theo nhánh tin đã tính phí bên dưới
            closePendingPayment(job);
        }
        long accepted = applications.countByJob_IdAndStatus(jobId, ApplicationStatus.accepted);
        if (req.slots() < accepted) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "Tin đã nhận " + accepted + " người nên số lượng cần tuyển không được nhỏ hơn " + accepted + ".");
        }
        // Tin mà quản trị viên đã xem (đã duyệt hoặc từ chối): giữ lại nội dung cũ để họ thấy mục nào đã đổi.
        // Tin mới đăng đang chờ duyệt lần đầu thì quản trị viên chưa xem bản nào, không cần so sánh.
        if (job.getStatus() != JobStatus.pending) {
            job.rememberVersion(jobChanges.snapshot(job));
        }
        JobTier tier = req.tier() == null ? job.getTier() : JobTier.valueOf(req.tier());
        requireFutureDeadline(req.deadline());
        job.changeTierAndDeadline(tier, req.deadline());
        Category category = categories.findById(req.categoryId())
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Ngành nghề không hợp lệ."));
        Set<JobShift> shifts = new LinkedHashSet<>();
        req.shifts().forEach(s -> shifts.add(JobShift.valueOf(s)));
        job.update(category, req.title().trim(), req.description().trim(), trimToNull(req.requirements()),
                trimToNull(req.benefits()), cities.require(req.city()), req.address().trim(), req.salaryMin(),
                req.salaryMax(), SalaryUnit.valueOf(req.salaryUnit()), req.slots(), req.latitude(), req.longitude(),
                shifts, EmploymentType.valueOf(req.employmentType()), Boolean.TRUE.equals(req.cvRequired()));
        job.setTargetMajors(req.targetMajors());
        job.setSchedule(checkSchedule(req), req.daysMin(), req.daysMax());
        boolean wasPending = job.getStatus() == JobStatus.pending;
        job.resubmit();
        // Tin vốn đang chờ duyệt thì quản trị viên đã có thông báo rồi, không báo thêm
        if (!wasPending) {
            notifications.notifyAdmins("job_pending", "Tin tuyển dụng sửa lại chờ duyệt",
                    job.getCompany().getCompanyName() + ": " + job.getTitle(), "/admin/jobs");
        }
        return JobSummary.from(job);
    }

    @Transactional
    public JobSummary closeJob(Long companyId, Long jobId) {
        // Khóa dòng tin: không chạy chồng với sự kiện "đã thanh toán" từ payment-service tới cùng lúc
        Job job = jobs.findByIdForUpdate(jobId)
                .filter(j -> j.getCompany().getUserId().equals(companyId))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy tin tuyển dụng."));
        // Tin đang chờ thanh toán cũng đóng được: nhà tuyển dụng đổi ý, không đăng nữa
        if (job.getStatus() != JobStatus.approved && job.getStatus() != JobStatus.awaiting_payment) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Chỉ đóng được tin đang tuyển hoặc đang chờ thanh toán.");
        }
        if (job.getStatus() == JobStatus.awaiting_payment) {
            // Hủy mã thanh toán đang chờ, để không ai trả tiền cho một tin đã đóng. Nếu tiền vừa về đúng lúc này
            // thì tin thành "đang tuyển" trước khi bị đóng, giao dịch vẫn được ghi nhận là đã thanh toán.
            closePendingPayment(job);
        }
        job.close();
        return JobSummary.from(job);
    }

    /**
     * Nhờ payment-service bỏ các mã thanh toán đang chờ của tin (REST nội bộ, cần câu trả lời ngay).
     * payment-service báo tiền đã về thì ghi nhận luôn ở đây; sự kiện payment.paid tới sau sẽ được bỏ qua.
     * payment-service không trả lời thì báo "hệ thống đang bận" và không sửa / đóng tin, để không có mã thanh toán
     * nào còn hiệu lực cho một tin đã đổi.
     */
    private void closePendingPayment(Job job) {
        PaymentClient.PendingResult result = payments.closePending(job.getId());
        if (result.paid() && job.getPaidAt() == null) {
            job.markPaid(result.paidAt());
        }
    }

    /**
     * Danh sách ứng viên của một tin. Mở danh sách là nhà tuyển dụng đã xem các hồ sơ trong đó:
     * hồ sơ đang chờ lần đầu được xem thì ghi nhận và báo cho sinh viên "nhà tuyển dụng đã xem hồ sơ".
     */
    @Transactional
    public JobApplicants applicants(Long companyId, Long jobId) {
        Job job = ownJob(companyId, jobId);
        List<Application> found = applications.findByJob_IdAndStatusNotOrderByCreatedAtAsc(jobId, ApplicationStatus.cancelled);
        Instant now = Instant.now();
        for (Application a : found) {
            if (a.getStatus() == ApplicationStatus.pending && a.markViewed(now)) {
                notifications.notify(a.getStudent().getUserId(), "application_viewed", "Nhà tuyển dụng đã xem hồ sơ của bạn",
                        job.getCompany().getCompanyName() + " đã xem hồ sơ ứng tuyển vị trí \"" + job.getTitle() + "\".",
                        "/student/applications");
            }
        }
        // Điểm đánh giá của mọi ứng viên hỏi review-service một lần
        Map<Long, RatingClient.Stat> stats = ratings.ofStudents(
                found.stream().map(a -> a.getStudent().getUserId()).toList());
        // Sinh viên có huy hiệu (email trường) xếp trước, cùng nhóm thì giữ thứ tự nộp hồ sơ
        List<Applicant> list = found.stream().map(a -> toApplicant(a, stats))
                .sorted(Comparator.comparingInt((Applicant a) -> "student".equals(a.profileKind()) ? 0
                        : "graduate".equals(a.profileKind()) ? 1 : 2)).toList();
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
        // Viết thành câu đầy đủ: nội dung này hiện ở cái chuông và cả trong email gửi cho sinh viên
        String company = job.getCompany().getCompanyName();
        String feedback = a.getFeedback() != null ? " Phản hồi của nhà tuyển dụng: " + a.getFeedback() : "";
        if (decision == ApplicationStatus.accepted) {
            // Bắt đầu một lần làm việc: review-service ghi lại để sau này nhà tuyển dụng đánh giá sinh viên
            events.publish(Topics.RECRUITMENT_WORK, String.valueOf(a.getId()),
                    new WorkEvent(a.getId(), companyId, company, a.getStudent().getUserId(),
                            a.getStudent().getFullName(), job.getTitle(), a.getReviewedAt(),
                            job.getEmploymentType().name()));
            notifications.notify(a.getStudent().getUserId(), "application_accepted", "Chúc mừng, bạn đã được nhận",
                    company + " đã nhận bạn vào vị trí \"" + job.getTitle() + "\". Hãy chú ý email, điện thoại và tin nhắn"
                            + " trên ViệcSV để nhà tuyển dụng liên hệ trao đổi lịch làm việc." + feedback,
                    "/student/applications");
        } else {
            notifications.notify(a.getStudent().getUserId(), "application_rejected", "Hồ sơ chưa phù hợp",
                    company + " chưa chọn hồ sơ của bạn cho vị trí \"" + job.getTitle() + "\"." + feedback
                            + " Bạn có thể tìm các việc khác đang tuyển.", "/student/applications");
        }
        return toApplicant(a, ratings.ofStudents(List.of(a.getStudent().getUserId())));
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

    private static void checkContent(JobCreateRequest req) {
        if (req.salaryMax() < req.salaryMin()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Lương tối đa phải lớn hơn hoặc bằng lương tối thiểu.");
        }
        if ((req.latitude() == null) != (req.longitude() == null)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Vị trí trên bản đồ thiếu vĩ độ hoặc kinh độ.");
        }
    }

    private static void requireFutureDeadline(LocalDate deadline) {
        if (!deadline.isAfter(LocalDate.now())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Hạn nộp phải sau hôm nay.");
        }
        if (deadline.isAfter(JobFees.today().plusDays(JobFees.MAX_DAYS - 1L))) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Tin hiển thị tối đa " + JobFees.MAX_DAYS + " ngày, hãy chọn hạn nộp gần hơn.");
        }
    }

    private Job ownJob(Long companyId, Long jobId) {
        return jobs.findById(jobId)
                .filter(j -> j.getCompany().getUserId().equals(companyId))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy tin tuyển dụng."));
    }

    private Applicant toApplicant(Application a, Map<Long, RatingClient.Stat> stats) {
        StudentProfile s = a.getStudent();
        RatingClient.Stat stat = stats.get(s.getUserId());
        return new Applicant(a.getId(), a.getStatus().name(), a.getMessage(), a.getFeedback(), a.getCreatedAt(),
                s.getFullName(), s.getEmail(), s.getPhone(), s.getSchool(), s.getMajor(),
                s.getStudyYear(), s.getCity(), s.getDateOfBirth(), s.getBio(),
                s.getSkills().stream().map(Skill::getName).toList(), availabilityShifts(s),
                a.getCvFileName(), s.getUserId(), stat == null ? null : stat.average(), stat == null ? 0 : stat.count(),
                a.getStage(), a.getInterviewInvitedAt(), vn.viecsv.common.SchoolEmail.isSchool(s.getEmail()),
                s.getKind(), s.getGraduationYear(), a.getCompletedAt());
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

    /** Số giờ mỗi ca bắt buộc khi trả lương theo giờ (để ước tính thu nhập), số buổi từ không lớn hơn số buổi đến. */
    private static Double checkSchedule(JobCreateRequest req) {
        if (req.daysMin() > req.daysMax()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Số buổi mỗi tuần: số đầu không được lớn hơn số sau.");
        }
        if ("hour".equals(req.salaryUnit())) {
            if (req.hoursPerShift() == null) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Trả lương theo giờ thì vui lòng nhập số giờ mỗi ca.");
            }
            return req.hoursPerShift();
        }
        return req.hoursPerShift();
    }
}
