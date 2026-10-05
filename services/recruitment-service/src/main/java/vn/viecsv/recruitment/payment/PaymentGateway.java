package vn.viecsv.recruitment.payment;

import java.time.Instant;

/**
 * Cổng thanh toán. Phần nghiệp vụ (PaymentService) chỉ biết interface này; bản hiện tại dùng payOS
 * (PayOsGateway). Muốn đổi sang cổng khác thì viết một lớp khác cài đặt interface này.
 */
public interface PaymentGateway {

    /** Thông tin để người dùng chuyển khoản, do cổng thanh toán trả về khi tạo đơn. */
    record Link(String paymentLinkId, String checkoutUrl, String qrCode, String accountName, String accountNumber) {
    }

    /** Trạng thái của một đơn phía cổng thanh toán. */
    enum GatewayStatus { PENDING, PAID, CANCELLED, EXPIRED }

    /**
     * Tạo đơn thanh toán.
     *
     * @param orderCode   mã đơn, duy nhất trên toàn bộ tài khoản cổng thanh toán
     * @param description nội dung chuyển khoản (ngắn, không dấu)
     */
    Link createLink(long orderCode, int amount, String description, String returnUrl, String cancelUrl, Instant expiresAt);

    /** Hỏi cổng thanh toán trạng thái hiện tại của một đơn. */
    GatewayStatus status(long orderCode);

    /** Hủy một đơn chưa thanh toán, để mã QR cũ không còn dùng được. */
    void cancel(long orderCode);

    /**
     * Kiểm tra chữ ký của thông báo (webhook) cổng thanh toán gửi về và lấy mã đơn.
     *
     * @return mã đơn trong thông báo, hoặc null nếu thông báo không hợp lệ (sai chữ ký, sai định dạng)
     */
    Long verifyWebhook(String body);
}
