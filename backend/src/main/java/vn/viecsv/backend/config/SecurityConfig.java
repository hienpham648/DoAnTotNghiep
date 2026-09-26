package vn.viecsv.backend.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtGrantedAuthoritiesConverter;
import org.springframework.security.oauth2.server.resource.web.authentication.BearerTokenAuthenticationFilter;
import org.springframework.security.web.SecurityFilterChain;
import vn.viecsv.backend.user.UserRepository;

@Configuration
public class SecurityConfig {

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http, UserRepository users) throws Exception {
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
                        // Liên hệ và CV trong tin tìm việc: nhà tuyển dụng, quản trị viên; sinh viên chỉ xem
                        // được tin của chính mình (kiểm tra trong PostService)
                        .requestMatchers(HttpMethod.GET, "/api/talent-posts/*/contact", "/api/talent-posts/*/cv")
                                .hasAnyRole("employer", "admin", "student")
                        // Xem, tìm việc làm, trang công ty, danh mục, tin tìm việc: ai cũng xem được
                        .requestMatchers(HttpMethod.GET, "/api/jobs", "/api/jobs/*", "/api/companies/*",
                                "/api/categories", "/api/cities", "/api/talent-posts", "/api/talent-posts/*").permitAll()
                        // Phân quyền theo vai trò (lấy từ claim "role" trong access token)
                        .requestMatchers("/api/student/**").hasRole("student")
                        .requestMatchers("/api/employer/**").hasRole("employer")
                        .requestMatchers("/api/admin/**").hasRole("admin")
                        // Nhắn tin: chỉ sinh viên và nhà tuyển dụng (quyền với từng cuộc trò chuyện kiểm tra trong ChatService)
                        .requestMatchers("/api/chat/**").hasAnyRole("student", "employer")
                        // Liên hệ quản trị viên: sinh viên, nhà tuyển dụng (kể cả khi tài khoản bị khóa)
                        .requestMatchers("/api/support/**").hasAnyRole("student", "employer")
                        // Các API còn lại cần access token hợp lệ
                        .anyRequest().authenticated())
                // Đọc access token từ header "Authorization: Bearer <token>"
                .oauth2ResourceServer(o -> o.jwt(j -> j.jwtAuthenticationConverter(jwtAuthenticationConverter())))
                // Sau khi đọc token: tài khoản bị khóa chỉ được dùng /api/auth và /api/support
                .addFilterAfter(new LockedAccountFilter(users), BearerTokenAuthenticationFilter.class);
        return http.build();
    }

    /**
     * Lấy vai trò từ claim "role" trong JWT thành quyền ROLE_student / ROLE_employer / ROLE_admin,
     * để sau này phân quyền API bằng hasRole("employer")...
     */
    private JwtAuthenticationConverter jwtAuthenticationConverter() {
        JwtGrantedAuthoritiesConverter authorities = new JwtGrantedAuthoritiesConverter();
        authorities.setAuthoritiesClaimName("role");
        authorities.setAuthorityPrefix("ROLE_");
        JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
        converter.setJwtGrantedAuthoritiesConverter(authorities);
        return converter;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}
