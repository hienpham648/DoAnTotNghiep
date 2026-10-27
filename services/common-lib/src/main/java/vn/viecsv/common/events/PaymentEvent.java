package vn.viecsv.common.events;

import java.time.Instant;

/**
 * Một giao dịch đã được thanh toán (topic payment.paid). payment-service phát khi cổng thanh toán xác nhận tiền về;
 * recruitment-service nhận: phí đăng tin thì cho tin hiển thị công khai, mở khóa xem hồ sơ thì ghi gói 24 giờ.
 * Nhận trùng không sao: giao dịch đã ghi nhận thì bỏ qua.
 *
 * @param paymentId mã giao dịch bên payment-service
 * @param jobId     tin tuyển dụng được trả phí (null với giao dịch mở khóa xem hồ sơ)
 * @param companyId nhà tuyển dụng đã trả
 * @param amount    số tiền (đồng)
 * @param paidAt    thời điểm ghi nhận tiền về
 * @param kind      job_fee (phí đăng tin) hoặc candidate_pass (mở khóa xem hồ sơ 24 giờ); null ở sự kiện cũ là job_fee
 */
public record PaymentEvent(Long paymentId, Long jobId, Long companyId, int amount, Instant paidAt, String kind) {
}
