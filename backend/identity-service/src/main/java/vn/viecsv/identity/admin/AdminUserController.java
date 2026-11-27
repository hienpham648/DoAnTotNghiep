package vn.viecsv.identity.admin;

import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vn.viecsv.common.web.Paging;
import vn.viecsv.common.MessageResponse;
import vn.viecsv.identity.admin.AdminDtos.CompanyInfo;
import vn.viecsv.identity.admin.AdminDtos.LockRequest;
import vn.viecsv.identity.admin.AdminDtos.ReasonRequest;
import vn.viecsv.identity.admin.AdminDtos.UserRow;
import vn.viecsv.identity.user.UserRole;

/**
 * API của quản trị viên trên tài khoản và doanh nghiệp (chỉ vai trò admin gọi được, xem SecurityConfig).
 */
@RestController
@RequestMapping("/api/admin")
public class AdminUserController {

    private final AdminUserService service;

    public AdminUserController(AdminUserService service) {
        this.service = service;
    }

    private static Long me(Jwt jwt) {
        return Long.valueOf(jwt.getSubject());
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

    /**
     * Danh sách người dùng, lọc theo vai trò, trạng thái (active, locked, unverified, deleted) và từ khóa. Gửi page (từ 1) thì trả một trang kèm tổng số người
     * trong header X-Total-Count. Tên hiển thị nằm ở ba bảng hồ sơ khác nhau nên việc lọc theo tên làm bằng mã Java,
     * rồi mới cắt trang.
     */
    @GetMapping("/users")
    public ResponseEntity<List<UserRow>> users(@RequestParam(required = false) UserRole role,
                                               @RequestParam(required = false) String q,
                                               @RequestParam(required = false) String status,
                                               @RequestParam(required = false) Integer page,
                                               @RequestParam(defaultValue = "10") int size) {
        return Paging.slice(service.users(role, q, status), page, size);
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
