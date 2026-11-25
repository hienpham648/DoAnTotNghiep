package vn.viecsv.common.events;

import java.time.Instant;

/**
 * Một lần làm việc đã hoàn thành (topic review.work_done): hai bên đã xác nhận làm xong, hoặc một bên xác nhận và bên kia
 * quá hạn nên tự coi như đã xác nhận. review-service phát; recruitment-service nhận và đánh dấu đơn ứng tuyển là đã hoàn thành.
 * Nhận trùng không sao: đơn đã đánh dấu rồi thì bỏ qua.
 *
 * @param applicationId mã đơn ứng tuyển của lần làm việc
 * @param doneAt        lúc hoàn thành
 */
public record WorkDoneEvent(Long applicationId, Instant doneAt) {
}
