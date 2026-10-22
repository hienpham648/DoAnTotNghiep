package vn.viecsv.recruitment.billing;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;
import vn.viecsv.common.events.PaymentEvent;
import vn.viecsv.common.events.Topics;
import vn.viecsv.recruitment.job.JobRepository;

/**
 * Nhận sự kiện payment.paid từ payment-service: phí đăng tin đã được trả thì tin bắt đầu hiển thị
 * (trừ khi nhà tuyển dụng đã tự đóng tin trước đó). Nhận trùng thì bỏ qua: tin đã ghi nhận thanh toán rồi.
 */
@Component
public class PaymentEventConsumer {

    private static final Logger log = LoggerFactory.getLogger(PaymentEventConsumer.class);

    private final JsonMapper json;
    private final JobRepository jobs;

    public PaymentEventConsumer(JsonMapper json, JobRepository jobs) {
        this.json = json;
        this.jobs = jobs;
    }

    @KafkaListener(topics = Topics.PAYMENT_PAID)
    @Transactional
    public void onPaid(String payload) {
        PaymentEvent e = json.readValue(payload, PaymentEvent.class);
        // Khóa dòng tin: không chạy chồng với thao tác sửa / đóng tin cùng lúc
        jobs.findByIdForUpdate(e.jobId()).ifPresentOrElse(job -> {
            if (job.getPaidAt() == null) {
                job.markPaid(e.paidAt());
                log.info("Tin {} đã được thanh toán (giao dịch {}), bắt đầu hiển thị", e.jobId(), e.paymentId());
            }
        }, () -> log.warn("Nhận thanh toán cho tin {} nhưng không tìm thấy tin", e.jobId()));
    }
}
