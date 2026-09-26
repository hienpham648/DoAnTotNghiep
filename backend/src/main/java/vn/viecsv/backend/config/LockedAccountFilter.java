package vn.viecsv.backend.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.filter.OncePerRequestFilter;
import vn.viecsv.backend.user.UserRepository;
import vn.viecsv.backend.user.UserStatus;

/**
 * Tài khoản bị khóa vẫn đăng nhập được nhưng chỉ dùng được:
 * - /api/auth/** (xem thông tin tài khoản, làm mới phiên, đăng xuất)
 * - /api/support/** (nhắn tin với quản trị viên để giải trình)
 * Mọi API khác trả 403 kèm mã ACCOUNT_LOCKED để web chuyển sang trang "Tài khoản bị khóa".
 *
 * Kiểm tra trạng thái trong database ở mỗi yêu cầu (không dựa vào token), nên quản trị viên
 * khóa / mở khóa là có hiệu lực ngay. Quản trị viên không bị khóa nên bỏ qua.
 * Không đánh dấu @Component: chỉ chạy trong chuỗi filter của Spring Security (xem SecurityConfig).
 */
public class LockedAccountFilter extends OncePerRequestFilter {

    private static final String LOCKED_JSON = "{\"message\":\"Tài khoản của bạn đang bị khóa. "
            + "Bạn chỉ có thể nhắn tin với quản trị viên.\",\"code\":\"ACCOUNT_LOCKED\"}";

    private final UserRepository users;

    public LockedAccountFilter(UserRepository users) {
        this.users = users;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth instanceof JwtAuthenticationToken jwt
                && !"admin".equals(jwt.getToken().getClaimAsString("role"))
                && !allowedWhenLocked(request.getRequestURI())
                && isLocked(jwt.getName())) {
            response.setStatus(HttpStatus.FORBIDDEN.value());
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            response.setCharacterEncoding(StandardCharsets.UTF_8.name());
            response.getWriter().write(LOCKED_JSON);
            return;
        }
        chain.doFilter(request, response);
    }

    private static boolean allowedWhenLocked(String path) {
        return path.startsWith("/api/auth/") || path.startsWith("/api/support/") || path.equals("/api/support");
    }

    private boolean isLocked(String userId) {
        try {
            return users.findById(Long.valueOf(userId)).map(u -> u.getStatus() == UserStatus.locked).orElse(false);
        } catch (NumberFormatException e) {
            return false;
        }
    }
}
