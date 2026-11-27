package vn.viecsv.payment.payment;

import java.time.Instant;
import java.util.List;

public final class PaymentDtos {

    private PaymentDtos() {
    }

    /**
     * Một dòng trong lịch sử giao dịch. Tên tin và tên công ty là tên lúc tạo giao dịch.
     *
     * @param description nội dung chuyển khoản
     * @param orderCode   mã đơn bên cổng thanh toán, để đối chiếu với sao kê
     */
    public record PaymentRow(Long id, String kind, Long jobId, String jobTitle, Long companyId, String companyName,
                             String tier, int amount, String status, String description, long orderCode,
                             Instant createdAt, Instant paidAt, Instant expiresAt) {
        public static PaymentRow from(Payment p) {
            return new PaymentRow(p.getId(), p.getKind().name(), p.getJobId(), p.getJobTitle(), p.getCompanyId(),
                    p.getCompanyName(), tierName(p), p.getAmount(), p.getStatus().name(),
                    p.getDescription(), p.getOrderCode(), p.getCreatedAt(), p.getPaidAt(), p.getExpiresAt());
        }
    }

    /** Loại tin của phí đăng tin; giao dịch mở khóa xem hồ sơ không có. */
    static String tierName(Payment p) {
        return p.getTier() == null ? null : p.getTier().name();
    }

    /**
     * Danh sách giao dịch cho quản trị viên, kèm tổng trên mọi giao dịch (không phụ thuộc bộ lọc đang chọn).
     *
     * @param revenue     tổng tiền của các giao dịch đã thanh toán
     * @param passRevenue phần trong đó đến từ gói mở khóa xem hồ sơ (còn lại là phí đăng tin)
     * @param passCount   số giao dịch mở khóa xem hồ sơ đã thanh toán
     */
    public record PaymentList(List<PaymentRow> items, long revenue, long paidCount, long totalCount,
                              long passRevenue, long passCount) {
    }

    /**
     * Một giao dịch, kèm thông tin để web hiện mã QR và hướng dẫn chuyển khoản.
     *
     * @param qrCode      chuỗi mã VietQR, web vẽ thành hình QR
     * @param checkoutUrl trang thanh toán của cổng thanh toán (mở khi không quét được mã)
     * @param description nội dung chuyển khoản
     * @param kind        job_fee (phí đăng tin) hoặc candidate_pass (mở khóa xem hồ sơ 24 giờ)
     */
    public record PaymentInfo(Long id, String kind, Long jobId, String jobTitle, String tier, int amount, String status,
                              String description, String qrCode, String checkoutUrl, String accountName,
                              String accountNumber, Instant expiresAt, Instant paidAt) {
        public static PaymentInfo from(Payment p) {
            return new PaymentInfo(p.getId(), p.getKind().name(), p.getJobId(), p.getJobTitle(), tierName(p),
                    p.getAmount(), p.getStatus().name(), p.getDescription(), p.getQrCode(), p.getCheckoutUrl(),
                    p.getAccountName(), p.getAccountNumber(), p.getExpiresAt(), p.getPaidAt());
        }
    }
}
