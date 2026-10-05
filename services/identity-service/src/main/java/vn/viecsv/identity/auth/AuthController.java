package vn.viecsv.identity.auth;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.viecsv.identity.auth.AuthDtos.ForgotPasswordRequest;
import vn.viecsv.identity.auth.AuthDtos.OtpSentResponse;
import vn.viecsv.identity.auth.AuthDtos.ResetPasswordRequest;
import vn.viecsv.identity.auth.AuthDtos.ResetTokenResponse;
import vn.viecsv.identity.auth.AuthDtos.VerifyResetCodeRequest;
import vn.viecsv.identity.auth.AuthDtos.RegisterRequest;
import vn.viecsv.identity.auth.AuthDtos.ResendOtpRequest;
import vn.viecsv.identity.auth.AuthDtos.VerifyEmailRequest;
import vn.viecsv.common.MessageResponse;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    /** UC05: đăng ký tài khoản sinh viên hoặc nhà tuyển dụng, gửi mã OTP về email. */
    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public OtpSentResponse register(@Valid @RequestBody RegisterRequest req) {
        return authService.register(req);
    }

    /** Nhập mã OTP để kích hoạt tài khoản. */
    @PostMapping("/verify-email")
    public MessageResponse verifyEmail(@Valid @RequestBody VerifyEmailRequest req) {
        authService.verifyEmail(req);
        return new MessageResponse("Xác thực email thành công.");
    }

    /** Gửi lại mã OTP (cách nhau tối thiểu 60 giây). */
    @PostMapping("/resend-otp")
    public OtpSentResponse resendOtp(@Valid @RequestBody ResendOtpRequest req) {
        return authService.resendVerification(req);
    }

    /** UC08 bước 1: gửi mã đặt lại mật khẩu về email. */
    @PostMapping("/forgot-password")
    public OtpSentResponse forgotPassword(@Valid @RequestBody ForgotPasswordRequest req) {
        return authService.forgotPassword(req);
    }

    /** UC08 bước 2: kiểm tra mã, đúng thì trả vé đổi mật khẩu. */
    @PostMapping("/forgot-password/verify")
    public ResetTokenResponse verifyResetCode(@Valid @RequestBody VerifyResetCodeRequest req) {
        return authService.verifyResetCode(req);
    }

    /** UC08 bước 3: đặt mật khẩu mới bằng vé. */
    @PostMapping("/reset-password")
    public MessageResponse resetPassword(@Valid @RequestBody ResetPasswordRequest req) {
        authService.resetPassword(req);
        return new MessageResponse("Đã đặt lại mật khẩu. Vui lòng đăng nhập bằng mật khẩu mới.");
    }
}
