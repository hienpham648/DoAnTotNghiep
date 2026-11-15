package vn.viecsv.identity.events;

import org.springframework.stereotype.Component;
import vn.viecsv.common.events.EventPublisher;
import vn.viecsv.common.events.NotificationEvent;
import vn.viecsv.common.events.Topics;

/**
 * Báo cho người dùng một việc vừa xảy ra. identity-service không tự lưu thông báo:
 * nó phát sự kiện lên Kafka, notification-service nhận và tạo thông báo hiện ở cái chuông.
 * Gọi trong transaction của việc đó, nên việc bị hủy (rollback) thì thông báo cũng không được gửi.
 */
@Component
public class Notifications {

    private final EventPublisher publisher;

    public Notifications(EventPublisher publisher) {
        this.publisher = publisher;
    }

    /**
     * @param event tên sự kiện nghiệp vụ, ví dụ AccountLocked, CompanyVerified
     * @param type  loại thông báo, web dùng để chọn biểu tượng
     */
    public void notify(String event, Long userId, String type, String title, String body, String link) {
        publisher.publish(Topics.NOTIFICATION_REQUESTED, String.valueOf(userId),
                new NotificationEvent(event, userId, false, type, title, body, link));
    }

    /** Gửi cho mọi quản trị viên. */
    public void notifyAdmins(String event, String type, String title, String body, String link) {
        publisher.publish(Topics.NOTIFICATION_REQUESTED, "admins",
                new NotificationEvent(event, null, true, type, title, body, link));
    }
}
