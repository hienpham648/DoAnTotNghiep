package vn.viecsv.review.config;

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
 * Bảo mật của review-service. API Gateway đã kiểm tra token và vai trò một lần;
 * dịch vụ kiểm tra lại để vẫn an toàn khi bị gọi thẳng, không qua Gateway.
 */
@Configuration
public class SecurityConfig {

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http, LockedAccounts lockedAccounts) throws Exception {
        http
                .csrf(AbstractHttpConfigurer::disable)
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .formLogin(AbstractHttpConfigurer::disable)
                .httpBasic(AbstractHttpConfigurer::disable)
                .authorizeHttpRequests(auth -> auth
                        // Đánh giá về nhà tuyển dụng: công khai trên trang công ty
                        .requestMatchers(HttpMethod.GET, "/api/companies/*/reviews", "/api/reviews/*/evidence-images/*").permitAll()
                        .requestMatchers("/api/student/**").hasRole("student")
                        .requestMatchers("/api/employer/**").hasRole("employer")
                        .requestMatchers("/api/admin/**").hasRole("admin")
                        // Đánh giá về sinh viên, ảnh minh chứng: phải đăng nhập (quyền xem kiểm tra trong ReviewService)
                        .requestMatchers("/api/reviews/**").authenticated()
                        // API nội bộ cho recruitment-service: Gateway không cho bên ngoài gọi vào đường dẫn này
                        .requestMatchers("/internal/**").permitAll()
                        .requestMatchers("/actuator/health/**").permitAll()
                        .anyRequest().denyAll())
                .oauth2ResourceServer(o -> o.jwt(j -> j.jwtAuthenticationConverter(JwtSupport.authenticationConverter())))
                .addFilterAfter(new LockedAccountFilter(lockedAccounts), BearerTokenAuthenticationFilter.class);
        return http.build();
    }
}
