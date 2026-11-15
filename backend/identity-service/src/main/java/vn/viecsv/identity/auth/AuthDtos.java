package vn.viecsv.identity.auth;

import vn.viecsv.identity.profile.ValidPhone;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * Dữ liệu vào / ra của các API xác thực.
 */
public final class AuthDtos {

    private AuthDtos() {
    }

    public record RegisterRequest(
            @NotBlank(message = "Vui lòng chọn loại tài khoản.")
            @Pattern(regexp = "student|employer", message = "Loại tài khoản không hợp lệ.")
            String role,

            @NotBlank(message = "Vui lòng nhập họ tên hoặc tên doanh nghiệp.")
            @Size(max = 100, message = "Tên tối đa 100 ký tự.")
            String name,

            @NotBlank(message = "Vui lòng nhập email.")
            @Email(message = "Email không hợp lệ.")
            @Size(max = 255, message = "Email quá dài.")
            String email,

            // Cùng quy tắc với số điện thoại trong hồ sơ sinh viên và hồ sơ doanh nghiệp
            @NotBlank(message = "Vui lòng nhập số điện thoại.")
            @Size(max = 20, message = "Số điện thoại tối đa 20 ký tự.")
            @ValidPhone
            String phone,

            @NotBlank(message = "Vui lòng nhập mật khẩu.")
            // BCrypt chỉ dùng tối đa 72 byte đầu của mật khẩu
            @Size(min = 8, max = 72, message = "Mật khẩu cần từ 8 đến 72 ký tự.")
            String password,

            // Phải tick ô đồng ý Điều khoản sử dụng và Chính sách bảo mật; thiếu trường này cũng tính là chưa đồng ý
            @NotNull(message = "Vui lòng đồng ý với Điều khoản sử dụng và Chính sách bảo mật.")
            @AssertTrue(message = "Vui lòng đồng ý với Điều khoản sử dụng và Chính sách bảo mật.")
            Boolean acceptTerms) {
    }

    public record VerifyEmailRequest(
            @NotBlank(message = "Vui lòng nhập email.")
            @Email(message = "Email không hợp lệ.")
            String email,

            @NotBlank(message = "Vui lòng nhập mã xác thực.")
            @Pattern(regexp = "\\d{6}", message = "Mã xác thực gồm 6 chữ số.")
            String code) {
    }

    public record ResendOtpRequest(
            @NotBlank(message = "Vui lòng nhập email.")
            @Email(message = "Email không hợp lệ.")
            String email) {
    }

    public record ForgotPasswordRequest(
            @NotBlank(message = "Vui lòng nhập email.")
            @Email(message = "Email không hợp lệ.")
            String email) {
    }

    public record VerifyResetCodeRequest(
            @NotBlank(message = "Vui lòng nhập email.")
            @Email(message = "Email không hợp lệ.")
            String email,

            @NotBlank(message = "Vui lòng nhập mã xác thực.")
            @Pattern(regexp = "\\d{6}", message = "Mã xác thực gồm 6 chữ số.")
            String code) {
    }

    /** Vé đổi mật khẩu cấp sau khi nhập đúng mã, dùng ở bước đặt mật khẩu mới. */
    public record ResetTokenResponse(String resetToken, long expiresIn) {
    }

    public record ResetPasswordRequest(
            @NotBlank(message = "Phiên đặt lại mật khẩu không hợp lệ. Vui lòng làm lại từ đầu.")
            String resetToken,

            @NotBlank(message = "Vui lòng nhập mật khẩu mới.")
            @Size(min = 8, max = 72, message = "Mật khẩu mới cần từ 8 đến 72 ký tự.")
            String newPassword) {
    }

    public record ChangePasswordRequest(
            @NotBlank(message = "Vui lòng nhập mật khẩu hiện tại.")
            String currentPassword,

            @NotBlank(message = "Vui lòng nhập mật khẩu mới.")
            @Size(min = 8, max = 72, message = "Mật khẩu mới cần từ 8 đến 72 ký tự.")
            String newPassword) {
    }

    /** Trả về sau khi gửi mã: email nhận mã và số giây phải chờ trước khi được gửi lại. */
    public record OtpSentResponse(String email, long resendAfterSeconds) {
    }
}
