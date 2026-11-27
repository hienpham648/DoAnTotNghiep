package vn.viecsv.recruitment.billing;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import org.springframework.cloud.client.circuitbreaker.CircuitBreakerFactory;
import org.springframework.cloud.client.loadbalancer.LoadBalancerClient;
import org.springframework.stereotype.Component;
import vn.viecsv.common.client.InternalClient;

/**
 * Gọi payment-service (REST nội bộ) ở những chỗ cần câu trả lời ngay:
 * bỏ mã thanh toán đang chờ khi sửa / đóng tin, và doanh thu cho trang quản trị.
 */
@Component
public class PaymentClient {

    /** paid: tiền đã về (kể cả vừa về đúng lúc bỏ mã); paidAt: thời điểm ghi nhận. */
    public record PendingResult(boolean paid, Instant paidAt) {
    }

    public record Summary(long paidCount, long revenue, long passCount, long passRevenue) {
    }

    public record Point(LocalDate date, long count, long revenue, long passRevenue) {
    }

    public record Stats(List<Point> points, long count, long revenue, long passRevenue) {
    }

    private final InternalClient payment;

    public PaymentClient(LoadBalancerClient loadBalancer, CircuitBreakerFactory<?, ?> breakers) {
        // Bỏ mã có hỏi lại cổng thanh toán (mỗi lời gọi tới payOS chờ tối đa vài giây) nên chờ lâu hơn bình thường
        this.payment = new InternalClient("payment-service", loadBalancer, breakers, Duration.ofSeconds(15));
    }

    public PendingResult closePending(Long jobId) {
        return payment.post("/internal/payments/jobs/{id}/close-pending", null, PendingResult.class, jobId);
    }

    public Summary summary() {
        return payment.get("/internal/payments/summary", Summary.class);
    }

    /** unit: day hoặc month. */
    public Stats stats(Instant start, Instant end, String unit) {
        return payment.get("/internal/payments/stats", Map.of("start", start, "end", end, "unit", unit), Stats.class);
    }
}
