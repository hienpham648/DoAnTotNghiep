package vn.viecsv.identity.mail;

import org.springframework.stereotype.Service;
import vn.viecsv.common.events.EmailEvent;
import vn.viecsv.common.events.EventPublisher;
import vn.viecsv.common.events.Topics;

/**
 * Gửi email. identity-service không tự gọi Brevo: nó phát sự kiện yêu cầu gửi email lên Kafka,
 * communication-service nhận và gửi. Nhờ vậy Brevo chậm hay lỗi không làm chậm việc đăng ký,
 * và email không mất khi communication-service tạm ngừng (sự kiện chờ trong Kafka).
 */
@Service
public class EmailSender {

    private final EventPublisher publisher;

    public EmailSender(EventPublisher publisher) {
        this.publisher = publisher;
    }

    /**
     * @param devSummary dòng tóm tắt in ra log khi chưa cấu hình Brevo (ví dụ: mã OTP)
     */
    public void send(String toEmail, String subject, String html, String devSummary) {
        publisher.publish(Topics.EMAIL_REQUESTED, toEmail, new EmailEvent(toEmail, subject, html, devSummary));
    }
}
