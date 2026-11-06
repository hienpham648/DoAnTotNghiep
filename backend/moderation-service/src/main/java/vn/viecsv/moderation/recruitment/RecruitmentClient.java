package vn.viecsv.moderation.recruitment;

import java.time.Duration;
import java.util.Collection;
import java.util.List;
import org.springframework.cloud.client.circuitbreaker.CircuitBreakerFactory;
import org.springframework.cloud.client.loadbalancer.LoadBalancerClient;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Component;
import vn.viecsv.common.client.InternalClient;

/**
 * Gọi recruitment-service (REST nội bộ, xem ModerationDataController bên đó). Tin tuyển dụng và danh mục ngành nghề,
 * địa điểm thuộc recruitment-service: moderation-service chỉ hỏi thông tin và nhờ recruitment-service thay đổi,
 * không tự sửa dữ liệu của dịch vụ khác.
 */
@Component
public class RecruitmentClient {

    private static final ParameterizedTypeReference<List<JobRef>> JOB_LIST = new ParameterizedTypeReference<>() {
    };

    /** status: pending, awaiting_payment, approved, rejected, closed; rejectReason: lý do gỡ / từ chối */
    public record JobRef(Long id, String title, Long companyId, String companyName, String status, String rejectReason) {
    }

    private record RemoveRequest(Long adminId, String reason, boolean direct) {
    }

    private record CatalogRequest(String kind, String name) {
    }

    private record CatalogName(String name) {
    }

    private final InternalClient recruitment;

    public RecruitmentClient(LoadBalancerClient loadBalancer, CircuitBreakerFactory<?, ?> breakers) {
        this.recruitment = new InternalClient("recruitment-service", loadBalancer, breakers, Duration.ofSeconds(5));
    }

    public JobRef job(Long id) {
        return recruitment.get("/internal/moderation/jobs/{id}", JobRef.class, id);
    }

    public List<JobRef> jobs(Collection<Long> ids) {
        if (ids.isEmpty()) {
            return List.of();
        }
        String list = String.join(",", ids.stream().distinct().map(String::valueOf).toList());
        return recruitment.get("/internal/moderation/jobs?ids={ids}", JOB_LIST, list);
    }

    /** direct = true: quản trị viên tự gỡ tin đang hiển thị; false: gỡ vì báo xấu. */
    public JobRef remove(Long jobId, Long adminId, String reason, boolean direct) {
        return recruitment.post("/internal/moderation/jobs/{id}/remove", new RemoveRequest(adminId, reason, direct),
                JobRef.class, jobId);
    }

    /** kind: category hoặc city. */
    public boolean inCatalog(String kind, String name) {
        Boolean found = recruitment.get("/internal/moderation/catalog/exists?kind={kind}&name={name}", Boolean.class,
                kind, name);
        return Boolean.TRUE.equals(found);
    }

    /** Thêm vào danh mục, trả về tên đã lưu (đã chuẩn hóa khoảng trắng). */
    public String addToCatalog(String kind, String name) {
        return recruitment.post("/internal/moderation/catalog", new CatalogRequest(kind, name), CatalogName.class).name();
    }
}
