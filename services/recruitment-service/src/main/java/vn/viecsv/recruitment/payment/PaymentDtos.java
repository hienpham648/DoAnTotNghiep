package vn.viecsv.recruitment.payment;

import java.time.Instant;
import java.util.List;

public final class PaymentDtos {

    private PaymentDtos() {
    }

    /**
     * Một dòng trong lịch sử giao dịch. Hàm from(...) phải gọi trong transaction (đọc tin và công ty, quan hệ lazy).
     *
     * @param description nội dung chuyển khoản
     * @param orderCode   mã đơn bên cổng thanh toán, để đối chiếu với sao kê
     */
    public record PaymentRow(Long id, Long jobId, String jobTitle, Long companyId, String companyName, String tier,
                             int amount, String status, String description, long orderCode, Instant createdAt,
                             Instant paidAt, Instant expiresAt) {
        public static PaymentRow from(Payment p) {
            return new PaymentRow(p.getId(), p.getJob().getId(), p.getJob().getTitle(), p.getCompanyId(),
                    p.getJob().getCompany().getCompanyName(), p.getTier().name(), p.getAmount(), p.getStatus().name(),
                    p.getDescription(), p.getOrderCode(), p.getCreatedAt(), p.getPaidAt(), p.getExpiresAt());
        }
    }

    /**
     * Danh sách giao dịch cho quản trị viên, kèm tổng trên mọi giao dịch (không phụ thuộc bộ lọc đang chọn).
     *
     * @param revenue tổng tiền của các giao dịch đã thanh toán
     */
    public record PaymentList(List<PaymentRow> items, long revenue, long paidCount, long totalCount) {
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
