package vn.viecsv.identity.account;

import java.util.List;
import java.util.Map;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/** Xóa tài khoản: sinh viên, nhà tuyển dụng tự xóa (xác nhận bằng mã OTP); quản trị viên xem lý do. */
@RestController
public class AccountDeletionController {

    public record ReasonRequest(String reason) {
    }

    public record CodeRequest(String code, String reason) {
    }

    private final AccountDeletionService service;

    public AccountDeletionController(AccountDeletionService service) {
        this.service = service;
    }

    private static Long me(Jwt jwt) {
        return Long.valueOf(jwt.getSubject());
    }

    @GetMapping("/api/account/deletion")
    public AccountDeletionService.Status status(@AuthenticationPrincipal Jwt jwt) {
        return service.status(me(jwt));
    }

    /** Bước 1: kiểm tra và gửi mã xác nhận về email. */
    @PostMapping("/api/account/deletion/otp")
    public Map<String, Long> sendOtp(@AuthenticationPrincipal Jwt jwt, @RequestBody ReasonRequest req) {
        return Map.of("waitSeconds", service.sendOtp(me(jwt), req.reason()));
    }

    /** Bước 2: nhập đúng mã thì xóa tài khoản. */
    @PostMapping("/api/account/deletion/confirm")
    public void confirm(@AuthenticationPrincipal Jwt jwt, @RequestBody CodeRequest req) {
        service.confirm(me(jwt), req.code(), req.reason());
    }

    /** Quản trị viên xem các tài khoản đã tự xóa và lý do. */
    @GetMapping("/api/admin/deletion-requests")
    public List<AccountDeletionService.AdminRow> list() {
        return service.list();
    }
}
