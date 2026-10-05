package vn.viecsv.recruitment.payment;

import java.util.Map;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.viecsv.recruitment.payment.PaymentDtos.PaymentInfo;

/**
 * API thanh toán phí đăng tin. Hai API đầu chỉ nhà tuyển dụng gọi được;
 * API webhook do cổng thanh toán gọi, không có token (xem SecurityConfig).
 */
@RestController
@RequestMapping("/api")
public class PaymentController {

    private final PaymentService service;

    public PaymentController(PaymentService service) {
        this.service = service;
    }

    /** Lấy mã QR thanh toán cho một tin đang chờ thanh toán. */
    @PostMapping("/employer/jobs/{jobId}/payment")
    public PaymentInfo start(@AuthenticationPrincipal Jwt jwt, @PathVariable Long jobId) {
        return service.start(Long.valueOf(jwt.getSubject()), jobId);
    }

    /** Trạng thái một giao dịch; web gọi định kỳ khi đang mở mã QR. */
    @GetMapping("/employer/payments/{id}")
    public PaymentInfo check(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return service.check(Long.valueOf(jwt.getSubject()), id);
    }

    /**
     * Cổng thanh toán báo tiền về. Luôn trả 200 (kể cả khi bỏ qua thông báo), vì payOS gửi một
     * thông báo thử khi khai báo địa chỉ này và coi mọi mã khác 200 là địa chỉ không dùng được.
     */
    @PostMapping("/payments/payos/webhook")
    public Map<String, Boolean> webhook(@RequestBody String body) {
        service.webhook(body);
        return Map.of("success", true);
    }
}
