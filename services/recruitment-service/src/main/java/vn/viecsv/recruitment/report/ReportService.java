package vn.viecsv.recruitment.report;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.viecsv.common.ApiException;
import vn.viecsv.recruitment.job.Job;
import vn.viecsv.recruitment.job.JobDtos.JobSummary;
import vn.viecsv.recruitment.job.JobEnums.JobStatus;
import vn.viecsv.recruitment.job.JobRepository;
import vn.viecsv.recruitment.notification.NotificationService;
import vn.viecsv.recruitment.report.JobReport.ReportStatus;
import vn.viecsv.recruitment.user.StudentProfile;
import vn.viecsv.recruitment.user.StudentProfileRepository;

/**
 * Báo xấu tin tuyển dụng.
 *
 * Luồng: sinh viên báo xấu một tin đang hiển thị (mỗi tin một lần) → mọi quản trị viên nhận thông báo
 * → quản trị viên xem xét rồi chọn một trong hai:
 * - Gỡ tin: tin không còn hiển thị, nhà tuyển dụng được báo lý do, mọi báo xấu đang chờ của tin đó được
 *   đóng lại và những sinh viên đã báo được báo kết quả.
 * - Bỏ qua: báo xấu được đóng, tin giữ nguyên, sinh viên đã báo được báo kết quả.
 */
@Service
public class ReportService {

    public record ReportRequest(
            @NotBlank(message = "Vui lòng nhập lý do báo xấu.")
            @Size(min = 10, max = 1000, message = "Lý do báo xấu từ 10 đến 1000 ký tự.")
            String reason) {
    }

    public record NoteRequest(@Size(max = 500, message = "Ghi chú tối đa 500 ký tự.") String note) {
    }

    public record RemoveRequest(
            @NotBlank(message = "Vui lòng nhập lý do gỡ tin.")
            @Size(min = 5, max = 500, message = "Lý do gỡ tin từ 5 đến 500 ký tự.")
            String reason) {
    }

    /** Sinh viên đang xem đã báo xấu tin này chưa. */
    public record ReportState(boolean reported) {
    }

    /**
     * @param reportsOnJob số lượt báo xấu của tin này (tính mọi sinh viên)
     */
    public record ReportView(Long id, String status, String reason, String adminNote, Instant createdAt,
                             Instant handledAt, JobSummary job, String reporterName, String reporterEmail,
                             long reportsOnJob) {
    }

    private final JobReportRepository reports;
    private final JobRepository jobs;
    private final StudentProfileRepository students;
    private final NotificationService notifications;

    public ReportService(JobReportRepository reports, JobRepository jobs, StudentProfileRepository students,
                         NotificationService notifications) {
        this.reports = reports;
        this.jobs = jobs;
        this.students = students;
        this.notifications = notifications;
    }

    // ---------------------------------------------------------------- sinh viên

