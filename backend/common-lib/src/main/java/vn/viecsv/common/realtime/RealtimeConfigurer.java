package vn.viecsv.common.realtime;

import java.util.Arrays;
import java.util.Set;
import org.springframework.context.annotation.Bean;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.messaging.simp.config.ChannelRegistration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.scheduling.concurrent.ThreadPoolTaskScheduler;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketTransportRegistration;
import vn.viecsv.common.security.LockedAccounts;

/**
 * Cấu hình WebSocket + STOMP dùng chung cho các dịch vụ có đẩy tín hiệu tức thì (chat-service, notification-service).
 * Mỗi dịch vụ khai báo một lớp con có {@code @Configuration @EnableWebSocketMessageBroker}, chọn đường dẫn kết nối riêng.
 *
 * <ul>
 *   <li>WebSocket thuần (mọi trình duyệt đang dùng đều hỗ trợ), không dùng SockJS.</li>
 *   <li>Bộ môi giới tin nhắn đặt trong bộ nhớ của dịch vụ. Chạy một bản dịch vụ thì đủ; chạy nhiều bản thì phải
 *       chuyển sang bộ môi giới ngoài (Redis, RabbitMQ) để tín hiệu tới đúng bản đang giữ kết nối của người dùng.</li>
 *   <li>Nhịp tim hai chiều 10 giây để giữ kết nối qua các thiết bị mạng và phát hiện kết nối chết.</li>
 *   <li>Trình duyệt chỉ nghe, không gửi (xem {@link StompAuthInterceptor}); khung vào bị giới hạn nhỏ.</li>
 * </ul>
 */
public abstract class RealtimeConfigurer implements WebSocketMessageBrokerConfigurer {

    private static final long HEARTBEAT_MS = 10_000;

    private final String endpoint;
    private final String[] allowedOriginPatterns;
    private final StompAuthInterceptor authInterceptor;

    /**
     * @param endpoint            đường dẫn kết nối, ví dụ /ws/chat
     * @param webUrls             địa chỉ web được phép kết nối, cách nhau bằng dấu phẩy (biến WEB_URL)
     * @param allowedRoles        vai trò được kết nối
     * @param allowLockedAccounts tài khoản bị khóa có được kết nối không
     */
    protected RealtimeConfigurer(String endpoint, String webUrls, JwtDecoder decoder, LockedAccounts lockedAccounts,
                                 Set<String> allowedRoles, boolean allowLockedAccounts) {
        this.endpoint = endpoint;
        this.allowedOriginPatterns = Arrays.stream(webUrls.split(","))
                .map(String::trim).map(s -> s.replaceAll("/+$", "")).filter(s -> !s.isEmpty()).toArray(String[]::new);
        this.authInterceptor = new StompAuthInterceptor(decoder, lockedAccounts, allowedRoles, allowLockedAccounts);
    }

    /** Bộ đẩy tín hiệu cho các lớp nghiệp vụ của dịch vụ dùng (chỉ dịch vụ có lớp cấu hình con này mới có). */
    @Bean
    public RealtimePush realtimePush(SimpMessagingTemplate template) {
        return new RealtimePush(template);
    }

    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        // Chỉ nhận kết nối từ địa chỉ web của hệ thống. Việc xác thực người dùng nằm ở khung CONNECT (không dùng cookie)
        registry.addEndpoint(endpoint).setAllowedOriginPatterns(allowedOriginPatterns);
    }

    @Override
    public void configureMessageBroker(MessageBrokerRegistry registry) {
        ThreadPoolTaskScheduler scheduler = new ThreadPoolTaskScheduler();
        scheduler.setPoolSize(1);
        scheduler.setThreadNamePrefix("ws-heartbeat-");
        scheduler.initialize();
        registry.enableSimpleBroker("/queue")
                .setHeartbeatValue(new long[]{HEARTBEAT_MS, HEARTBEAT_MS})
                .setTaskScheduler(scheduler);
        // Web không có đích ứng dụng nào để gửi tới, nên không đặt tiền tố đích ứng dụng
    }

    @Override
    public void configureClientInboundChannel(ChannelRegistration registration) {
        registration.interceptors(authInterceptor);
    }

    @Override
    public void configureWebSocketTransport(WebSocketTransportRegistration registration) {
        registration
                .setMessageSizeLimit(16 * 1024)           // web chỉ gửi CONNECT, SUBSCRIBE: rất nhỏ
                .setSendBufferSizeLimit(256 * 1024)
                .setSendTimeLimit(10_000)                 // người nhận chậm quá 10 giây thì ngắt, không giữ tài nguyên
                .setTimeToFirstMessage(15_000);           // kết nối xong mà 15 giây không gửi CONNECT thì đóng
    }
}
