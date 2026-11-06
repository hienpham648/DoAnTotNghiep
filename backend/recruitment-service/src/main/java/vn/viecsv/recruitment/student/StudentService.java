package vn.viecsv.recruitment.student;

import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.Set;
import org.springframework.jdbc.core.JdbcTemplate;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.viecsv.common.ApiException;
import vn.viecsv.recruitment.job.Application;
import vn.viecsv.recruitment.job.ApplicationRepository;
import vn.viecsv.recruitment.job.CvSnapshots;
import vn.viecsv.recruitment.job.Job;
import vn.viecsv.recruitment.job.JobDtos.JobSummary;
import vn.viecsv.recruitment.job.JobEnums.ApplicationStatus;
import vn.viecsv.recruitment.job.JobRepository;
import vn.viecsv.recruitment.job.SavedJob;
import vn.viecsv.recruitment.job.SavedJobRepository;
import vn.viecsv.recruitment.notification.NotificationService;
import vn.viecsv.recruitment.student.StudentDtos.ApplyRequest;
import vn.viecsv.recruitment.student.StudentDtos.MyApplication;
import vn.viecsv.recruitment.student.StudentDtos.JobInvite;
import vn.viecsv.recruitment.student.StudentDtos.Viewer;
import vn.viecsv.recruitment.user.StudentProfile;
import vn.viecsv.recruitment.user.StudentProfileRepository;

/**
 * Chức năng tuyển dụng của sinh viên: ứng tuyển (UC13), theo dõi (UC14), hủy (UC15), lưu việc (UC16).
 * Hồ sơ và CV của sinh viên do identity-service quản lý; ở đây chỉ đọc bản sao hồ sơ.
 * studentId luôn lấy từ access token, không lấy từ dữ liệu người dùng gửi lên.
 */
@Service
public class StudentService {

    private final StudentProfileRepository profiles;
    private final JobRepository jobs;
    private final ApplicationRepository applications;
    private final SavedJobRepository savedJobs;
    private final NotificationService notifications;
    private final CvSnapshots snapshots;
    private final JdbcTemplate jdbc;

    public StudentService(StudentProfileRepository profiles, JobRepository jobs, ApplicationRepository applications,
                          SavedJobRepository savedJobs, NotificationService notifications, CvSnapshots snapshots,
                          JdbcTemplate jdbc) {
        this.jdbc = jdbc;
        this.profiles = profiles;
        this.jobs = jobs;
        this.applications = applications;
        this.savedJobs = savedJobs;
        this.notifications = notifications;
        this.snapshots = snapshots;
    }

    // ---------------------------------------------------------------- ứng tuyển

