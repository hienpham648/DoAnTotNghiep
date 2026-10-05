package vn.viecsv.communication.chat;

import java.time.Duration;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.cloud.client.ServiceInstance;
import org.springframework.cloud.client.circuitbreaker.CircuitBreaker;
import org.springframework.cloud.client.circuitbreaker.CircuitBreakerFactory;
import org.springframework.cloud.client.loadbalancer.LoadBalancerClient;
import org.springframework.http.HttpStatus;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import vn.viecsv.common.ApiException;

/**
 * Gọi trực tiếp sang recruitment-service (REST nội bộ) để hỏi về một đơn ứng tuyển khi người dùng
 * mở cuộc trò chuyện từ đơn đó. Mỗi lời gọi hỏi Eureka một bản recruitment-service đang chạy.
 * Lời gọi có thời gian chờ ngắn và ngắt mạch: recruitment-service không trả lời thì báo "hệ thống đang bận"
 * ngay; các cuộc trò chuyện đã mở vẫn nhắn tin bình thường.
 */
@Component
public class RecruitmentClient {

    private static final Logger log = LoggerFactory.getLogger(RecruitmentClient.class);
    private static final String SERVICE = "recruitment-service";

    /** @param status pending, accepted, rejected hoặc cancelled */
    public record ApplicationRef(Long id, Long studentId, Long companyId, String status, String jobTitle) {
    }

    private final LoadBalancerClient loadBalancer;
    private final RestClient http;
    private final CircuitBreaker breaker;

    public RecruitmentClient(LoadBalancerClient loadBalancer, CircuitBreakerFactory<?, ?> breakers) {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(1));
        factory.setReadTimeout(Duration.ofSeconds(3));
        this.loadBalancer = loadBalancer;
        this.http = RestClient.builder().requestFactory(factory).build();
        this.breaker = breakers.create(SERVICE);
    }

    public ApplicationRef application(Long applicationId) {
        return breaker.run(
                () -> http.get().uri(baseUrl() + "/internal/applications/{id}", applicationId)
                        .retrieve()
                        .body(ApplicationRef.class),
                error -> {
                    if (error instanceof HttpClientErrorException.NotFound) {
                        throw new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy đơn ứng tuyển.");
                    }
                    log.warn("recruitment-service không trả lời khi tra đơn ứng tuyển: {}", error.getMessage());
                    throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE,
                            "Hệ thống đang bận, vui lòng thử lại sau ít phút.", "SERVICE_UNAVAILABLE");
                });
    }

    /** Địa chỉ một bản recruitment-service đang chạy, lấy từ danh bạ Eureka. */
    private String baseUrl() {
        ServiceInstance instance = loadBalancer.choose(SERVICE);
        if (instance == null) {
            throw new IllegalStateException("Không có bản " + SERVICE + " nào đang chạy");
        }
        return instance.getUri().toString();
    }
}
