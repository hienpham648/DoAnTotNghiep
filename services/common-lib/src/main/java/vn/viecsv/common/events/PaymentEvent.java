package vn.viecsv.common.events;

import java.time.Instant;

/**
 * Phí đăng tin đã được thanh toán (topic payment.paid). payment-service phát khi cổng thanh toán xác nhận tiền về;
 * recruitment-service nhận và cho tin hiển thị công khai. Nhận trùng không sao: tin đã ghi nhận thanh toán thì bỏ qua.
 *
 * @param paymentId mã giao dịch bên payment-service
 * @param jobId     tin tuyển dụng được trả phí
 * @param companyId nhà tuyển dụng đã trả
 * @param amount    số tiền (đồng)
 * @param paidAt    thời điểm ghi nhận tiền về
 */
public record PaymentEvent(Long paymentId, Long jobId, Long companyId, int amount, Instant paidAt) {
}
