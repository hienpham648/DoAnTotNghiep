package vn.viecsv.backend.admin;

import java.time.Instant;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.viecsv.backend.notification.NotificationService;
import vn.viecsv.backend.admin.AdminDtos.CategoryCount;
import vn.viecsv.backend.admin.AdminDtos.Dashboard;
import vn.viecsv.backend.admin.AdminDtos.ReviewJob;
import vn.viecsv.backend.admin.AdminDtos.UserRow;
import vn.viecsv.backend.common.ApiException;
import vn.viecsv.backend.job.ApplicationRepository;
import vn.viecsv.backend.job.Job;
import vn.viecsv.backend.job.JobDtos.CompanyInfo;
import vn.viecsv.backend.job.JobDtos.JobSummary;
import vn.viecsv.backend.job.JobEnums.ApplicationStatus;
import vn.viecsv.backend.job.JobEnums.JobStatus;
import vn.viecsv.backend.job.JobRepository;
import vn.viecsv.backend.job.JobSearch;
import vn.viecsv.backend.post.StudentPostRepository;
import vn.viecsv.backend.user.AdminProfileRepository;
import vn.viecsv.backend.user.Company;
import vn.viecsv.backend.user.CompanyRepository;
import vn.viecsv.backend.user.StudentProfileRepository;
import vn.viecsv.backend.user.User;
import vn.viecsv.backend.user.UserRepository;
import vn.viecsv.backend.user.UserRole;
import vn.viecsv.backend.user.UserStatus;
import vn.viecsv.backend.user.VerificationStatus;

/**
 * Chức năng của quản trị viên: quản lý người dùng (UC24), xác minh nhà tuyển dụng (UC25),
 * kiểm duyệt tin (UC26), thống kê (UC28).
 */
@Service
public class AdminService {

    private final UserRepository users;
    private final StudentProfileRepository students;
    private final CompanyRepository companies;
    private final AdminProfileRepository admins;
    private final JobRepository jobs;
    private final ApplicationRepository applications;
    private final StudentPostRepository posts;

    private final NotificationService notifications;

    public AdminService(UserRepository users, StudentProfileRepository students, CompanyRepository companies,
                        AdminProfileRepository admins, JobRepository jobs, ApplicationRepository applications,
                        StudentPostRepository posts, NotificationService notifications) {
        this.users = users;
        this.students = students;
        this.companies = companies;
        this.admins = admins;
        this.jobs = jobs;
        this.applications = applications;
        this.posts = posts;
        this.notifications = notifications;
    }

    @Transactional(readOnly = true)
    public Dashboard dashboard() {
        List<CategoryCount> byCategory = applications.countByCategory(ApplicationStatus.cancelled).stream()
                .map(r -> new CategoryCount((String) r[0], (Long) r[1]))
                .toList();
        List<CompanyInfo> toVerify = companies.findAll().stream()
                .filter(c -> c.getVerificationStatus() == VerificationStatus.pending)
                .map(CompanyInfo::from)
                .toList();
        return new Dashboard(
                students.count(),
                companies.count(),
                jobs.count(JobSearch.open(LocalDate.now())),
                applications.countByStatusNot(ApplicationStatus.cancelled),
                posts.countByStatus(JobStatus.pending),
                jobs.findByStatusOrderByCreatedAtDesc(JobStatus.pending).stream().map(JobSummary::from).toList(),
                byCategory,
                toVerify);
    }

    // ---------------------------------------------------------------- kiểm duyệt tin (UC26)

    @Transactional(readOnly = true)
    public List<ReviewJob> jobs(JobStatus status) {
        return jobs.findByStatusOrderByCreatedAtDesc(status).stream()
                .map(j -> new ReviewJob(JobSummary.from(j), j.getDescription()))
                .toList();
    }

