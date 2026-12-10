package vn.viecsv.payment.payment;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.ThreadLocalRandom;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.viecsv.common.ApiException;
import vn.viecsv.common.events.EventPublisher;
import vn.viecsv.common.events.NotificationEvent;
import vn.viecsv.common.events.PaymentEvent;
import vn.viecsv.common.events.Topics;
import vn.viecsv.payment.payment.Payment.JobTier;
import vn.viecsv.payment.payment.Payment.PaymentStatus;
import vn.viecsv.payment.payment.PaymentDtos.PaymentInfo;
import vn.viecsv.payment.payment.PaymentDtos.PaymentList;
import vn.viecsv.payment.payment.PaymentDtos.PaymentRow;
import vn.viecsv.payment.payment.PaymentGateway.GatewayStatus;
import vn.viecsv.payment.recruitment.RecruitmentClient;
import vn.viecsv.payment.recruitment.RecruitmentClient.JobBilling;
import vn.viecsv.payment.recruitment.RecruitmentClient.PassBilling;

/**
 * Thanh toán phí đăng tin và mở khóa xem hồ sơ ứng viên.
 * - Phí đăng tin: tin đã được quản trị viên duyệt nằm ở trạng thái "chờ thanh toán"; nhà tuyển dụng chuyển khoản qua
 *   mã QR của cổng thanh toán, tiền về thì tin hiển thị.
 * - Mở khóa xem hồ sơ: mỗi ngày xem tối đa 5 hồ sơ ở mục Tìm ứng viên; trả 10.000 đ thì xem không giới hạn 24 giờ.
 *
 * Hệ thống biết tiền đã về bằng hai đường, đường nào tới trước cũng được:
 * - Web hỏi trạng thái định kỳ khi đang mở mã QR (check), dịch vụ hỏi lại cổng thanh toán.
 * - Cổng thanh toán gọi về (webhook) khi máy chủ có địa chỉ công khai.
 * Cả hai đều hỏi lại cổng thanh toán rồi mới ghi nhận, không tin dữ liệu do bên gọi gửi lên.
 *
 * Tiền về thì phát sự kiện payment.paid lên Kafka: recruitment-service nhận và cho tin hiển thị,
 * notification-service báo cho nhà tuyển dụng. Dịch vụ này không sửa trực tiếp dữ liệu của dịch vụ khác.
 * Nếu sự kiện đó mất trên đường thì lần bấm Thanh toán tiếp theo phát lại, không tạo mã mới.
 */
@Service
public class PaymentService {

    private static final Logger log = LoggerFactory.getLogger(PaymentService.class);

    /** Mã QR có hiệu lực 15 phút */
    private static final Duration LINK_TTL = Duration.ofMinutes(15);
    /** Thời hạn gói mở khóa xem hồ sơ, trùng với CandidatePasses.LENGTH bên recruitment-service */
    private static final Duration PASS_LENGTH = Duration.ofHours(24);

    private final PaymentRepository payments;
    private final RecruitmentClient recruitment;
    private final PaymentGateway gateway;
    private final EventPublisher events;
    private final JdbcTemplate jdbc;
    private final String webUrl;

    public PaymentService(PaymentRepository payments, RecruitmentClient recruitment, PaymentGateway gateway,
                          EventPublisher events, JdbcTemplate jdbc, @Value("${app.web-url}") String webUrl) {
        this.payments = payments;
        this.recruitment = recruitment;
        this.gateway = gateway;
        this.events = events;
        this.jdbc = jdbc;
        this.webUrl = webUrl;
    }

    /**
     * Kết quả khi bỏ các mã đang chờ của một tin.
     *
     * @param paid   true nếu tiền đã về (vừa hỏi lại cổng thanh toán lần cuối, hoặc đã ghi nhận từ trước)
     * @param paidAt thời điểm ghi nhận tiền về
     */
    public record PendingResult(boolean paid, Instant paidAt) {
    }

