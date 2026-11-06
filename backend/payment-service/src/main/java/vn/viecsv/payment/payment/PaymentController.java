package vn.viecsv.payment.payment;

import java.util.List;
import java.util.Map;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vn.viecsv.payment.payment.Payment.PaymentStatus;
import vn.viecsv.payment.payment.PaymentDtos.PaymentInfo;
import vn.viecsv.payment.payment.PaymentDtos.PaymentList;
import vn.viecsv.payment.payment.PaymentDtos.PaymentRow;

/**
 * API thanh toán phí đăng tin. Các API /employer/** chỉ nhà tuyển dụng gọi được, /admin/** chỉ quản trị viên;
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

    /** Lấy mã QR thanh toán để mở khóa xem hồ sơ ứng viên không giới hạn trong 24 giờ. */
    @PostMapping("/employer/candidate-pass/payment")
    public PaymentInfo startCandidatePass(@AuthenticationPrincipal Jwt jwt) {
        return service.startCandidatePass(Long.valueOf(jwt.getSubject()));
    }

    /** Lịch sử thanh toán của nhà tuyển dụng đang đăng nhập. */
    @GetMapping("/employer/payments")
    public List<PaymentRow> history(@AuthenticationPrincipal Jwt jwt) {
        return service.history(Long.valueOf(jwt.getSubject()));
    }

    /** Quản trị viên xem giao dịch của mọi nhà tuyển dụng; status bỏ trống là mọi trạng thái. */
    @GetMapping("/admin/payments")
    public PaymentList all(@RequestParam(required = false) PaymentStatus status) {
        return service.all(status);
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