    @Transactional
    public JobSummary approveJob(Long adminId, Long jobId) {
        Job job = pendingJob(jobId);
        job.approve(adminId, Instant.now());
        notifications.notify(job.getCompany().getUserId(), "job_approved", "Tin tuyển dụng đã được duyệt",
                "\"" + job.getTitle() + "\" đang hiển thị công khai.", "/jobs/" + job.getId());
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

    // ---------------------------------------------------------------- xác minh nhà tuyển dụng (UC25)

    @Transactional
    public CompanyInfo verifyCompany(Long adminId, Long companyId) {
        Company c = company(companyId);
        c.verify(adminId, Instant.now());
        notifications.notify(c.getUserId(), "company_verified", "Doanh nghiệp đã được xác minh",
                "Hồ sơ doanh nghiệp của bạn đã được quản trị viên xác minh.", "/employer/profile");
        return CompanyInfo.from(c);
    }

    @Transactional
    public CompanyInfo rejectCompany(Long adminId, Long companyId, String reason) {
        Company c = company(companyId);
        c.rejectVerification(adminId, reason.trim());
        notifications.notify(c.getUserId(), "company_rejected", "Hồ sơ doanh nghiệp chưa được xác minh",
                "Lý do: " + reason.trim() + ". Hãy cập nhật hồ sơ để được xét lại.", "/employer/profile");
        return CompanyInfo.from(c);
    }

    // ---------------------------------------------------------------- người dùng (UC24)

    @Transactional(readOnly = true)
    public List<UserRow> users(UserRole role, String q) {
        // Lấy tên hiển thị theo vai trò bằng 3 truy vấn, thay vì truy vấn từng người
        Map<Long, String> names = new HashMap<>();
        students.findAll().forEach(s -> names.put(s.getUserId(), s.getFullName()));
        companies.findAll().forEach(c -> names.put(c.getUserId(), c.getCompanyName()));
        admins.findAll().forEach(a -> names.put(a.getUserId(), a.getFullName()));

        String keyword = q == null ? "" : q.trim().toLowerCase(Locale.ROOT);
        return users.findAll().stream()
                .filter(u -> role == null || u.getRole() == role)
                .map(u -> new UserRow(u.getId(), names.getOrDefault(u.getId(), u.getEmail()), u.getEmail(),
                        u.getRole().name(), u.getStatus().name(), u.getCreatedAt(), u.getLockReason(),
                        u.isChatLocked(), u.getChatLockReason()))
                .filter(r -> keyword.isEmpty() || r.name().toLowerCase(Locale.ROOT).contains(keyword)
                        || r.email().contains(keyword))
                .sorted(Comparator.comparing(UserRow::id))
                .toList();
    }

    /** Khóa tài khoản và thu hồi mọi phiên đăng nhập. Không khóa được tài khoản quản trị viên. */
    @Transactional
    public void lockUser(Long adminId, Long userId, String reason) {
        User u = user(userId);
        if (u.getRole() == UserRole.admin) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Không thể khóa tài khoản quản trị viên.");
        }
        Instant now = Instant.now();
        // Không đăng xuất người dùng: LockedAccountFilter chặn ngay mọi chức năng,
        // người dùng chỉ còn nhắn tin với quản trị viên để giải trình
        u.lock(adminId, reason == null || reason.isBlank() ? null : reason.trim(), now);
    }

    @Transactional
    public void unlockUser(Long userId) {
        User u = user(userId);
        if (u.getStatus() != UserStatus.locked) {
            return;
        }
        u.unlock();
        notifications.notify(userId, "account_unlocked", "Tài khoản đã được mở khóa",
                "Bạn có thể sử dụng lại mọi chức năng.", null);
    }

    /** Khóa tin nhắn: người dùng spam / quấy rối quản trị viên thì không nhắn cho quản trị viên được nữa. */
    @Transactional
    public void lockChat(Long adminId, Long userId, String reason) {
        User u = user(userId);
        if (u.getRole() == UserRole.admin) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Không thể khóa tin nhắn của quản trị viên.");
        }
        String r = reason == null || reason.isBlank() ? null : reason.trim();
        u.lockChat(adminId, r, Instant.now());
        notifications.notify(userId, "chat_locked", "Bạn đã bị khóa nhắn tin với quản trị viên",
                (r != null ? "Lý do: " + r + ". " : "") + "Các chức năng khác vẫn dùng bình thường.",
                "/" + u.getRole().name() + "/support");
    }

    @Transactional
    public void unlockChat(Long userId) {
        User u = user(userId);
        if (!u.isChatLocked()) {
            return;
        }
        u.unlockChat();
        notifications.notify(userId, "chat_unlocked", "Bạn đã được mở khóa nhắn tin với quản trị viên",
                "Bạn có thể liên hệ quản trị viên lại bình thường.", "/" + u.getRole().name() + "/support");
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

    private Company company(Long id) {
        return companies.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy nhà tuyển dụng."));
    }

    private User user(Long id) {
        return users.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy người dùng."));
    }
}