    /**
     * Lấy mã thanh toán cho một tin đang chờ thanh toán. Còn mã cũ dùng được thì trả lại mã đó,
     * không tạo thêm; mã cũ sắp hết hạn thì hủy rồi tạo mã mới.
     */
    @Transactional
    public PaymentInfo start(Long companyId, Long jobId) {
        // Khóa theo mã tin (khóa tư vấn của PostgreSQL, tự nhả khi transaction kết thúc) để hai lần bấm
        // "Thanh toán" cùng lúc không tạo hai mã
        lockJob(jobId);
        JobBilling job = recruitment.job(jobId);
        if (!job.companyId().equals(companyId)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy tin tuyển dụng.");
        }
        Instant now = Instant.now();

        // Đã trả tiền mà tin vẫn "chờ thanh toán": sự kiện payment.paid mất trên đường (Kafka ngừng, bên nhận lỗi).
        // Phát lại để recruitment-service cho tin hiển thị, không tạo mã mới kẻo trả tiền hai lần
        if ("awaiting_payment".equals(job.status())) {
            Optional<Payment> paid = payments.findByJobIdAndStatus(jobId, PaymentStatus.paid).stream().findFirst();
            if (paid.isPresent()) {
                republish(paid.get());
                return PaymentInfo.from(paid.get());
            }
        }

        for (Payment old : payments.findByJobIdAndStatus(jobId, PaymentStatus.pending)) {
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

        if (!"awaiting_payment".equals(job.status())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Tin này không ở trạng thái chờ thanh toán.");
        }
        if (job.deadline().isBefore(LocalDate.now())) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "Tin đã quá hạn nộp hồ sơ nên không thanh toán được. Vui lòng đăng tin mới.");
        }

        int amount = job.price();
        // Mã đơn phải duy nhất trên cả tài khoản cổng thanh toán: lấy theo thời gian, thêm 2 số ngẫu nhiên
        long orderCode = now.toEpochMilli() * 100 + ThreadLocalRandom.current().nextInt(100);
        // Nội dung chuyển khoản: ngắn, không dấu, không ký tự đặc biệt (ngân hàng giới hạn độ dài)
        String description = "VSV" + job.id();
        Instant expiresAt = now.plus(LINK_TTL);

