package vn.viecsv.common.events;

/**
 * Yêu cầu gửi một email (topic email.requested). communication-service nhận và gửi qua Brevo.
 *
 * @param devSummary dòng tóm tắt in ra log khi chưa cấu hình Brevo (ví dụ: mã OTP), để tiện phát triển
 */
public record EmailEvent(String to, String subject, String html, String devSummary) {
}
