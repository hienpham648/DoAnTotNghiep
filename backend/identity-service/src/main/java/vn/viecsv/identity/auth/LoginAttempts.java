package vn.viecsv.identity.auth;

import java.time.Duration;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;

/**
 * Chống dò mật khẩu theo từng tài khoản (bổ sung cho giới hạn theo địa chỉ IP ở API Gateway, vì đổi IP là dò tiếp được).
 *
 * Mỗi email đếm số lần đăng nhập sai trong Redis. Sai MAX_FAILURES lần trong WINDOW thì tạm khóa đăng nhập email đó
 * cho tới khi hết WINDOW (tính từ lần sai đầu tiên). Đăng nhập đúng hoặc đặt lại mật khẩu thì xóa bộ đếm.
 * Email chưa đăng ký cũng được đếm như email có thật, để người ngoài không dò được email nào đã đăng ký.
 * Redis gặp sự cố thì bỏ qua bước này (vẫn cho đăng nhập), không để cả hệ thống không đăng nhập được.
 */
@Component
public class LoginAttempts {

    public static final int MAX_FAILURES = 5;
    public static final Duration WINDOW = Duration.ofMinutes(15);
    private static final String PREFIX = "login-fail:";
    private static final Logger log = LoggerFactory.getLogger(LoginAttempts.class);

    private final StringRedisTemplate redis;

    public LoginAttempts(StringRedisTemplate redis) {
        this.redis = redis;
    }

    /** Số phút còn bị khóa (làm tròn lên), 0 nếu đang không bị khóa. */
    public long lockedMinutes(String email) {
        try {
            String v = redis.opsForValue().get(PREFIX + email);
            if (v == null || Long.parseLong(v) < MAX_FAILURES) {
                return 0;
            }
            Long seconds = redis.getExpire(PREFIX + email);
            return seconds == null || seconds <= 0 ? 0 : (seconds + 59) / 60;
        } catch (RuntimeException e) {
            log.warn("Không đọc được bộ đếm đăng nhập sai: {}", e.getMessage());
            return 0;
        }
    }

    /** Ghi một lần sai, trả về số lần sai trong khung thời gian hiện tại. */
    public long recordFailure(String email) {
        try {
            Long n = redis.opsForValue().increment(PREFIX + email);
            if (n != null && n == 1) {
                redis.expire(PREFIX + email, WINDOW);
            }
            return n == null ? 0 : n;
        } catch (RuntimeException e) {
            log.warn("Không ghi được bộ đếm đăng nhập sai: {}", e.getMessage());
            return 0;
        }
    }

    public void clear(String email) {
        try {
            redis.delete(PREFIX + email);
        } catch (RuntimeException e) {
            log.warn("Không xóa được bộ đếm đăng nhập sai: {}", e.getMessage());
        }
    }
}
