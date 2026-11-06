package vn.viecsv.common.security;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;

/**
 * Danh sách tài khoản đang bị khóa, lưu trong Redis (khóa "viecsv:locked:<mã người dùng>").
 * identity-service ghi khi quản trị viên khóa / mở khóa; mọi dịch vụ đọc ở mỗi yêu cầu,
 * nên khóa / mở khóa có hiệu lực ngay trên toàn hệ thống mà không dịch vụ nào phải hỏi identity.
 *
 * Redis tạm ngừng thì coi như không ai bị khóa (hệ thống vẫn chạy) và ghi cảnh báo vào log.
 */
@Component
public class LockedAccounts {

    private static final Logger log = LoggerFactory.getLogger(LockedAccounts.class);
    private static final String PREFIX = "viecsv:locked:";

    private final StringRedisTemplate redis;

    public LockedAccounts(StringRedisTemplate redis) {
        this.redis = redis;
    }

    public boolean isLocked(String userId) {
        try {
            return Boolean.TRUE.equals(redis.hasKey(PREFIX + userId));
        } catch (RuntimeException e) {
            log.warn("Không đọc được trạng thái khóa tài khoản từ Redis: {}", e.getMessage());
            return false;
        }
    }

    public void lock(Long userId) {
        redis.opsForValue().set(PREFIX + userId, "1");
    }

    public void unlock(Long userId) {
        redis.delete(PREFIX + userId);
    }
}
