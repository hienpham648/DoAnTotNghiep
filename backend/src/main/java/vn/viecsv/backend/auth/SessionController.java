package vn.viecsv.backend.auth;

import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.viecsv.backend.auth.AuthDtos.ChangePasswordRequest;
import vn.viecsv.backend.auth.SessionDtos.LoginRequest;
import vn.viecsv.backend.auth.SessionDtos.RefreshRequest;
import vn.viecsv.backend.auth.SessionDtos.TokenResponse;
import vn.viecsv.backend.auth.SessionDtos.UserInfo;
import vn.viecsv.backend.common.MessageResponse;

@RestController
@RequestMapping("/api/auth")
public class SessionController {

    private final SessionService sessionService;

    public SessionController(SessionService sessionService) {
        this.sessionService = sessionService;
    }

    /** UC06: đăng nhập bằng email + mật khẩu. */
    @PostMapping("/login")
    public TokenResponse login(@Valid @RequestBody LoginRequest req) {
        return sessionService.login(req);
    }

    /** Đổi refresh token lấy access token mới khi access token hết hạn. */
    @PostMapping("/refresh")
    public TokenResponse refresh(@Valid @RequestBody RefreshRequest req) {
        return sessionService.refresh(req);
    }

    /** UC07: đăng xuất, thu hồi phiên hiện tại. */
    @PostMapping("/logout")
    public MessageResponse logout(@Valid @RequestBody RefreshRequest req) {
        sessionService.logout(req);
        return new MessageResponse("Đã đăng xuất.");
    }

    /** UC09: đổi mật khẩu khi đang đăng nhập; trả cặp token mới cho thiết bị hiện tại. */
    @PostMapping("/change-password")
    public TokenResponse changePassword(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody ChangePasswordRequest req) {
        return sessionService.changePassword(Long.valueOf(jwt.getSubject()), req);
    }

    /** Thông tin người đang đăng nhập (cần access token). */
    @GetMapping("/me")
    public UserInfo me(@AuthenticationPrincipal Jwt jwt) {
        return sessionService.currentUser(Long.valueOf(jwt.getSubject()));
    }
}
