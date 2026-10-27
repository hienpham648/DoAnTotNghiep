package vn.viecsv.recruitment.notification;

import static java.util.Map.entry;

import java.util.Map;
import org.springframework.stereotype.Service;
import vn.viecsv.common.events.EventPublisher;
import vn.viecsv.common.events.NotificationEvent;
import vn.viecsv.common.events.Topics;

/**
 * Báo cho người dùng một việc vừa xảy ra. recruitment-service không tự lưu thông báo:
 * nó phát sự kiện lên Kafka, notification-service nhận và tạo thông báo hiện ở cái chuông.
 * Gọi trong transaction của việc đó, nên việc bị hủy (rollback) thì sự kiện cũng không được phát.
 */
@Service
public class NotificationService {

    /** Loại thông báo (web dùng để chọn biểu tượng) ứng với tên sự kiện nghiệp vụ. */
    private static final Map<String, String> EVENT_NAMES = Map.ofEntries(
            entry("new_application", "ApplicationSubmitted"),
            entry("application_accepted", "ApplicationStatusChanged"),
            entry("application_rejected", "ApplicationStatusChanged"),
            entry("application_viewed", "ApplicationViewed"),
            entry("application_stage", "ApplicationStageChanged"),
            entry("interview_invited", "InterviewInvited"),
            entry("candidate_viewed", "CandidateViewed"),
            entry("job_invited", "CandidateInvited"),
            entry("job_pending", "JobSubmitted"),
            entry("job_approved", "JobApproved"),
            entry("job_rejected", "JobRejected"),
            entry("job_awaiting_payment", "JobAwaitingPayment"),
            entry("job_reported", "JobReported"),
            entry("job_removed", "JobRemoved"),
            entry("report_resolved", "JobReportResolved"),
            entry("report_dismissed", "JobReportDismissed"),
            entry("feedback_new", "FeedbackSubmitted"),
            entry("feedback_accepted", "FeedbackAccepted"),
            entry("feedback_declined", "FeedbackDeclined"));

    private final EventPublisher publisher;

    public NotificationService(EventPublisher publisher) {
        this.publisher = publisher;
    }

    /** Gửi thông báo cho một người. */
    public void notify(Long userId, String type, String title, String body, String link) {
        publisher.publish(Topics.NOTIFICATION_REQUESTED, String.valueOf(userId),
                new NotificationEvent(EVENT_NAMES.getOrDefault(type, type), userId, false, type, title, body, link));
    }

    /** Gửi cho mọi quản trị viên (ví dụ có tin mới chờ duyệt). */
    public void notifyAdmins(String type, String title, String body, String link) {
        publisher.publish(Topics.NOTIFICATION_REQUESTED, "admins",
                new NotificationEvent(EVENT_NAMES.getOrDefault(type, type), null, true, type, title, body, link));
    }
}
