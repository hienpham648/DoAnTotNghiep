package vn.viecsv.common.realtime;

import java.util.Set;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.MessagingException;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import vn.viecsv.common.JwtConstants;
import vn.viecsv.common.security.JwtSupport;
import vn.viecsv.common.security.LockedAccounts;

/**
 * Kiểm soát mọi khung STOMP đi từ trình duyệt vào máy chủ.
 *
 * <p>Trình duyệt không gắn được header Authorization vào WebSocket, và đưa token lên địa chỉ kết nối thì lộ trong log.
 * Vì vậy bắt tay HTTP không cần token, còn token nằm trong header của khung CONNECT (STOMP). Máy chủ kiểm tra đúng
 * như các API thường: chữ ký, hạn dùng, đúng loại "access", đúng vai trò, tài khoản có bị khóa không.
 *
 * <p>Kênh này chỉ để máy chủ đẩy tín hiệu xuống trình duyệt, nên trình duyệt chỉ được:
 * <ul>
 *   <li>CONNECT kèm token hợp lệ;</li>
 *   <li>SUBSCRIBE đúng hàng đợi riêng {@value RealtimePush#USER_QUEUE} (hàng đợi của chính mình, Spring gắn theo người dùng);</li>
 *   <li>UNSUBSCRIBE, DISCONNECT.</li>
 * </ul>
 * Khung SEND và mọi đích khác bị từ chối, nên không ai gửi giả tín hiệu cho người khác hay nghe lén hàng đợi của người khác.
 */
public class StompAuthInterceptor implements ChannelInterceptor {

    private static final Logger log = LoggerFactory.getLogger(StompAuthInterceptor.class);
    private static final String BEARER = "Bearer ";

    private final JwtDecoder decoder;
    private final LockedAccounts lockedAccounts;
    private final Set<String> allowedRoles;
    private final boolean allowLockedAccounts;
    private final JwtAuthenticationConverter converter = JwtSupport.authenticationConverter();

    /**
     * @param allowedRoles        vai trò được kết nối (student, employer, admin)
     * @param allowLockedAccounts tài khoản đang bị khóa có được kết nối không (chat cần cho phần giải trình, thông báo thì không)
     */
    public StompAuthInterceptor(JwtDecoder decoder, LockedAccounts lockedAccounts, Set<String> allowedRoles,
                                boolean allowLockedAccounts) {
        this.decoder = decoder;
        this.lockedAccounts = lockedAccounts;
        this.allowedRoles = allowedRoles;
        this.allowLockedAccounts = allowLockedAccounts;
    }

    @Override
    public Message<?> preSend(Message<?> message, MessageChannel channel) {
        StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
        if (accessor == null || accessor.getCommand() == null) {
            return message; // khung không phải STOMP (ví dụ nhịp tim): để qua
        }
        StompCommand command = accessor.getCommand();
        switch (command) {
            case CONNECT, STOMP -> accessor.setUser(authenticate(accessor));
            case SUBSCRIBE -> {
                requireUser(accessor);
                if (!RealtimePush.USER_QUEUE.equals(accessor.getDestination())) {
                    throw new MessagingException("Không được đăng ký đích này.");
                }
            }
            case SEND -> throw new MessagingException("Kênh này chỉ nhận tín hiệu từ máy chủ, không gửi lên.");
            default -> {
                // UNSUBSCRIBE, DISCONNECT, ACK...: không có gì để kiểm tra thêm
            }
        }
        return message;
    }

    private Authentication authenticate(StompHeaderAccessor accessor) {
        String header = accessor.getFirstNativeHeader("Authorization");
        if (header == null || !header.regionMatches(true, 0, BEARER, 0, BEARER.length())) {
            throw new MessagingException("Thiếu token đăng nhập.");
        }
        Jwt jwt;
        try {
            jwt = decoder.decode(header.substring(BEARER.length()).trim());
        } catch (JwtException e) {
            throw new MessagingException("Token không hợp lệ hoặc đã hết hạn.");
        }
        String role = jwt.getClaimAsString(JwtConstants.ROLE);
        if (role == null || !allowedRoles.contains(role)) {
            throw new MessagingException("Vai trò này không dùng được kênh này.");
        }
        // Quản trị viên không bị khóa; người khác bị khóa thì chỉ vào được nếu kênh cho phép
        if (!allowLockedAccounts && !"admin".equals(role) && lockedAccounts.isLocked(jwt.getSubject())) {
            throw new MessagingException("Tài khoản đang bị khóa.");
        }
        log.debug("WebSocket: người dùng {} ({}) kết nối", jwt.getSubject(), role);
        return converter.convert(jwt);
    }

    private static void requireUser(StompHeaderAccessor accessor) {
        if (accessor.getUser() == null) {
            throw new MessagingException("Chưa xác thực.");
        }
    }
}
