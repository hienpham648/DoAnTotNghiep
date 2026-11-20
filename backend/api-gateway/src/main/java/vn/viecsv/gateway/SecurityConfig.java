package vn.viecsv.gateway;

import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.List;
import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.reactive.CorsConfigurationSource;
import org.springframework.web.cors.reactive.UrlBasedCorsConfigurationSource;
import org.springframework.security.config.annotation.web.reactive.EnableWebFluxSecurity;
import org.springframework.security.config.web.server.ServerHttpSecurity;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtClaimValidator;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusReactiveJwtDecoder;
import org.springframework.security.oauth2.jwt.ReactiveJwtDecoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtGrantedAuthoritiesConverter;
import org.springframework.security.oauth2.server.resource.authentication.ReactiveJwtAuthenticationConverterAdapter;
import org.springframework.security.web.server.SecurityWebFilterChain;
import vn.viecsv.common.JwtConstants;

/**
 * Kiểm tra JWT và phân quyền theo vai trò (RBAC) ngay tại cổng vào.
 * Yêu cầu không có token hợp lệ hoặc sai vai trò bị chặn ở đây, không tới được dịch vụ phía sau.
 * Từng dịch vụ vẫn tự kiểm tra lại token và quyền trên dữ liệu của mình
 * (ví dụ: chỉ nhà tuyển dụng của tin đó xem được CV ứng viên).
 */
@Configuration
@EnableWebFluxSecurity
public class SecurityConfig {

    /**
     * CORS: cho phép web ở địa chỉ khác (Vercel) gọi API. Chỉ nhận đúng các địa chỉ khai trong WEB_URL
     * (nhiều địa chỉ thì cách nhau bằng dấu phẩy). Chạy trên máy web và API cùng địa chỉ qua Vite nên không cần.
     */
    @Bean
    public CorsConfigurationSource corsConfigurationSource(@Value("${WEB_URL:http://localhost:5173}") String webUrl) {
        CorsConfiguration cors = new CorsConfiguration();
        List<String> origins = Arrays.stream(webUrl.split(",")).map(String::trim)
                .map(s -> s.replaceAll("/+$", "")).filter(s -> !s.isEmpty()).toList();
        cors.setAllowedOrigins(origins);
        cors.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        cors.setAllowedHeaders(List.of("*"));
        // Web đọc tổng số dòng của danh sách phân trang từ header này
        cors.setExposedHeaders(List.of("X-Total-Count", "Content-Disposition"));
        cors.setMaxAge(3600L);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**", cors);
        return source;
    }

    @Bean
    public SecurityWebFilterChain securityWebFilterChain(ServerHttpSecurity http,
                                                         CorsConfigurationSource corsConfigurationSource) {
        http
                .cors(c -> c.configurationSource(corsConfigurationSource))
                // API dùng token (JWT) gửi trong header, không dùng cookie phiên nên tắt CSRF
                .csrf(ServerHttpSecurity.CsrfSpec::disable)
                .formLogin(ServerHttpSecurity.FormLoginSpec::disable)
                .httpBasic(ServerHttpSecurity.HttpBasicSpec::disable)
                .authorizeExchange(auth -> auth
                        // Đăng ký, xác thực email, quên mật khẩu, đăng nhập, làm mới phiên, đăng xuất: ai cũng gọi được
                        .pathMatchers(HttpMethod.POST,
                                "/api/auth/register", "/api/auth/verify-email", "/api/auth/resend-otp",
                                "/api/auth/forgot-password", "/api/auth/forgot-password/verify", "/api/auth/reset-password",
                                "/api/auth/login", "/api/auth/refresh", "/api/auth/logout").permitAll()
                        // Xem, tìm việc làm, trang công ty, danh mục: ai cũng xem được
                        .pathMatchers(HttpMethod.GET, "/api/jobs", "/api/jobs/*", "/api/companies/*", "/api/companies/*/reviews",
                                "/api/jobs/*/images/*", "/api/reviews/*/evidence-images/*", "/api/categories", "/api/cities").permitAll()
                        // Ảnh đại diện: chỉ sinh viên, nhà tuyển dụng đổi ảnh của mình; xem ảnh thì ai cũng xem được
                        .pathMatchers("/api/avatars/me").hasAnyRole("student", "employer")
                        .pathMatchers(HttpMethod.GET, "/api/avatars/*").permitAll()
                        // Cổng thanh toán báo tiền về: không có token, recruitment-service kiểm tra chữ ký
                        .pathMatchers(HttpMethod.POST, "/api/payments/payos/webhook").permitAll()
                        // Phân quyền theo vai trò (lấy từ claim "role" trong access token)
                        .pathMatchers("/api/student/**").hasRole("student")
                        .pathMatchers("/api/employer/**").hasRole("employer")
                        .pathMatchers("/api/admin/**").hasRole("admin")
                        .pathMatchers("/api/chat/**").hasAnyRole("student", "employer")
                        .pathMatchers("/api/support/**").hasAnyRole("student", "employer")
                        .pathMatchers("/api/assistant/**").hasAnyRole("student", "employer")
                        // Bắt tay WebSocket: không có token trong HTTP. Dịch vụ đích bắt buộc token hợp lệ ở khung CONNECT,
                        // chưa gửi CONNECT thì bị đóng sau vài giây
                        .pathMatchers("/ws/chat", "/ws/notifications").permitAll()
                        // Kiểm tra sức khỏe và trang báo "hệ thống đang bận" của chính Gateway
                        .pathMatchers("/actuator/health/**", "/fallback").permitAll()
                        // Các API còn lại cần access token hợp lệ
                        .pathMatchers("/api/**").authenticated()
                        // Đường dẫn nội bộ (/internal/**) và mọi thứ khác: không cho đi qua cổng
                        .anyExchange().denyAll())
                .oauth2ResourceServer(o -> o.jwt(j -> j.jwtAuthenticationConverter(
                        new ReactiveJwtAuthenticationConverterAdapter(jwtAuthenticationConverter()))));
        return http.build();
    }

    /** Bộ đọc access token: đúng chữ ký HMAC-SHA256, còn hạn, đúng issuer, đúng loại "access". */
    @Bean
    public ReactiveJwtDecoder jwtDecoder(@Value("${app.jwt.secret:}") String secret) {
        if (secret == null || secret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalStateException(
                    "Thiếu hoặc quá ngắn app.jwt.secret (cần tối thiểu 32 ký tự). Điền vào backend/local.properties.");
        }
        SecretKey key = new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256");
        NimbusReactiveJwtDecoder decoder = NimbusReactiveJwtDecoder.withSecretKey(key)
                .macAlgorithm(MacAlgorithm.HS256).build();
        decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<Jwt>(
                JwtValidators.createDefaultWithIssuer(JwtConstants.ISSUER),
                new JwtClaimValidator<String>(JwtConstants.TOKEN_USE, JwtConstants.USE_ACCESS::equals)));
        return decoder;
    }

    /** Lấy vai trò từ claim "role" trong JWT thành quyền ROLE_student / ROLE_employer / ROLE_admin. */
    private static JwtAuthenticationConverter jwtAuthenticationConverter() {
        JwtGrantedAuthoritiesConverter authorities = new JwtGrantedAuthoritiesConverter();
        authorities.setAuthoritiesClaimName(JwtConstants.ROLE);
        authorities.setAuthorityPrefix("ROLE_");
        JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
        converter.setJwtGrantedAuthoritiesConverter(authorities);
        return converter;
    }
}