    @Transactional
    public ReportState report(Long studentId, Long jobId, String reason) {
        Job job = jobs.findById(jobId)
                .filter(j -> j.getStatus() == JobStatus.approved)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy tin tuyển dụng."));
        StudentProfile reporter = students.findById(studentId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy hồ sơ sinh viên."));
        if (reports.existsByJob_IdAndReporter_UserId(jobId, studentId)) {
            throw new ApiException(HttpStatus.CONFLICT, "Bạn đã báo xấu tin này rồi. Quản trị viên sẽ xem xét.");
        }
        String text = reason.trim();
        reports.save(new JobReport(job, reporter, text, Instant.now()));
        notifications.notifyAdmins("job_reported", "Tin tuyển dụng bị báo xấu",
                "\"" + job.getTitle() + "\" - " + job.getCompany().getCompanyName() + ". Lý do: " + text,
                "/admin/reports");
        return new ReportState(true);
    }

    @Transactional(readOnly = true)
    public ReportState state(Long studentId, Long jobId) {
        return new ReportState(reports.existsByJob_IdAndReporter_UserId(jobId, studentId));
    }

    // ---------------------------------------------------------------- quản trị viên

    @Transactional(readOnly = true)
    public List<ReportView> list(ReportStatus status) {
        Map<Long, Long> countByJob = reports.countByJob().stream()
                .collect(Collectors.toMap(r -> (Long) r[0], r -> (Long) r[1]));
        return reports.findByStatusOrderByCreatedAtDesc(status).stream()
                .map(r -> new ReportView(r.getId(), r.getStatus().name(), r.getReason(), r.getAdminNote(),
                        r.getCreatedAt(), r.getHandledAt(), JobSummary.from(r.getJob()),
                        r.getReporter().getFullName(), r.getReporter().getEmail(),
                        countByJob.getOrDefault(r.getJob().getId(), 1L)))
                .toList();
    }

    /** Gỡ tin bị báo xấu: tin thành "bị từ chối" nên không còn hiển thị, và đóng mọi báo xấu đang chờ của tin đó. */
    @Transactional
    public void removeJob(Long adminId, Long reportId, String note) {
        JobReport report = pending(reportId);
        Job job = report.getJob();
        Instant now = Instant.now();
        String why = blankToNull(note) != null ? note.trim() : "Tin bị sinh viên báo xấu và quản trị viên xác nhận vi phạm.";
        if (job.getStatus() == JobStatus.approved || job.getStatus() == JobStatus.pending) {
            job.reject(adminId, why, now);
            notifications.notify(job.getCompany().getUserId(), "job_removed", "Tin tuyển dụng đã bị gỡ",
                    "\"" + job.getTitle() + "\". Lý do: " + why, "/employer/jobs");
        }
        for (JobReport r : reports.findByJob_IdAndStatus(job.getId(), ReportStatus.pending)) {
            r.handle(ReportStatus.resolved, adminId, blankToNull(note), now);
            notifications.notify(r.getReporter().getUserId(), "report_resolved", "Báo xấu của bạn đã được xử lý",
                    "Tin \"" + job.getTitle() + "\" đã bị gỡ. Cảm ơn bạn đã báo cho quản trị viên.", null);
        }
    }

    /**
     * Quản trị viên tự gỡ một tin đang hiển thị (không cần có ai báo xấu), bắt buộc nêu lý do cho nhà tuyển dụng.
     * Tin thành "bị từ chối": không còn hiển thị, nhà tuyển dụng sửa rồi gửi duyệt lại được. Các báo xấu đang chờ
     * của tin đó (nếu có) được đóng luôn và sinh viên đã báo được báo kết quả.
     */
    @Transactional
    public JobSummary removeJobDirectly(Long adminId, Long jobId, String reason) {
        Job job = jobs.findById(jobId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy tin tuyển dụng."));
        if (job.getStatus() != JobStatus.approved) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Chỉ gỡ được tin đang hiển thị.");
        }
        String why = reason.trim();
        Instant now = Instant.now();
        job.reject(adminId, why, now);
        notifications.notify(job.getCompany().getUserId(), "job_removed", "Tin tuyển dụng đã bị gỡ",
                "\"" + job.getTitle() + "\". Lý do: " + why + " Bạn có thể sửa tin rồi gửi duyệt lại.", "/employer/jobs");
        for (JobReport r : reports.findByJob_IdAndStatus(jobId, ReportStatus.pending)) {
            r.handle(ReportStatus.resolved, adminId, why, now);
            notifications.notify(r.getReporter().getUserId(), "report_resolved", "Báo xấu của bạn đã được xử lý",
                    "Tin \"" + job.getTitle() + "\" đã bị gỡ. Cảm ơn bạn đã báo cho quản trị viên.", null);
        }
        return JobSummary.from(job);
    }

    /** Bỏ qua một báo xấu: đã xem xét và chưa thấy vi phạm, tin giữ nguyên. */
    @Transactional
    public void dismiss(Long adminId, Long reportId, String note) {
        JobReport report = pending(reportId);
        Job job = report.getJob();
        String n = blankToNull(note);
        report.handle(ReportStatus.dismissed, adminId, n, Instant.now());
        notifications.notify(report.getReporter().getUserId(), "report_dismissed", "Báo xấu của bạn đã được xem xét",
                "Quản trị viên đã kiểm tra tin \"" + job.getTitle() + "\" và chưa thấy vi phạm."
                        + (n != null ? " Ghi chú: " + n : ""),
                "/jobs/" + job.getId());
    }

    // ----------------------------------------------------------------

    private JobReport pending(Long reportId) {
        JobReport r = reports.findById(reportId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy báo xấu."));
        if (r.getStatus() != ReportStatus.pending) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Báo xấu này đã được xử lý.");
        }
        return r;
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
