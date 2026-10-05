package vn.viecsv.recruitment.payment;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.concurrent.ThreadLocalRandom;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.viecsv.common.ApiException;
import vn.viecsv.recruitment.job.Job;
import vn.viecsv.recruitment.job.JobEnums.JobStatus;
import vn.viecsv.recruitment.job.JobRepository;
import vn.viecsv.recruitment.notification.NotificationService;
import vn.viecsv.recruitment.payment.Payment.PaymentStatus;
import vn.viecsv.recruitment.payment.PaymentDtos.PaymentInfo;
import vn.viecsv.recruitment.payment.PaymentGateway.GatewayStatus;

/**
 * Thanh toán phí đăng tin. Tin đã được quản trị viên duyệt nằm ở trạng thái "chờ thanh toán";
 * nhà tuyển dụng chuyển khoản qua mã QR của cổng thanh toán, tiền về thì tin hiển thị.
 *
 * Hệ thống biết tiền đã về bằng hai đường, đường nào tới trước cũng được:
 * - Web hỏi trạng thái định kỳ khi đang mở mã QR (check), dịch vụ hỏi lại cổng thanh toán.
 * - Cổng thanh toán gọi về (webhook) khi máy chủ có địa chỉ công khai.
 * Cả hai đều hỏi lại cổng thanh toán rồi mới ghi nhận, không tin dữ liệu do bên gọi gửi lên.
 */
@Service
public class PaymentService {

    private static final Logger log = LoggerFactory.getLogger(PaymentService.class);

    /** Mã QR có hiệu lực 15 phút */
    private static final Duration LINK_TTL = Duration.ofMinutes(15);

    private final PaymentRepository payments;
    private final JobRepository jobs;
    private final PaymentGateway gateway;
    private final NotificationService notifications;
    private final String webUrl;

    public PaymentService(PaymentRepository payments, JobRepository jobs, PaymentGateway gateway,
                          NotificationService notifications, @Value("${app.web-url}") String webUrl) {
        this.payments = payments;
        this.jobs = jobs;
        this.gateway = gateway;
        this.notifications = notifications;
        this.webUrl = webUrl;
    }

    /**
     * Lấy mã thanh toán cho một tin đang chờ thanh toán. Còn mã cũ dùng được thì trả lại mã đó,
     * không tạo thêm; mã cũ sắp hết hạn thì hủy rồi tạo mã mới.
     */
    @Transactional
    public PaymentInfo start(Long companyId, Long jobId) {
        // Khóa dòng tin để hai lần bấm "Thanh toán" cùng lúc không tạo hai mã
        Job job = jobs.findByIdForUpdate(jobId)
                .filter(j -> j.getCompany().getUserId().equals(companyId))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy tin tuyển dụng."));
        Instant now = Instant.now();

        for (Payment old : payments.findByJob_IdAndStatus(jobId, PaymentStatus.pending)) {
            // Có thể người dùng đã chuyển khoản nhưng hệ thống chưa kịp ghi nhận: hỏi cổng thanh toán trước
            sync(old);
            if (old.getStatus() == PaymentStatus.paid) {
                return PaymentInfo.from(old);
            }
            if (old.isPending() && old.getExpiresAt().isAfter(now.plusSeconds(120))) {
                return PaymentInfo.from(old);
            }
            if (old.isPending()) {
                retire(old);
                if (old.getStatus() == PaymentStatus.paid) {
                    return PaymentInfo.from(old);
                }
            }
        }

        if (job.getStatus() != JobStatus.awaiting_payment) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Tin này không ở trạng thái chờ thanh toán.");
        }
        if (job.getDeadline().isBefore(LocalDate.now())) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "Tin đã quá hạn nộp hồ sơ nên không thanh toán được. Vui lòng đăng tin mới.");
        }

        int amount = job.getTier().price();
        // Mã đơn phải duy nhất trên cả tài khoản cổng thanh toán: lấy theo thời gian, thêm 2 số ngẫu nhiên
        long orderCode = now.toEpochMilli() * 100 + ThreadLocalRandom.current().nextInt(100);
        // Nội dung chuyển khoản: ngắn, không dấu, không ký tự đặc biệt (ngân hàng giới hạn độ dài)
        String description = "VSV" + job.getId();
        Instant expiresAt = now.plus(LINK_TTL);

        Payment payment = payments.save(new Payment(job, amount, orderCode, description, expiresAt, now));
        String back = webUrl + "/employer/jobs?payment=" + payment.getId();
        payment.attachLink(gateway.createLink(orderCode, amount, description, back, back, expiresAt));
        return PaymentInfo.from(payment);
    }

    /** Web hỏi định kỳ khi đang mở mã QR: giao dịch đã được thanh toán chưa. */
    @Transactional
    public PaymentInfo check(Long companyId, Long paymentId) {
        Payment payment = payments.findByIdForUpdate(paymentId)
                .filter(p -> p.getCompanyId().equals(companyId))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy giao dịch."));
        try {
            sync(payment);
        } catch (ApiException e) {
            // Cổng thanh toán tạm thời không trả lời: trả về trạng thái đang biết, lần hỏi sau thử lại
            log.warn("Chưa hỏi được trạng thái giao dịch {}: {}", paymentId, e.getMessage());
        }
        return PaymentInfo.from(payment);
    }

    /** Cổng thanh toán báo tiền về. Thông báo sai chữ ký hoặc không thuộc giao dịch nào thì bỏ qua. */
    @Transactional
    public void webhook(String body) {
        Long orderCode = gateway.verifyWebhook(body);
        if (orderCode == null) {
            return;
        }
        payments.findByOrderCodeForUpdate(orderCode).ifPresent(payment -> {
            try {
                sync(payment);
            } catch (ApiException e) {
                log.warn("Nhận thông báo cho giao dịch {} nhưng chưa hỏi lại được cổng thanh toán: {}",
                        payment.getId(), e.getMessage());
            }
        });
    }

    // ----------------------------------------------------------------

    /** Hỏi cổng thanh toán và cập nhật giao dịch đang chờ theo trạng thái thật. */
    private void sync(Payment payment) {
        if (!payment.isPending()) {
            return;
        }
        GatewayStatus status = gateway.status(payment.getOrderCode());
        switch (status) {
            case PAID -> confirm(payment);
            case CANCELLED -> payment.close(PaymentStatus.cancelled);
            case EXPIRED -> payment.close(PaymentStatus.expired);
            case PENDING -> { }
        }
    }

    /**
     * Bỏ một mã sắp hết hạn: hủy bên cổng thanh toán trước, rồi hỏi lại lần cuối
     * (phòng trường hợp tiền vừa về đúng lúc đó) để không bắt người dùng trả hai lần.
     */
    private void retire(Payment payment) {
        try {
            gateway.cancel(payment.getOrderCode());
        } catch (ApiException e) {
            log.warn("Không hủy được mã thanh toán cũ {}: {}", payment.getId(), e.getMessage());
        }
        sync(payment);
        if (payment.isPending()) {
            payment.close(PaymentStatus.expired);
        }
    }

    private void confirm(Payment payment) {
        Instant now = Instant.now();
        Job job = payment.getJob();
        payment.markPaid(now);
        job.markPaid(now);
        log.info("Đã nhận {} đ cho tin {} (giao dịch {})", payment.getAmount(), job.getId(), payment.getId());
        notifications.notify(payment.getCompanyId(), "payment_success", "Thanh toán thành công",
                "\"" + job.getTitle() + "\" đang hiển thị công khai.", "/jobs/" + job.getId());
    }
}
