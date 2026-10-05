package vn.viecsv.recruitment.pick;

import java.time.Duration;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.cloud.client.ServiceInstance;
import org.springframework.cloud.client.circuitbreaker.CircuitBreaker;
import org.springframework.cloud.client.circuitbreaker.CircuitBreakerFactory;
import org.springframework.cloud.client.loadbalancer.LoadBalancerClient;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

/**
 * Gọi trực tiếp sang communication-service (REST nội bộ) để tạo hoặc tra cuộc trò chuyện khi chốt ứng viên.
 * Mỗi lời gọi hỏi Eureka một bản communication-service đang chạy (chia tải giữa các bản).
 * Lời gọi có thời gian chờ ngắn và ngắt mạch: communication-service không trả lời thì việc chốt ứng viên
 * vẫn thành công, chỉ thiếu mã cuộc trò chuyện (người dùng mở lại trang là có).
 */
@Component
public class ConversationClient {

    private static final Logger log = LoggerFactory.getLogger(ConversationClient.class);
    private static final String SERVICE = "communication-service";

    public record OpenRequest(Long studentId, Long companyId, String topic) {
    }

    public record ConversationRef(Long id) {
    }

    private final LoadBalancerClient loadBalancer;
    private final RestClient http;
    private final CircuitBreaker breaker;

    public ConversationClient(LoadBalancerClient loadBalancer, CircuitBreakerFactory<?, ?> breakers) {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(1));
        factory.setReadTimeout(Duration.ofSeconds(3));
        this.loadBalancer = loadBalancer;
        this.http = RestClient.builder().requestFactory(factory).build();
        this.breaker = breakers.create(SERVICE);
    }

    /** Tạo cuộc trò chuyện giữa sinh viên và nhà tuyển dụng (đã có thì trả lại cuộc cũ). Lỗi thì trả null. */
    public Long open(Long studentId, Long companyId, String topic) {
        return breaker.run(
                () -> http.post().uri(baseUrl() + "/internal/conversations")
                        .body(new OpenRequest(studentId, companyId, topic))
                        .retrieve()
                        .body(ConversationRef.class)
                        .id(),
                error -> {
                    log.warn("communication-service không trả lời khi mở cuộc trò chuyện: {}", error.getMessage());
                    return null;
                });
    }

    /** Mã cuộc trò chuyện theo từng sinh viên của một nhà tuyển dụng. Lỗi thì trả bảng rỗng. */
    public Map<Long, Long> byCompany(Long companyId) {
        return breaker.run(
                () -> http.get().uri(baseUrl() + "/internal/conversations?companyId={id}", companyId)
                        .retrieve()
                        .body(new ParameterizedTypeReference<Map<Long, Long>>() { }),
                error -> {
                    log.warn("communication-service không trả lời khi tra cuộc trò chuyện: {}", error.getMessage());
                    return Map.of();
                });
    }

    /** Địa chỉ một bản communication-service đang chạy, lấy từ danh bạ Eureka. */
    private String baseUrl() {
        ServiceInstance instance = loadBalancer.choose(SERVICE);
        if (instance == null) {
            throw new IllegalStateException("Không có bản " + SERVICE + " nào đang chạy");
        }
        return instance.getUri().toString();
    }
}
