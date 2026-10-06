package vn.viecsv.identity.config;

import com.nimbusds.jose.jwk.source.ImmutableSecret;
import javax.crypto.SecretKey;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.security.oauth2.server.resource.web.authentication.BearerTokenAuthenticationFilter;
import org.springframework.security.web.SecurityFilterChain;
import vn.viecsv.common.security.JwtSupport;
import vn.viecsv.common.security.LockedAccountFilter;
import vn.viecsv.common.security.LockedAccounts;

/**
 * Bảo mật của identity-service. API Gateway đã kiểm tra token và vai trò một lần;
 * dịch vụ kiểm tra lại để vẫn an toàn khi bị gọi thẳng, không qua Gateway.
 */
@Configuration
public class SecurityConfig {

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http, LockedAccounts lockedAccounts) throws Exception {
        http
                // API dùng token (JWT) gửi trong header, không dùng cookie phiên nên tắt CSRF
                .csrf(AbstractHttpConfigurer::disable)
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .formLogin(AbstractHttpConfigurer::disable)
                .httpBasic(AbstractHttpConfigurer::disable)
                .authorizeHttpRequests(auth -> auth
                        // Đăng ký, xác thực email, quên mật khẩu, đăng nhập, làm mới phiên, đăng xuất: ai cũng gọi được
                        .requestMatchers(HttpMethod.POST,
                                "/api/auth/register", "/api/auth/verify-email", "/api/auth/resend-otp",
                                "/api/auth/forgot-password", "/api/auth/forgot-password/verify", "/api/auth/reset-password",
                                "/api/auth/login", "/api/auth/refresh", "/api/auth/logout").permitAll()
                        // Ảnh đại diện: chỉ sinh viên, nhà tuyển dụng đổi ảnh của mình; xem ảnh thì ai cũng xem được
                        .requestMatchers("/api/avatars/me").hasAnyRole("student", "employer")
                        .requestMatchers(HttpMethod.GET, "/api/avatars/*").permitAll()
                        // Phân quyền theo vai trò (lấy từ claim "role" trong access token)
                        .requestMatchers("/api/student/**").hasRole("student")
                        .requestMatchers("/api/employer/**").hasRole("employer")
                        .requestMatchers("/api/admin/**").hasRole("admin")
                        // Kiểm tra sức khỏe: Eureka và công cụ giám sát gọi, không cần token
                        .requestMatchers("/actuator/health/**").permitAll()
                        // Các API còn lại cần access token hợp lệ
                        .anyRequest().authenticated())
                // Đọc access token từ header "Authorization: Bearer <token>"
                .oauth2ResourceServer(o -> o.jwt(j -> j.jwtAuthenticationConverter(JwtSupport.authenticationConverter())))
                // Sau khi đọc token: tài khoản bị khóa chỉ được dùng /api/auth và /api/support
                .addFilterAfter(new LockedAccountFilter(lockedAccounts), BearerTokenAuthenticationFilter.class);
        return http.build();
    }

    /** identity-service là nơi duy nhất ký JWT (access token và vé đổi mật khẩu). */
    @Bean
    public JwtEncoder jwtEncoder(SecretKey jwtSecretKey) {
        return new NimbusJwtEncoder(new ImmutableSecret<>(jwtSecretKey));
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}
