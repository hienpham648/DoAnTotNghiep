package vn.viecsv.common.realtime;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.security.Principal;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessagingException;
import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.MessageBuilder;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.oauth2.jwt.BadJwtException;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import vn.viecsv.common.security.LockedAccounts;

/**
 * Kênh WebSocket chỉ để máy chủ đẩy tín hiệu xuống trình duyệt: ai kết nối, nghe được gì, gửi được gì
 * đều do lớp này kiểm soát. Token và trạng thái khóa được giả lập nên chạy không cần máy chủ thật.
 */
class StompAuthInterceptorTest {

    private JwtDecoder decoder;
    private LockedAccounts locked;

    @BeforeEach
    void setUp() {
        decoder = mock(JwtDecoder.class);
        locked = mock(LockedAccounts.class);
        // Dùng doThrow / doReturn để khai báo không gọi thật hàm decode
        doThrow(new BadJwtException("sai")).when(decoder).decode(anyString());
        doReturn(jwt("5", "student")).when(decoder).decode("tot");
        doReturn(jwt("1", "admin")).when(decoder).decode("admin");
        doReturn(jwt("9", "hacker")).when(decoder).decode("la");
    }

    private static Jwt jwt(String subject, String role) {
        return Jwt.withTokenValue("x").header("alg", "HS256").subject(subject).claim("role", role).build();
    }

    private StompAuthInterceptor interceptor(boolean allowLocked) {
        return new StompAuthInterceptor(decoder, locked, Set.of("student", "employer", "admin"), allowLocked);
    }

    private static Message<?> connect(String authorization) {
        StompHeaderAccessor h = StompHeaderAccessor.create(StompCommand.CONNECT);
        if (authorization != null) {
            h.addNativeHeader("Authorization", authorization);
        }
        h.setLeaveMutable(true);
        return MessageBuilder.createMessage(new byte[0], h.getMessageHeaders());
    }

    private static Message<?> frame(StompCommand command, String destination, Principal user) {
        StompHeaderAccessor h = StompHeaderAccessor.create(command);
        h.setSessionId("s1");
        h.setSubscriptionId("sub-0");
        if (destination != null) {
            h.setDestination(destination);
        }
        if (user != null) {
            h.setUser(user);
        }
        h.setLeaveMutable(true);
        return MessageBuilder.createMessage(new byte[0], h.getMessageHeaders());
    }

    @Test
    void connectKhongCoTokenBiTuChoi() {
        assertThatThrownBy(() -> interceptor(true).preSend(connect(null), null)).isInstanceOf(MessagingException.class);
    }

    @Test
    void connectKhongPhaiBearerBiTuChoi() {
        assertThatThrownBy(() -> interceptor(true).preSend(connect("tot"), null)).isInstanceOf(MessagingException.class);
    }

    @Test
    void connectTokenSaiHoacHetHanBiTuChoi() {
        assertThatThrownBy(() -> interceptor(true).preSend(connect("Bearer hong"), null)).isInstanceOf(MessagingException.class);
    }

    @Test
    void connectTokenDungThiGanNguoiDungTheoMaTaiKhoan() {
        Message<?> out = interceptor(true).preSend(connect("Bearer tot"), null);
        // Tên người dùng là mã tài khoản: đúng cái RealtimePush dùng để gửi riêng cho từng người
        assertThat(SimpMessageHeaderAccessor.getUser(out.getHeaders())).isNotNull();
        assertThat(SimpMessageHeaderAccessor.getUser(out.getHeaders()).getName()).isEqualTo("5");
    }

    @Test
    void tuChoiVaiTroLa() {
        assertThatThrownBy(() -> interceptor(true).preSend(connect("Bearer la"), null)).isInstanceOf(MessagingException.class);
    }

    @Test
    void taiKhoanBiKhoaChiVaoDuocKhiKenhChoPhep() {
        when(locked.isLocked("5")).thenReturn(true);
        assertThatThrownBy(() -> interceptor(false).preSend(connect("Bearer tot"), null)).isInstanceOf(MessagingException.class);
        assertThat(interceptor(true).preSend(connect("Bearer tot"), null)).isNotNull();
    }

    @Test
    void quanTriVienKhongBaoGioBiChanVeChuyenKhoa() {
        when(locked.isLocked("1")).thenReturn(true);
        assertThat(interceptor(false).preSend(connect("Bearer admin"), null)).isNotNull();
    }

    @Test
    void chiDangKyDuocHangDoiRiengCuaMinh() {
        Principal me = new UsernamePasswordAuthenticationToken("5", null);
        assertThat(interceptor(true).preSend(frame(StompCommand.SUBSCRIBE, "/user/queue/events", me), null)).isNotNull();
        // Không nghe lén hàng đợi của người khác, không nghe các đích khác của bộ môi giới
        assertThatThrownBy(() -> interceptor(true).preSend(frame(StompCommand.SUBSCRIBE, "/user/7/queue/events", me), null))
                .isInstanceOf(MessagingException.class);
        assertThatThrownBy(() -> interceptor(true).preSend(frame(StompCommand.SUBSCRIBE, "/queue/events", me), null))
                .isInstanceOf(MessagingException.class);
        assertThatThrownBy(() -> interceptor(true).preSend(frame(StompCommand.SUBSCRIBE, "/topic/#", me), null))
                .isInstanceOf(MessagingException.class);
    }

    @Test
    void dangKyKhiChuaXacThucBiTuChoi() {
        assertThatThrownBy(() -> interceptor(true).preSend(frame(StompCommand.SUBSCRIBE, "/user/queue/events", null), null))
                .isInstanceOf(MessagingException.class);
    }

    @Test
    void trinhDuyetKhongGuiLenDuoc() {
        Principal me = new UsernamePasswordAuthenticationToken("5", null);
        // Nếu cho gửi thì ai cũng giả được tín hiệu "có tin mới" cho người khác
        assertThatThrownBy(() -> interceptor(true).preSend(frame(StompCommand.SEND, "/user/7/queue/events", me), null))
                .isInstanceOf(MessagingException.class);
    }

    @Test
    void ngatKetNoiVaHuyDangKyDuocQua() {
        Principal me = new UsernamePasswordAuthenticationToken("5", null);
        assertThat(interceptor(true).preSend(frame(StompCommand.UNSUBSCRIBE, null, me), null)).isNotNull();
        assertThat(interceptor(true).preSend(frame(StompCommand.DISCONNECT, null, me), null)).isNotNull();
    }
}
