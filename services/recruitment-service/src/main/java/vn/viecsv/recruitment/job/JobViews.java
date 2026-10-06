package vn.viecsv.recruitment.job;

import java.time.Duration;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;

/**
 * Đếm lượt xem tin tuyển dụng, để nhà tuyển dụng theo dõi tin của mình thu hút tới đâu.
 *
 * Một người mở cùng một tin nhiều lần trong 30 phút chỉ tính một lượt (tải lại trang không làm tăng số).
 * Việc nhớ "ai vừa xem tin nào" nằm trong Redis với khóa tự hết hạn, nên không tốn chỗ trong database.
 * Redis tạm ngừng thì vẫn đếm (chấp nhận đếm dư), không để việc đếm làm hỏng trang chi tiết tin.
 */
@Component
public class JobViews {

    private static final Logger log = LoggerFactory.getLogger(JobViews.class);
    private static final Duration WINDOW = Duration.ofMinutes(30);
    private static final String PREFIX = "viecsv:view:";

    private final StringRedisTemplate redis;
    private final JobRepository jobs;

    public JobViews(StringRedisTemplate redis, JobRepository jobs) {
        this.redis = redis;
        this.jobs = jobs;
    }

    /**
     * Ghi một lượt xem. Phải gọi trong một transaction ghi được.
     *
     * @param viewer người xem: "u<mã người dùng>" nếu đã đăng nhập, "ip<địa chỉ>" nếu là khách
     */
    public void record(Long jobId, String viewer) {
        if (firstInWindow(jobId, viewer)) {
            jobs.incrementViews(jobId);
        }
    }

    private boolean firstInWindow(Long jobId, String viewer) {
        try {
            Boolean fresh = redis.opsForValue().setIfAbsent(PREFIX + jobId + ":" + viewer, "1", WINDOW);
            return !Boolean.FALSE.equals(fresh);
        } catch (RuntimeException e) {
            log.warn("Không dùng được Redis để lọc lượt xem trùng: {}", e.getMessage());
            return true;
        }
    }
}
