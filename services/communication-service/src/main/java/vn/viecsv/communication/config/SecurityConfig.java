package vn.viecsv.communication.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.server.resource.web.authentication.BearerTokenAuthenticationFilter;
import org.springframework.security.web.SecurityFilterChain;
import vn.viecsv.common.security.JwtSupport;
import vn.viecsv.common.security.LockedAccountFilter;
import vn.viecsv.common.security.LockedAccounts;

/**
 * Bảo mật của communication-service. API Gateway đã kiểm tra token và vai trò một lần;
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
                        // Hộp thư hỗ trợ phía quản trị
                        .requestMatchers("/api/admin/**").hasRole("admin")
                        // Nhắn tin: chỉ sinh viên và nhà tuyển dụng (quyền với từng cuộc trò chuyện kiểm tra trong ChatService)
                        .requestMatchers("/api/chat/**").hasAnyRole("student", "employer")
                        // Liên hệ quản trị viên: sinh viên, nhà tuyển dụng (kể cả khi tài khoản bị khóa)
                        .requestMatchers("/api/support/**").hasAnyRole("student", "employer")
                        // API nội bộ giữa các dịch vụ: Gateway không cho bên ngoài gọi vào đường dẫn này
                        .requestMatchers("/internal/**").permitAll()
                        // Kiểm tra sức khỏe: Eureka và công cụ giám sát gọi, không cần token
                        .requestMatchers("/actuator/health/**").permitAll()
                        // Các API còn lại (thông báo) cần access token hợp lệ
                        .anyRequest().authenticated())
                // Đọc access token từ header "Authorization: Bearer <token>"
                .oauth2ResourceServer(o -> o.jwt(j -> j.jwtAuthenticationConverter(JwtSupport.authenticationConverter())))
                // Sau khi đọc token: tài khoản bị khóa chỉ được dùng /api/auth và /api/support
                .addFilterAfter(new LockedAccountFilter(lockedAccounts), BearerTokenAuthenticationFilter.class);
        return http.build();
    }
}
