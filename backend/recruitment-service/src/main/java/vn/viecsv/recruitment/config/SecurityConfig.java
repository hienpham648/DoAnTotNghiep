package vn.viecsv.recruitment.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.server.resource.web.authentication.BearerTokenAuthenticationFilter;
import org.springframework.security.web.SecurityFilterChain;
import vn.viecsv.common.security.JwtSupport;
import vn.viecsv.common.security.LockedAccountFilter;
import vn.viecsv.common.security.LockedAccounts;

/**
 * Bảo mật của recruitment-service. API Gateway đã kiểm tra token và vai trò một lần;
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
                        // Xem, tìm việc làm, trang công ty, danh mục: ai cũng xem được
                        .requestMatchers(HttpMethod.GET, "/api/jobs", "/api/jobs/*", "/api/companies/*",
                                "/api/jobs/*/images/*", "/api/categories", "/api/cities").permitAll()
                        // Phân quyền theo vai trò (lấy từ claim "role" trong access token)
                        .requestMatchers("/api/student/**").hasRole("student")
                        .requestMatchers("/api/employer/**").hasRole("employer")
                        .requestMatchers("/api/admin/**").hasRole("admin")
                        // API nội bộ giữa các dịch vụ: Gateway không cho bên ngoài gọi vào đường dẫn này
                        .requestMatchers("/internal/**").permitAll()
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
}
