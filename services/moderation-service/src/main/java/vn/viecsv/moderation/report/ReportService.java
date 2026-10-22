package vn.viecsv.moderation.report;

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
import vn.viecsv.moderation.Notifications;
import vn.viecsv.moderation.recruitment.RecruitmentClient;
import vn.viecsv.moderation.recruitment.RecruitmentClient.JobRef;
import vn.viecsv.moderation.report.JobReport.ReportStatus;
import vn.viecsv.moderation.user.Student;
import vn.viecsv.moderation.user.StudentRepository;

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
                             Instant handledAt, JobRef job, String reporterName, String reporterEmail,
                             long reportsOnJob) {
    }

    private final JobReportRepository reports;
    private final StudentRepository students;
    private final RecruitmentClient recruitment;
    private final Notifications notifications;

    public ReportService(JobReportRepository reports, StudentRepository students, RecruitmentClient recruitment,
                         Notifications notifications) {
        this.reports = reports;
        this.students = students;
        this.recruitment = recruitment;
        this.notifications = notifications;
    }

    // ---------------------------------------------------------------- sinh viên

    @Transactional
    public ReportState report(Long studentId, Long jobId, String reason) {
        JobRef job = recruitment.job(jobId);
        if (!"approved".equals(job.status())) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy tin tuyển dụng.");
        }
        Student reporter = students.findById(studentId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy hồ sơ sinh viên."));
        if (reports.existsByJobIdAndReporter_UserId(jobId, studentId)) {
            throw new ApiException(HttpStatus.CONFLICT, "Bạn đã báo xấu tin này rồi. Quản trị viên sẽ xem xét.");
        }
        String text = reason.trim();
        reports.save(new JobReport(jobId, reporter, text, Instant.now()));
        notifications.notifyAdmins("job_reported", "Tin tuyển dụng bị báo xấu",
                "\"" + job.title() + "\" - " + job.companyName() + ". Lý do: " + text,
                "/admin/reports");
        return new ReportState(true);
    }

    @Transactional(readOnly = true)
    public ReportState state(Long studentId, Long jobId) {
        return new ReportState(reports.existsByJobIdAndReporter_UserId(jobId, studentId));
    }

    // ---------------------------------------------------------------- quản trị viên

    /** Thông tin tin tuyển dụng (tên, công ty, trạng thái hiện tại) hỏi recruitment-service một lần cho cả danh sách. */
    @Transactional(readOnly = true)
    public List<ReportView> list(ReportStatus status) {
        Map<Long, Long> countByJob = reports.countByJob().stream()
                .collect(Collectors.toMap(r -> (Long) r[0], r -> (Long) r[1]));
        List<JobReport> found = reports.findByStatusOrderByCreatedAtDesc(status);
        Map<Long, JobRef> jobs = recruitment.jobs(found.stream().map(JobReport::getJobId).toList()).stream()
                .collect(Collectors.toMap(JobRef::id, j -> j));
        return found.stream()
                // Tin đã bị xóa hẳn khỏi hệ thống thì không còn gì để xem xét
                .filter(r -> jobs.containsKey(r.getJobId()))
                .map(r -> new ReportView(r.getId(), r.getStatus().name(), r.getReason(), r.getAdminNote(),
                        r.getCreatedAt(), r.getHandledAt(), jobs.get(r.getJobId()),
                        r.getReporter().getFullName(), r.getReporter().getEmail(),
                        countByJob.getOrDefault(r.getJobId(), 1L)))
                .toList();
    }

    /**
     * Gỡ tin bị báo xấu: nhờ recruitment-service gỡ tin (tin thành "bị từ chối" nên không còn hiển thị,
     * nhà tuyển dụng được báo lý do), rồi đóng mọi báo xấu đang chờ của tin đó.
     */
    @Transactional
    public void removeJob(Long adminId, Long reportId, String note) {
        JobReport report = pending(reportId);
        String why = blankToNull(note) != null ? note.trim() : "Tin bị sinh viên báo xấu và quản trị viên xác nhận vi phạm.";
        JobRef job = recruitment.remove(report.getJobId(), adminId, why, false);
        closeReports(job, adminId, blankToNull(note));
    }

    /**
     * Quản trị viên tự gỡ một tin đang hiển thị (không cần có ai báo xấu), bắt buộc nêu lý do cho nhà tuyển dụng.
     * Tin thành "bị từ chối": không còn hiển thị, nhà tuyển dụng sửa rồi gửi duyệt lại được. Các báo xấu đang chờ
     * của tin đó (nếu có) được đóng luôn và sinh viên đã báo được báo kết quả.
     */
    @Transactional
    public JobRef removeJobDirectly(Long adminId, Long jobId, String reason) {
        String why = reason.trim();
        JobRef job = recruitment.remove(jobId, adminId, why, true);
        closeReports(job, adminId, why);
        return job;
    }

    /** Bỏ qua một báo xấu: đã xem xét và chưa thấy vi phạm, tin giữ nguyên. */
    @Transactional
    public void dismiss(Long adminId, Long reportId, String note) {
        JobReport report = pending(reportId);
        JobRef job = recruitment.job(report.getJobId());
        String n = blankToNull(note);
        report.handle(ReportStatus.dismissed, adminId, n, Instant.now());
        notifications.notify(report.getReporter().getUserId(), "report_dismissed", "Báo xấu của bạn đã được xem xét",
                "Quản trị viên đã kiểm tra tin \"" + job.title() + "\" và chưa thấy vi phạm."
                        + (n != null ? " Ghi chú: " + n : ""),
                "/jobs/" + job.id());
    }

    /** Đóng mọi báo xấu đang chờ của một tin vừa bị gỡ, báo kết quả cho từng sinh viên đã báo. */
    private void closeReports(JobRef job, Long adminId, String note) {
        Instant now = Instant.now();
        for (JobReport r : reports.findByJobIdAndStatus(job.id(), ReportStatus.pending)) {
            r.handle(ReportStatus.resolved, adminId, note, now);
            notifications.notify(r.getReporter().getUserId(), "report_resolved", "Báo xấu của bạn đã được xử lý",
                    "Tin \"" + job.title() + "\" đã bị gỡ. Cảm ơn bạn đã báo cho quản trị viên.", null);
        }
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