        Payment payment = payments.save(new Payment(job.id(), job.title(), job.companyId(), job.companyName(),
                JobTier.valueOf(job.tier()), amount, orderCode, description, expiresAt, now));
        String back = webUrl + "/employer/jobs?payment=" + payment.getId();
        payment.attachLink(gateway.createLink(orderCode, amount, description, back, back, expiresAt));
        return PaymentInfo.from(payment);
    }

    /**
     * Lấy mã thanh toán để mở khóa xem hồ sơ ứng viên 24 giờ. Còn mã cũ dùng được thì trả lại mã đó.
     * Đang có gói còn hạn thì không mua thêm.
     */
    @Transactional
    public PaymentInfo startCandidatePass(Long companyId) {
        // Khóa riêng cho mỗi nhà tuyển dụng (cộng một số lớn để không trùng khóa theo mã tin)
        lockJob(1_000_000_000_000L + companyId);
        PassBilling billing = recruitment.candidatePass(companyId);
        if (!billing.verified()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Doanh nghiệp cần được xác minh trước.", "COMPANY_NOT_VERIFIED");
        }
        Instant now = Instant.now();
        List<Payment> pending = payments.findByCompanyIdAndKindAndStatus(companyId, Payment.Kind.candidate_pass,
                PaymentStatus.pending);
        // Đang còn gói: không bán thêm, bỏ luôn các mã cũ còn chờ để không ai trả tiền hai lần
        if (billing.activeUntil() != null) {
            for (Payment old : pending) {
                retire(old);
            }
            throw new ApiException(HttpStatus.BAD_REQUEST, "Bạn đang được xem không giới hạn hồ sơ, chưa cần thanh toán thêm.",
                    "PASS_ACTIVE");
        }
        // Đã trả tiền trong 24 giờ qua mà chưa có gói: sự kiện payment.paid mất trên đường. Phát lại, không bán thêm
        List<Payment> unrecorded = payments
                .findByCompanyIdAndKindAndStatus(companyId, Payment.Kind.candidate_pass, PaymentStatus.paid).stream()
                .filter(p -> p.getPaidAt().isAfter(now.minus(PASS_LENGTH)))
                .toList();
        if (!unrecorded.isEmpty()) {
            unrecorded.forEach(this::republish);
            return PaymentInfo.from(unrecorded.get(0));
        }
        for (Payment old : pending) {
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
        long orderCode = now.toEpochMilli() * 100 + ThreadLocalRandom.current().nextInt(100);
        String description = "VSVHS" + companyId;
        Instant expiresAt = now.plus(LINK_TTL);
        Payment payment = payments.save(Payment.candidatePass(companyId, billing.companyName(), billing.price(),
                orderCode, description, expiresAt, now));
        String back = webUrl + "/employer/candidates?payment=" + payment.getId();
        payment.attachLink(gateway.createLink(orderCode, billing.price(), description, back, back, expiresAt));
        return PaymentInfo.from(payment);
    }

    /**
     * Bỏ các mã thanh toán đang chờ của một tin. recruitment-service gọi (REST nội bộ) khi nhà tuyển dụng sửa
     * hoặc đóng tin đang chờ thanh toán (tin phải duyệt lại, loại tin và số tiền có thể đổi). Trước khi bỏ có hỏi
     * cổng thanh toán lần cuối: nếu tiền vừa về thì ghi nhận và báo lại cho bên gọi, để bên gọi xử lý tin
     * như tin đã thanh toán.
     */
    @Transactional
    public PendingResult closePending(Long jobId) {
        lockJob(jobId);
        for (Payment p : payments.findByJobIdAndStatus(jobId, PaymentStatus.pending)) {
            try {
                retire(p);
            } catch (ApiException e) {
                // Không hỏi được cổng thanh toán (mất mạng, chưa cấu hình): vẫn bỏ mã, mã tự hết hạn sau 15 phút
                log.warn("Không kiểm tra được mã thanh toán {} trước khi bỏ: {}", p.getId(), e.getMessage());
                p.close(PaymentStatus.cancelled);
            }
        }
        return payments.findByJobIdAndStatus(jobId, PaymentStatus.paid).stream().findFirst()
                .map(p -> new PendingResult(true, p.getPaidAt()))
                .orElse(new PendingResult(false, null));
    }

    /**
     * Cho trang Tổng quan của quản trị viên: số giao dịch đã thanh toán, tổng doanh thu, rồi số giao dịch và doanh thu
     * riêng của gói mở khóa xem hồ sơ (phần còn lại là phí đăng tin).
     */
    @Transactional(readOnly = true)
    public long[] paidSummary() {
        return new long[] {payments.countByStatus(PaymentStatus.paid), payments.sumAmountByStatus(PaymentStatus.paid),
                payments.countByKindAndStatus(Payment.Kind.candidate_pass, PaymentStatus.paid),
                payments.sumAmountByKindAndStatus(Payment.Kind.candidate_pass, PaymentStatus.paid)};
    }

    /** Khóa theo mã tin trong transaction hiện tại (pg_advisory_xact_lock), tự nhả khi transaction kết thúc. */
    private void lockJob(Long jobId) {
        jdbc.query("select pg_advisory_xact_lock(?)", rs -> { }, jobId);
    }

    // ---------------------------------------------------------------- lịch sử giao dịch

    /** Lịch sử thanh toán của một nhà tuyển dụng, mới nhất trước. */
    @Transactional
    public List<PaymentRow> history(Long companyId) {
        List<Payment> list = payments.findByCompanyIdOrderByCreatedAtDesc(companyId);
        settleExpired(list);
        return list.stream().map(PaymentRow::from).toList();
    }

    /** Giao dịch của mọi nhà tuyển dụng cho quản trị viên (300 giao dịch gần nhất), lọc theo trạng thái nếu có. */
    @Transactional
    public PaymentList all(PaymentStatus status) {
        // Chốt các giao dịch quá hạn trước khi lọc, để giao dịch vừa chuyển sang "hết hạn" nằm đúng tab
        settleExpired(payments.findTop300ByStatusOrderByCreatedAtDesc(PaymentStatus.pending));
        List<Payment> list = status == null
                ? payments.findTop300ByOrderByCreatedAtDesc()
                : payments.findTop300ByStatusOrderByCreatedAtDesc(status);
        return new PaymentList(list.stream().map(PaymentRow::from).toList(),
                payments.sumAmountByStatus(PaymentStatus.paid), payments.countByStatus(PaymentStatus.paid), payments.count(),
                payments.sumAmountByKindAndStatus(Payment.Kind.candidate_pass, PaymentStatus.paid),
                payments.countByKindAndStatus(Payment.Kind.candidate_pass, PaymentStatus.paid));
    }

    /**
     * Giao dịch còn ghi "đang chờ" nhưng mã đã quá hạn (người dùng tắt trang giữa chừng nên không ai hỏi lại):
     * hỏi cổng thanh toán một lần để chốt là đã trả hay hết hạn. Mỗi lần gọi chốt tối đa 5 giao dịch, để một trang
     * lịch sử không kéo theo quá nhiều lời gọi ra ngoài; cổng thanh toán không trả lời thì để lần sau.
     */
    private void settleExpired(List<Payment> list) {
        Instant now = Instant.now();
        list.stream()
                .filter(p -> p.isPending() && p.getExpiresAt().isBefore(now))
                .limit(5)
                .forEach(p -> {
                    try {
                        sync(p);
                        // Cổng thanh toán vẫn báo "đang chờ" dù đã quá hạn từ lâu: coi là hết hạn
                        if (p.isPending() && p.getExpiresAt().isBefore(now.minus(Duration.ofMinutes(10)))) {
                            p.close(PaymentStatus.expired);
                        }
                    } catch (ApiException e) {
                        log.warn("Chưa chốt được giao dịch quá hạn {}: {}", p.getId(), e.getMessage());
                    }
                });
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

    /**
     * Ghi nhận tiền về, rồi phát sự kiện (chỉ phát sau khi transaction ghi database thành công):
     * payment.paid để recruitment-service cho tin hiển thị, và yêu cầu thông báo cho nhà tuyển dụng.
     */
    private void confirm(Payment payment) {
        Instant now = Instant.now();
        payment.markPaid(now);
        log.info("Đã nhận {} đ ({}, tin {}, giao dịch {})", payment.getAmount(), payment.getKind(), payment.getJobId(),
                payment.getId());
        publishPaid(payment);
        NotificationEvent note = payment.isCandidatePass()
                ? new NotificationEvent("PaymentSucceeded", payment.getCompanyId(), false, "payment_success",
                        "Đã mở khóa xem hồ sơ ứng viên", "Bạn được xem không giới hạn hồ sơ ứng viên trong 24 giờ.",
                        "/employer/candidates")
                : new NotificationEvent("PaymentSucceeded", payment.getCompanyId(), false, "payment_success",
                        "Thanh toán thành công", "\"" + payment.getJobTitle() + "\" đang hiển thị công khai.",
                        "/jobs/" + payment.getJobId());
        events.publish(Topics.NOTIFICATION_REQUESTED, String.valueOf(payment.getCompanyId()), note);
    }

    /** Phát lại sự kiện của một giao dịch đã trả. Bên nhận bỏ qua sự kiện trùng nên phát bao nhiêu lần cũng an toàn. */
    private void republish(Payment payment) {
        log.warn("Giao dịch {} đã trả nhưng bên nhận chưa ghi nhận, phát lại sự kiện", payment.getId());
        publishPaid(payment);
    }

    private void publishPaid(Payment payment) {
        String key = payment.isCandidatePass() ? "company-" + payment.getCompanyId() : String.valueOf(payment.getJobId());
        events.publish(Topics.PAYMENT_PAID, key, new PaymentEvent(payment.getId(), payment.getJobId(),
                payment.getCompanyId(), payment.getAmount(), payment.getPaidAt(), payment.getKind().name()));
    }
}
