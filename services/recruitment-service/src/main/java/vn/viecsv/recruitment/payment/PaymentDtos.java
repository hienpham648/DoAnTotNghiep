package vn.viecsv.recruitment.payment;

import java.time.Instant;

public final class PaymentDtos {

    private PaymentDtos() {
    }

    /**
     * Một giao dịch, kèm thông tin để web hiện mã QR và hướng dẫn chuyển khoản.
     * Hàm from(...) phải gọi trong transaction vì đọc tin tuyển dụng (quan hệ lazy).
     *
     * @param qrCode      chuỗi mã VietQR, web vẽ thành hình QR
     * @param checkoutUrl trang thanh toán của cổng thanh toán (mở khi không quét được mã)
     * @param description nội dung chuyển khoản
     */
    public record PaymentInfo(Long id, Long jobId, String jobTitle, String tier, int amount, String status,
                              String description, String qrCode, String checkoutUrl, String accountName,
                              String accountNumber, Instant expiresAt, Instant paidAt) {
        public static PaymentInfo from(Payment p) {
            return new PaymentInfo(p.getId(), p.getJob().getId(), p.getJob().getTitle(), p.getTier().name(),
                    p.getAmount(), p.getStatus().name(), p.getDescription(), p.getQrCode(), p.getCheckoutUrl(),
                    p.getAccountName(), p.getAccountNumber(), p.getExpiresAt(), p.getPaidAt());
        }
    }
}
