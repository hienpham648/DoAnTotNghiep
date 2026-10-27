package vn.viecsv.recruitment.employer;

import java.time.Duration;
import java.util.Collection;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.cloud.client.circuitbreaker.CircuitBreakerFactory;
import org.springframework.cloud.client.loadbalancer.LoadBalancerClient;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Component;
import vn.viecsv.common.ApiException;
import vn.viecsv.common.client.InternalClient;

/**
 * Hỏi review-service (REST nội bộ) điểm đánh giá của các ứng viên, để hiện cạnh tên trong danh sách ứng viên.
 * review-service tạm ngừng thì trả về rỗng: danh sách ứng viên vẫn hiện, chỉ thiếu điểm đánh giá.
 */
@Component
public class RatingClient {

    private static final Logger log = LoggerFactory.getLogger(RatingClient.class);
    private static final ParameterizedTypeReference<Map<Long, Stat>> STATS = new ParameterizedTypeReference<>() {
    };

    /**
     * @param average điểm trung bình, làm tròn một chữ số thập phân; null khi chưa đủ 3 đánh giá
     * @param count   số lượt đánh giá còn hiển thị
     */
    public record Stat(Double average, long count) {
    }

    private final InternalClient review;

    public RatingClient(LoadBalancerClient loadBalancer, CircuitBreakerFactory<?, ?> breakers) {
        this.review = new InternalClient("review-service", loadBalancer, breakers, Duration.ofSeconds(3));
    }

    /** Sinh viên chưa có đánh giá nào thì không có trong kết quả. */
    public Map<Long, Stat> ofStudents(Collection<Long> studentIds) {
        if (studentIds.isEmpty()) {
            return Map.of();
        }
        try {
            String ids = String.join(",", studentIds.stream().distinct().map(String::valueOf).toList());
            Map<Long, Stat> result = review.get("/internal/reviews/student-stats?ids={ids}", STATS, ids);
            return result == null ? Map.of() : result;
        } catch (ApiException e) {
            log.warn("Không lấy được điểm đánh giá từ review-service: {}", e.getMessage());
            return Map.of();
        }
    }
}
