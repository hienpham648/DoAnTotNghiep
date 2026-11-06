package vn.viecsv.moderation;

import static java.util.Map.entry;

import java.util.Map;
import org.springframework.stereotype.Component;
import vn.viecsv.common.events.EventPublisher;
import vn.viecsv.common.events.NotificationEvent;
import vn.viecsv.common.events.Topics;

/**
 * Báo cho người dùng một việc vừa xảy ra. moderation-service không tự lưu thông báo: nó phát sự kiện
 * notification.requested lên Kafka, notification-service nhận và tạo thông báo ở cái chuông.
 * Gọi trong transaction của việc đó, nên việc bị hủy (rollback) thì sự kiện cũng không được phát.
 */
@Component
public class Notifications {

    /** Loại thông báo (web dùng để chọn biểu tượng) ứng với tên sự kiện nghiệp vụ. */
    private static final Map<String, String> EVENT_NAMES = Map.ofEntries(
            entry("job_reported", "JobReported"),
            entry("report_resolved", "JobReportResolved"),
            entry("report_dismissed", "JobReportDismissed"),
            entry("feedback_new", "FeedbackSubmitted"),
            entry("feedback_accepted", "FeedbackAccepted"),
            entry("feedback_declined", "FeedbackDeclined"));

    private final EventPublisher publisher;

    public Notifications(EventPublisher publisher) {
        this.publisher = publisher;
    }

    public void notify(Long userId, String type, String title, String body, String link) {
        publisher.publish(Topics.NOTIFICATION_REQUESTED, String.valueOf(userId),
                new NotificationEvent(EVENT_NAMES.getOrDefault(type, type), userId, false, type, title, body, link));
    }

    public void notifyAdmins(String type, String title, String body, String link) {
        publisher.publish(Topics.NOTIFICATION_REQUESTED, "admins",
                new NotificationEvent(EVENT_NAMES.getOrDefault(type, type), null, true, type, title, body, link));
    }
}
