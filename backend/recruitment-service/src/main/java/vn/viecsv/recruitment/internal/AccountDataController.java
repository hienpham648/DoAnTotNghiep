package vn.viecsv.recruitment.internal;

import java.time.Instant;
import java.time.LocalDate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vn.viecsv.recruitment.job.Application;
import vn.viecsv.recruitment.job.ApplicationRepository;
import vn.viecsv.recruitment.job.CvSnapshots;
import vn.viecsv.recruitment.job.JobEnums.ApplicationStatus;
import vn.viecsv.recruitment.job.JobEnums.JobStatus;
import vn.viecsv.recruitment.job.JobRepository;

/** API nội bộ cho identity-service khi xóa tài khoản. */
@RestController
@RequestMapping("/internal/accounts")
public class AccountDataController {

    private final JobRepository jobs;
    private final ApplicationRepository applications;
    private final CvSnapshots snapshots;

    public AccountDataController(JobRepository jobs, ApplicationRepository applications, CvSnapshots snapshots) {
        this.jobs = jobs;
        this.applications = applications;
        this.snapshots = snapshots;
    }

    /** Số tin của nhà tuyển dụng còn đang hiển thị, chờ duyệt hoặc chờ thanh toán (phải đóng trước khi xóa tài khoản). */
    @GetMapping("/{userId}/open-jobs")
    @Transactional(readOnly = true)
    public int openJobs(@PathVariable Long userId) {
        LocalDate today = LocalDate.now();
        return (int) jobs.findByCompany_UserIdOrderByCreatedAtDesc(userId).stream()
                .filter(j -> j.getStatus() == JobStatus.pending || j.getStatus() == JobStatus.awaiting_payment
                        || (j.getStatus() == JobStatus.approved && !j.getDeadline().isBefore(today)))
                .count();
    }

    /** Tài khoản sinh viên đã xóa: rút mọi đơn ứng tuyển đang chờ và bỏ bản chụp CV của các đơn. */
    @PostMapping("/{userId}/deleted")
    @Transactional
    public void deleted(@PathVariable Long userId, @RequestParam String role) {
        if (!"student".equals(role)) {
            return;
        }
        Instant now = Instant.now();
        for (Application a : applications.findByStudent_UserIdOrderByCreatedAtDesc(userId)) {
            String key = a.getCvFileKey();
            if (a.getStatus() == ApplicationStatus.pending) {
                a.cancel("Tài khoản đã xóa", now);
            }
            if (key != null) {
                snapshots.discard(key);
            }
        }
    }
}
