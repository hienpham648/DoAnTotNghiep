package vn.viecsv.chat.chat;

import java.time.Duration;
import org.springframework.cloud.client.circuitbreaker.CircuitBreakerFactory;
import org.springframework.cloud.client.loadbalancer.LoadBalancerClient;
import org.springframework.stereotype.Component;
import vn.viecsv.common.client.InternalClient;

/**
 * Gọi trực tiếp sang recruitment-service (REST nội bộ) để hỏi về một đơn ứng tuyển khi người dùng
 * mở cuộc trò chuyện từ đơn đó. Mỗi lời gọi hỏi Eureka một bản recruitment-service đang chạy.
 * Lời gọi có thời gian chờ ngắn và ngắt mạch (xem InternalClient): recruitment-service không trả lời thì báo
 * "hệ thống đang bận" ngay; các cuộc trò chuyện đã mở vẫn nhắn tin bình thường.
 */
@Component
public class RecruitmentClient {

    /** @param status pending, accepted, rejected hoặc cancelled */
    public record ApplicationRef(Long id, Long studentId, Long companyId, String status, String jobTitle) {
    }

    private final InternalClient recruitment;

    public RecruitmentClient(LoadBalancerClient loadBalancer, CircuitBreakerFactory<?, ?> breakers) {
        this.recruitment = new InternalClient("recruitment-service", loadBalancer, breakers, Duration.ofSeconds(3));
    }

    /** Đơn không tồn tại thì recruitment-service trả 404 "Không tìm thấy đơn ứng tuyển.", báo lại nguyên văn. */
    public ApplicationRef application(Long applicationId) {
        return recruitment.get("/internal/applications/{id}", ApplicationRef.class, applicationId);
    }
}
