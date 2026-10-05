package vn.viecsv.common.events;

/**
 * Một việc vừa xảy ra cần báo cho người dùng (topic notification.requested).
 * communication-service nhận và tạo thông báo hiện ở cái chuông.
 *
 * @param event    tên sự kiện nghiệp vụ, ví dụ ApplicationSubmitted, JobApproved, AccountLocked
 * @param userId   người nhận (null khi gửi cho mọi quản trị viên)
 * @param toAdmins true: gửi cho mọi quản trị viên
 * @param type     loại thông báo, web dùng để chọn biểu tượng (new_application, job_approved...)
 * @param link     trang trên web mở khi bấm vào thông báo
 */
public record NotificationEvent(String event, Long userId, boolean toAdmins, String type, String title,
                                String body, String link) {
}
