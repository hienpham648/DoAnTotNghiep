package vn.viecsv.chat.config;

import java.util.Set;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import vn.viecsv.common.realtime.RealtimeConfigurer;
import vn.viecsv.common.security.LockedAccounts;

/**
 * Đường kết nối WebSocket của chat-service: /ws/chat. Mọi vai trò đăng nhập đều kết nối được. Tài khoản đang bị khóa
 * vẫn được kết nối vì còn phần giải trình với quản trị viên.
 */
@Configuration
@EnableWebSocketMessageBroker
public class RealtimeConfig extends RealtimeConfigurer {

    public RealtimeConfig(JwtDecoder decoder, LockedAccounts lockedAccounts, @Value("${app.web-url}") String webUrl) {
        super("/ws/chat", webUrl, decoder, lockedAccounts, Set.of("student", "employer", "admin"), true);
    }
}
