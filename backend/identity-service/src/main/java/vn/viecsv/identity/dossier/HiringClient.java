package vn.viecsv.identity.dossier;

import java.time.Duration;
import org.springframework.cloud.client.circuitbreaker.CircuitBreakerFactory;
import org.springframework.cloud.client.loadbalancer.LoadBalancerClient;
import org.springframework.stereotype.Component;
import vn.viecsv.common.client.InternalClient;

/** Hỏi recruitment-service: nhà tuyển dụng có đang nhận sinh viên này vào làm không (REST nội bộ). */
@Component
public class HiringClient {

    private final InternalClient recruitment;

    public HiringClient(LoadBalancerClient loadBalancer, CircuitBreakerFactory<?, ?> breakers) {
        this.recruitment = new InternalClient("recruitment-service", loadBalancer, breakers, Duration.ofSeconds(5));
    }

    /** Có đơn ứng tuyển đã được nhận và công việc chưa hoàn thành. */
    public boolean isHired(Long companyId, Long studentId) {
        return Boolean.TRUE.equals(recruitment.get("/internal/hiring/active?companyId={c}&studentId={s}", Boolean.class,
                companyId, studentId));
    }
}
