package vn.viecsv.notification.config;

import java.util.Set;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import vn.viecsv.common.realtime.RealtimeConfigurer;
import vn.viecsv.common.security.LockedAccounts;

/**
 * Đường kết nối WebSocket của notification-service: /ws/notifications. Mọi vai trò kết nối được, riêng tài khoản
 * đang bị khóa thì không (giống API thông báo, tài khoản bị khóa không dùng được).
 */
@Configuration
@EnableWebSocketMessageBroker
public class RealtimeConfig extends RealtimeConfigurer {

    public RealtimeConfig(JwtDecoder decoder, LockedAccounts lockedAccounts, @Value("${app.web-url}") String webUrl) {
        super("/ws/notifications", webUrl, decoder, lockedAccounts, Set.of("student", "employer", "admin"), false);
    }
}
