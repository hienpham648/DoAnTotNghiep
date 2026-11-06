package vn.viecsv.common;

/**
 * Hằng số của JWT, dùng chung cho dịch vụ phát token (identity-service) và các nơi kiểm tra token
 * (API Gateway và từng dịch vụ).
 */
public final class JwtConstants {

    private JwtConstants() {
    }

    /** Người phát hành token, ghi vào claim "iss" và được kiểm tra khi đọc token. */
    public static final String ISSUER = "viecsv";
    /** Claim phân biệt loại token, để vé đổi mật khẩu không dùng thay access token được. */
    public static final String TOKEN_USE = "token_use";
    public static final String USE_ACCESS = "access";
    public static final String USE_PASSWORD_RESET = "password_reset";
    /** Claim chứa vai trò: student, employer, admin. */
    public static final String ROLE = "role";
}
