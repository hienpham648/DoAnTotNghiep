package vn.viecsv.assistant;

import java.time.Duration;
import java.util.List;
import java.util.Map;
import org.springframework.cloud.client.circuitbreaker.CircuitBreakerFactory;
import org.springframework.cloud.client.loadbalancer.LoadBalancerClient;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Component;
import vn.viecsv.common.client.InternalClient;

/**
 * Lấy dữ liệu thật cho trợ lý AI từ recruitment-service (REST nội bộ, xem AssistantDataController bên đó).
 * assistant-service không có database riêng: mọi câu trả lời về tin tuyển dụng đều tra từ đây.
 */
@Component
public class RecruitmentClient {

    private static final ParameterizedTypeReference<Map<String, Object>> MAP = new ParameterizedTypeReference<>() {
    };

    /** Danh mục ngành nghề, địa điểm và phí đăng tin (khóa: standard, featured, urgent). */
    public record Catalog(List<String> categories, List<String> cities, Map<String, Integer> prices) {
    }

    private final InternalClient recruitment;

    public RecruitmentClient(LoadBalancerClient loadBalancer, CircuitBreakerFactory<?, ?> breakers) {
        this.recruitment = new InternalClient("recruitment-service", loadBalancer, breakers, Duration.ofSeconds(5));
    }

    public Catalog catalog() {
        return recruitment.get("/internal/assistant/catalog", Catalog.class);
    }

    @SuppressWarnings("unchecked")
    public Map<String, Object> searchJobs(Map<String, Object> query) {
        return recruitment.get("/internal/assistant/jobs", query, Map.class);
    }

    public Map<String, Object> jobDetail(long id) {
        return recruitment.get("/internal/assistant/jobs/{id}", MAP, id);
    }

    public Map<String, Object> studentProfile(Long id) {
        return recruitment.get("/internal/assistant/students/{id}", MAP, id);
    }
}
