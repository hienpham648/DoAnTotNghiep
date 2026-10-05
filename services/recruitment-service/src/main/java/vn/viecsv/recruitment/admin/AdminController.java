package vn.viecsv.recruitment.admin;

import jakarta.validation.Valid;
import java.util.List;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vn.viecsv.recruitment.admin.AdminDtos.Dashboard;
import vn.viecsv.recruitment.admin.AdminDtos.ReasonRequest;
import vn.viecsv.recruitment.admin.AdminDtos.ReviewJob;
import vn.viecsv.recruitment.job.JobDtos.JobSummary;
import vn.viecsv.recruitment.job.JobEnums.JobStatus;

/**
 * API tuyển dụng của quản trị viên (chỉ tài khoản vai trò admin gọi được, xem SecurityConfig).
 */
@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AdminService service;

    public AdminController(AdminService service) {
        this.service = service;
    }

    private static Long me(Jwt jwt) {
        return Long.valueOf(jwt.getSubject());
    }

    @GetMapping("/dashboard")
    public Dashboard dashboard() {
        return service.dashboard();
    }

    @GetMapping("/jobs")
    public List<ReviewJob> jobs(@RequestParam(defaultValue = "pending") JobStatus status) {
        return service.jobs(status);
    }

    @PostMapping("/jobs/{id}/approve")
    public JobSummary approve(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return service.approveJob(me(jwt), id);
    }

    @PostMapping("/jobs/{id}/reject")
    public JobSummary reject(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                             @Valid @RequestBody ReasonRequest req) {
        return service.rejectJob(me(jwt), id, req.reason());
    }
}
