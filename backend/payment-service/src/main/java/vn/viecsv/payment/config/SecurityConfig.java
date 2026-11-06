package vn.viecsv.payment.config;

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
 * Bảo mật của payment-service. API Gateway đã kiểm tra token và vai trò một lần;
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
                        // Cổng thanh toán báo tiền về: không có token, tính hợp lệ kiểm tra bằng chữ ký (PaymentService)
                        .requestMatchers(HttpMethod.POST, "/api/payments/payos/webhook").permitAll()
                        .requestMatchers("/api/employer/**").hasRole("employer")
                        .requestMatchers("/api/admin/**").hasRole("admin")
                        // API nội bộ cho recruitment-service: Gateway không cho bên ngoài gọi vào đường dẫn này
                        .requestMatchers("/internal/**").permitAll()
                        // Kiểm tra sức khỏe: Eureka và công cụ giám sát gọi, không cần token
                        .requestMatchers("/actuator/health/**").permitAll()
                        .anyRequest().denyAll())
                .oauth2ResourceServer(o -> o.jwt(j -> j.jwtAuthenticationConverter(JwtSupport.authenticationConverter())))
                .addFilterAfter(new LockedAccountFilter(lockedAccounts), BearerTokenAuthenticationFilter.class);
        return http.build();
    }
}