    @Transactional
    public MyApplication apply(Long studentId, ApplyRequest req) {
        StudentProfile student = profile0(studentId);
        List<String> missing = student.missingForApplying();
        if (!missing.isEmpty()) {
            throw new ApiException(HttpStatus.FORBIDDEN,
                    "Hãy cập nhật hồ sơ trước khi ứng tuyển. Còn thiếu: " + String.join(", ", missing) + ".",
                    "PROFILE_INCOMPLETE");
        }
        Job job = jobs.findById(req.jobId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy tin tuyển dụng."));
        if (!job.isOpen(LocalDate.now())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Tin này đã hết hạn hoặc ngừng tuyển.");
        }
        if (applications.countByJob_IdAndStatus(job.getId(), ApplicationStatus.accepted) >= job.getSlots()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Tin này đã tuyển đủ người.");
        }
        if (applications.existsByJob_IdAndStudent_UserIdAndStatusNot(job.getId(), studentId, ApplicationStatus.cancelled)) {
            throw new ApiException(HttpStatus.CONFLICT, "Bạn đã ứng tuyển tin này rồi.");
        }
        if (job.isCvRequired() && student.getCvKey() == null) {
            throw new ApiException(HttpStatus.FORBIDDEN,
                    "Tin này yêu cầu CV. Hãy tải file CV lên trong trang Hồ sơ rồi ứng tuyển lại.", "CV_REQUIRED");
        }
        String message = blankToNull(req.message());
        // Đơn giữ bản chụp CV lúc nộp: sinh viên đổi CV sau đó không ảnh hưởng đơn này
        String cvKey = snapshots.take(student.getCvKey(), "applications");
        Application saved = applications.save(
                new Application(job, student, message, cvKey, student.getCvFileName(), Instant.now()));
        notifications.notify(job.getCompany().getUserId(), "new_application", "Có ứng viên mới",
                student.getFullName() + " ứng tuyển \"" + job.getTitle() + "\".",
                "/employer/jobs/" + job.getId() + "/applicants");
        return MyApplication.from(saved, withdrawnBefore(saved));
    }

    @Transactional(readOnly = true)
    public List<MyApplication> myApplications(Long studentId) {
        List<Application> mine = applications.findByStudent_UserIdOrderByCreatedAtDesc(studentId);
        Set<Long> withdrawnJobs = new HashSet<>();
        mine.stream().filter(a -> a.getStatus() == ApplicationStatus.cancelled)
                .forEach(a -> withdrawnJobs.add(a.getJob().getId()));
        return mine.stream()
                .map(a -> MyApplication.from(a, withdrawnJobs.contains(a.getJob().getId())))
                .toList();
    }

    /**
     * Sinh viên rút hồ sơ khi đơn chưa có kết quả (kể cả đã được xem xét, đã phỏng vấn).
     * Mỗi tin chỉ rút một lần: rút xong vẫn ứng tuyển lại được, nhưng đơn nộp lại thì không rút nữa,
     * để nhà tuyển dụng không bị báo đi báo lại.
     */
    @Transactional
    public MyApplication cancel(Long studentId, Long applicationId, String reason) {
        Application a = applications.findById(applicationId)
                .filter(x -> x.getStudent().getUserId().equals(studentId))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy đơn ứng tuyển."));
        if (a.getStatus() == ApplicationStatus.cancelled) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Bạn đã rút hồ sơ này rồi.");
        }
        if (a.getStatus() != ApplicationStatus.pending) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Hồ sơ đã có kết quả nên không rút được nữa.");
        }
        if (withdrawnBefore(a)) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "Bạn đã rút hồ sơ khỏi tin này một lần nên không rút hồ sơ nộp lại được.", "WITHDRAW_LIMIT");
        }
        String cvKey = a.getCvFileKey();
        a.cancel(reason.strip(), Instant.now());
        snapshots.discard(cvKey);
        Job job = a.getJob();
        notifications.notify(job.getCompany().getUserId(), "application_withdrawn", "Ứng viên đã rút hồ sơ",
                a.getStudent().getFullName() + " đã rút hồ sơ khỏi tin \"" + job.getTitle() + "\". Lý do: "
                        + a.getCancelReason(),
                "/employer/jobs/" + job.getId() + "/applicants");
        return MyApplication.from(a, true);
    }

    /** Sinh viên đã từng rút hồ sơ khỏi tin của đơn này (đơn đang xét là đơn nộp lại). */
    private boolean withdrawnBefore(Application a) {
        return applications.existsByJob_IdAndStudent_UserIdAndStatus(a.getJob().getId(),
                a.getStudent().getUserId(), ApplicationStatus.cancelled);
    }

    // ---------------------------------------------------------------- việc đã lưu

    /** Nhà tuyển dụng nào đã xem hồ sơ của mình và xem lúc nào (giống mục "Nhà tuyển dụng xem hồ sơ" của TopCV). */
    @Transactional(readOnly = true)
    public List<Viewer> viewers(Long studentId) {
        List<Viewer> result = new ArrayList<>(applications.findByStudent_UserIdAndViewedAtIsNotNullOrderByViewedAtDesc(studentId)
                .stream().map(Viewer::from).toList());
        result.addAll(jdbc.query("""
                select v.company_id, c.company_name, v.viewed_at from recruitment.candidate_views v
                join recruitment.companies c on c.user_id = v.company_id where v.student_id = ?""",
                (rs, i) -> new Viewer(rs.getLong(1), rs.getString(2), null, null, rs.getTimestamp(3).toInstant(), "search"),
                studentId));
        result.sort(Comparator.comparing(Viewer::viewedAt).reversed());
        return result;
    }

    /** Lời mời ứng tuyển nhận được từ mục Tìm ứng viên của nhà tuyển dụng, mới trước. */
    @Transactional(readOnly = true)
    public List<JobInvite> invites(Long studentId) {
        Set<Long> applied = new HashSet<>();
        applications.findByStudent_UserIdOrderByCreatedAtDesc(studentId).stream()
                .filter(a -> a.getStatus() != ApplicationStatus.cancelled)
                .forEach(a -> applied.add(a.getJob().getId()));
        record Row(Long jobId, Instant at) {
        }
        List<Row> rows = jdbc.query("""
                select job_id, created_at from recruitment.candidate_invites where student_id = ? order by created_at desc""",
                (rs, i) -> new Row(rs.getLong(1), rs.getTimestamp(2).toInstant()), studentId);
        LocalDate today = LocalDate.now();
        List<JobInvite> result = new ArrayList<>();
        for (Row r : rows) {
            jobs.findById(r.jobId()).ifPresent(j -> result.add(new JobInvite(j.getCompany().getUserId(),
                    j.getCompany().getCompanyName(), j.getId(), j.getTitle(), r.at(),
                    applied.contains(j.getId()), j.isOpen(today))));
        }
        return result;
    }

    @Transactional(readOnly = true)
    public List<JobSummary> savedJobs(Long studentId) {
        List<Long> ids = savedJobs.findByIdStudentIdOrderByCreatedAtDesc(studentId).stream()
                .map(s -> s.getId().jobId())
                .toList();
        return jobs.findAllById(ids).stream()
                .sorted(Comparator.comparingInt(j -> ids.indexOf(j.getId())))
                .map(JobSummary::from)
                .toList();
    }

    @Transactional
    public void save(Long studentId, Long jobId) {
        profile0(studentId);
        if (!jobs.existsById(jobId)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy tin tuyển dụng.");
        }
        SavedJob.Key key = new SavedJob.Key(studentId, jobId);
        if (!savedJobs.existsById(key)) {
            savedJobs.save(new SavedJob(studentId, jobId, Instant.now()));
        }
    }

    @Transactional
    public void unsave(Long studentId, Long jobId) {
        savedJobs.deleteById(new SavedJob.Key(studentId, jobId));
    }

    // ----------------------------------------------------------------

    private StudentProfile profile0(Long studentId) {
        return profiles.findById(studentId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy hồ sơ sinh viên."));
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
