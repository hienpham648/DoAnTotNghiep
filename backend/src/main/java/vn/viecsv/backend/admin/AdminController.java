package vn.viecsv.backend.admin;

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
import vn.viecsv.backend.admin.AdminDtos.Dashboard;
import vn.viecsv.backend.admin.AdminDtos.LockRequest;
import vn.viecsv.backend.admin.AdminDtos.ReasonRequest;
import vn.viecsv.backend.admin.AdminDtos.ReviewJob;
import vn.viecsv.backend.admin.AdminDtos.UserRow;
import vn.viecsv.backend.common.MessageResponse;
import vn.viecsv.backend.job.JobDtos.CompanyInfo;
import vn.viecsv.backend.job.JobDtos.JobSummary;
import vn.viecsv.backend.job.JobEnums.JobStatus;
import vn.viecsv.backend.user.UserRole;

/**
 * API của quản trị viên (chỉ tài khoản vai trò admin gọi được, xem SecurityConfig).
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

    @PostMapping("/companies/{id}/verify")
    public CompanyInfo verifyCompany(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return service.verifyCompany(me(jwt), id);
    }

    @PostMapping("/companies/{id}/reject")
    public CompanyInfo rejectCompany(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                                     @Valid @RequestBody ReasonRequest req) {
        return service.rejectCompany(me(jwt), id, req.reason());
    }

    @GetMapping("/users")
    public List<UserRow> users(@RequestParam(required = false) UserRole role,
                               @RequestParam(required = false) String q) {
        return service.users(role, q);
    }

    @PostMapping("/users/{id}/lock")
    public MessageResponse lock(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                                @Valid @RequestBody(required = false) LockRequest req) {
        service.lockUser(me(jwt), id, req == null ? null : req.reason());
        return new MessageResponse("Đã khóa tài khoản.");
    }

    @PostMapping("/users/{id}/unlock")
    public MessageResponse unlock(@PathVariable Long id) {
        service.unlockUser(id);
        return new MessageResponse("Đã mở khóa tài khoản.");
    }

    /** Khóa tin nhắn với quản trị viên (chống spam / quấy rối), riêng với khóa tài khoản. */
    @PostMapping("/users/{id}/chat-lock")
    public MessageResponse lockChat(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                                    @Valid @RequestBody(required = false) LockRequest req) {
        service.lockChat(me(jwt), id, req == null ? null : req.reason());
        return new MessageResponse("Đã khóa tin nhắn.");
    }

    @PostMapping("/users/{id}/chat-unlock")
    public MessageResponse unlockChat(@PathVariable Long id) {
        service.unlockChat(id);
        return new MessageResponse("Đã mở khóa tin nhắn.");
    }
}
