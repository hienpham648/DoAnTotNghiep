package vn.viecsv.identity.auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

/**
 * Dữ liệu vào / ra của đăng nhập, làm mới phiên, đăng xuất.
 */
public final class SessionDtos {

    private SessionDtos() {
    }

    public record LoginRequest(
            @NotBlank(message = "Vui lòng nhập email.")
            @Email(message = "Email không hợp lệ.")
            String email,

            @NotBlank(message = "Vui lòng nhập mật khẩu.")
            String password) {
    }

    public record RefreshRequest(
            @NotBlank(message = "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.")
            String refreshToken) {
    }

    /** Thông tin người dùng hiển thị trên giao diện sau khi đăng nhập. */
    /** locked: tài khoản đang bị khóa (chỉ được liên hệ quản trị viên), kèm lý do khóa. */
    public record UserInfo(Long id, String email, String role, String name, boolean locked, String lockReason,
                           boolean chatLocked, String chatLockReason) {
    }

    /**
     * @param expiresIn số giây access token còn hiệu lực
     */
    public record TokenResponse(String accessToken, String refreshToken, long expiresIn, UserInfo user) {
    }
}
