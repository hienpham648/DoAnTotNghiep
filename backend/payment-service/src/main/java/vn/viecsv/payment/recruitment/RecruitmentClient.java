package vn.viecsv.payment.recruitment;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import org.springframework.cloud.client.circuitbreaker.CircuitBreakerFactory;
import org.springframework.cloud.client.loadbalancer.LoadBalancerClient;
import org.springframework.stereotype.Component;
import vn.viecsv.common.client.InternalClient;

/**
 * Hỏi recruitment-service (REST nội bộ) thông tin của tin cần thanh toán, ngay lúc nhà tuyển dụng bấm "Thanh toán":
 * tin của ai, đang ở trạng thái nào, loại tin, giá, hạn nộp. Cần câu trả lời ngay nên gọi trực tiếp, không qua Kafka.
 */
@Component
public class RecruitmentClient {

    /**
     * @param status trạng thái tin (pending, awaiting_payment, approved...)
     * @param tier   loại tin: standard, featured, urgent
     * @param price  phí đăng tin theo loại tin (đồng)
     */
    public record JobBilling(Long id, Long companyId, String companyName, String title, String tier, int price,
                             String status, LocalDate deadline) {
    }

    /**
     * @param verified    doanh nghiệp đã được xác minh
     * @param activeUntil hạn của gói mở khóa xem hồ sơ đang có (null là chưa có gói còn hạn)
     */
    public record PassBilling(Long companyId, String companyName, boolean verified, int price, Instant activeUntil) {
    }

    private final InternalClient recruitment;

    public RecruitmentClient(LoadBalancerClient loadBalancer, CircuitBreakerFactory<?, ?> breakers) {
        this.recruitment = new InternalClient("recruitment-service", loadBalancer, breakers, Duration.ofSeconds(3));
    }

    /** Thông tin để mở khóa xem hồ sơ ứng viên 24 giờ: giá, đã xác minh chưa, gói đang có. */
    public PassBilling candidatePass(Long companyId) {
        return recruitment.get("/internal/billing/candidate-pass/{id}", PassBilling.class, companyId);
    }

    public JobBilling job(Long jobId) {
        return recruitment.get("/internal/billing/jobs/{id}", JobBilling.class, jobId);
    }
}
