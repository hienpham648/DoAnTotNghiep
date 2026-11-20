package vn.viecsv.notification.config;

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
 * Bảo mật của notification-service. API Gateway đã kiểm tra token một lần;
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
                        // Bắt tay WebSocket: token nằm trong khung CONNECT và được StompAuthInterceptor kiểm tra
                        .requestMatchers("/ws/notifications/**").permitAll()
                        // Kiểm tra sức khỏe: Eureka và công cụ giám sát gọi, không cần token
                        .requestMatchers("/actuator/health/**").permitAll()
                        // Thông báo của mọi vai trò: chỉ cần access token hợp lệ (mỗi người chỉ đọc thông báo của mình)
                        .requestMatchers("/api/notifications/**").authenticated()
                        .anyRequest().denyAll())
                .oauth2ResourceServer(o -> o.jwt(j -> j.jwtAuthenticationConverter(JwtSupport.authenticationConverter())))
                .addFilterAfter(new LockedAccountFilter(lockedAccounts), BearerTokenAuthenticationFilter.class);
        return http.build();
    }
}
