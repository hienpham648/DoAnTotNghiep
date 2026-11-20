package vn.viecsv.identity.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.data.redis.RedisConnectionFailureException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.ValueOperations;

/**
 * Khóa tạm đăng nhập khi sai mật khẩu nhiều lần. Redis được giả lập bằng Mockito
 * nên bài kiểm thử chạy mà không cần bật Redis thật.
 */
class LoginAttemptsTest {

    private static final String EMAIL = "sv@student.iuh.edu.vn";
    private static final String KEY = "login-fail:" + EMAIL;

    private StringRedisTemplate redis;
    private ValueOperations<String, String> values;
    private LoginAttempts attempts;

    @BeforeEach
    @SuppressWarnings("unchecked")
    void setUp() {
        redis = mock(StringRedisTemplate.class);
        values = mock(ValueOperations.class);
        when(redis.opsForValue()).thenReturn(values);
        attempts = new LoginAttempts(redis);
    }

    @Test
    void chuaSaiLanNaoThiKhongBiKhoa() {
        when(values.get(KEY)).thenReturn(null);
        assertThat(attempts.lockedMinutes(EMAIL)).isZero();
    }

    @Test
    void saiChuaDu5LanThiChuaKhoa() {
        when(values.get(KEY)).thenReturn("4");
        assertThat(attempts.lockedMinutes(EMAIL)).isZero();
    }

    @Test
    void sai5LanThiKhoaVaBaoSoPhutConLai() {
        when(values.get(KEY)).thenReturn("5");
        when(redis.getExpire(KEY)).thenReturn(601L); // còn 10 phút 1 giây, làm tròn lên 11 phút
        assertThat(attempts.lockedMinutes(EMAIL)).isEqualTo(11);
    }

    @Test
    void lanSaiDauTienDatThoiHan15Phut() {
        when(values.increment(KEY)).thenReturn(1L);
        assertThat(attempts.recordFailure(EMAIL)).isEqualTo(1);
        verify(redis).expire(KEY, LoginAttempts.WINDOW);
    }

    @Test
    void cacLanSaiSauKhongKeoDaiThoiHan() {
        // Thời hạn tính từ lần sai đầu tiên, sai tiếp không gia hạn thêm
        when(values.increment(KEY)).thenReturn(3L);
        assertThat(attempts.recordFailure(EMAIL)).isEqualTo(3);
        verify(redis, never()).expire(anyString(), org.mockito.ArgumentMatchers.any(java.time.Duration.class));
    }

    @Test
    void dangNhapDungThiXoaBoDem() {
        attempts.clear(EMAIL);
        verify(redis).delete(KEY);
    }

    @Test
    void redisLoiThiVanChoDangNhap() {
        // Redis gặp sự cố không được làm cả hệ thống không đăng nhập được
        when(values.get(KEY)).thenThrow(new RedisConnectionFailureException("Redis tắt"));
        when(values.increment(KEY)).thenThrow(new RedisConnectionFailureException("Redis tắt"));
        assertThat(attempts.lockedMinutes(EMAIL)).isZero();
        assertThat(attempts.recordFailure(EMAIL)).isZero();
    }
}
