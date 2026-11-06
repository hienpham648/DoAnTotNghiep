package vn.viecsv.common.events;

import java.time.Instant;

/**
 * Một lần làm việc mới bắt đầu (topic recruitment.work): nhà tuyển dụng vừa nhận một hồ sơ ứng tuyển.
 * recruitment-service phát; review-service nhận và ghi lại để sau này nhà tuyển dụng đánh giá sinh viên.
 * Nhận trùng không sao: review-service đã có lần làm việc của đơn đó thì bỏ qua.
 *
 * @param applicationId mã đơn ứng tuyển được nhận
 * @param companyName   tên công ty lúc nhận (dùng khi review-service chưa có bản sao công ty này)
 * @param studentName   tên sinh viên lúc nhận (như trên)
 * @param context       tên tin tuyển dụng
 * @param since         lúc nhận hồ sơ
 */
public record WorkEvent(Long applicationId, Long companyId, String companyName, Long studentId, String studentName,
                        String context, Instant since) {
}
