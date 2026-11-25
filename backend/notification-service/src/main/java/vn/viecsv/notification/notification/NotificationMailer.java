package vn.viecsv.notification.notification;

import java.time.Duration;
import java.time.Instant;
import java.util.Set;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.util.HtmlUtils;
import vn.viecsv.common.mail.EmailHtml;
import vn.viecsv.notification.mail.EmailSender;
import vn.viecsv.notification.user.User;
import vn.viecsv.notification.user.UserRepository;
import vn.viecsv.notification.user.UserRole;

/**
 * Gửi thêm email cho những thông báo quan trọng, để người dùng không phải mở web mới biết
 * (ví dụ sinh viên được nhận việc, nhà tuyển dụng có ứng viên mới, tin được duyệt).
 *
 * - Chỉ các loại trong IMPORTANT mới gửi email; các loại còn lại chỉ hiện ở cái chuông.
 * - Người dùng tắt được trong cái chuông (bảng email_settings); quản trị viên không nhận email.
 * - Sự kiện cũ được Kafka phát lại (dịch vụ vừa bật lại, đọc lại topic) thì không gửi email nữa,
 *   tránh một việc xảy ra hôm qua mà hôm nay mới nhận thư.
 * - Gửi email lỗi thì chỉ ghi log: thông báo ở cái chuông vẫn có, và không để Kafka giao lại sự kiện
 *   (giao lại sẽ tạo trùng thông báo).
 */
@Component
public class NotificationMailer {

    private static final Logger log = LoggerFactory.getLogger(NotificationMailer.class);

    /** Các loại thông báo có gửi email: kết quả ứng tuyển (được nhận, chưa phù hợp), việc cần người dùng làm tiếp, kết quả kiểm duyệt, tin chờ thanh toán, tài khoản bị khóa hoặc mở khóa. Nhà tuyển dụng xem hồ sơ (candidate_viewed, application_viewed) chỉ báo ở cái chuông, không gửi email. */
    static final Set<String> IMPORTANT = Set.of(
            // sinh viên
            "application_accepted", "application_rejected", "job_invited",
            // nhà tuyển dụng (hồ sơ mới và thanh toán thành công chỉ báo ở cái chuông)
            "job_approved", "job_rejected", "job_awaiting_payment", "job_removed",
            "company_verified", "company_rejected",
            // cả hai
            "account_locked", "account_unlocked", "work_confirmed", "work_done");

    /**
     * Thông báo về chính tài khoản (bị khóa) vẫn gửi email dù người dùng đã tắt "gửi email khi có việc quan trọng",
     * vì họ cần biết để giải trình. Các loại còn lại tôn trọng cài đặt của người dùng.
     */
    static final Set<String> ALWAYS = Set.of("account_locked");

    /** Sự kiện xảy ra lâu hơn khoảng này thì coi là sự kiện cũ được phát lại, không gửi email */
    private static final Duration FRESH = Duration.ofMinutes(10);

    private final EmailSender emailSender;
    private final UserRepository users;
    private final EmailSettingRepository settings;
    private final String webUrl;

    public NotificationMailer(EmailSender emailSender, UserRepository users, EmailSettingRepository settings,
                              @Value("${app.web-url}") String webUrl) {
        this.emailSender = emailSender;
        this.users = users;
        this.settings = settings;
        this.webUrl = webUrl;
    }

    /** occurredAt: thời điểm sự kiện được phát lên Kafka. */
    @Transactional(readOnly = true)
    public void mail(Long userId, String type, String title, String body, String link, Instant occurredAt) {
        if (userId == null || !IMPORTANT.contains(type)) {
            return;
        }
        if (occurredAt.isBefore(Instant.now().minus(FRESH))) {
            log.info("Bỏ qua email cho thông báo cũ được phát lại: {} tới người dùng {}", type, userId);
            return;
        }
        User user = users.findById(userId).orElse(null);
        if (user == null || user.getRole() == UserRole.admin || (!isEnabled(userId) && !ALWAYS.contains(type))) {
            return;
        }
        String url = link == null ? webUrl : webUrl + link;
        try {
            emailSender.send(user.getEmail(), title, html(title, body, url), body + "\n\nXem trên ViệcSV: " + url);
            log.info("Đã gửi email thông báo \"{}\" tới người dùng {}", type, userId);
        } catch (RuntimeException e) {
            log.warn("Không gửi được email thông báo \"{}\" tới người dùng {}: {}", type, userId, e.getMessage());
        }
    }

    /** Chưa từng chỉnh thì mặc định là có nhận email. */
    public boolean isEnabled(Long userId) {
        return settings.findById(userId).map(EmailSetting::isEnabled).orElse(true);
    }

    /**
     * Nội dung email: tiêu đề, nội dung thông báo và một nút mở đúng trang liên quan trên web. Đoạn xem trước là nội
     * dung thông báo, nên ở hộp thư và thông báo trên điện thoại hiện "chủ đề + nội dung", không lặp tên ViệcSV, tiêu đề.
     */
    private static String html(String title, String body, String url) {
        return EmailHtml.preheader(body) + """
                <div style="font-family:Arial,Helvetica,sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#1f2937">
                  <p style="font-size:15px;font-weight:bold;color:#5636c2;margin:0 0 16px">ViệcSV</p>
                  <h1 style="font-size:20px;margin:0 0 12px">%s</h1>
                  <p style="font-size:15px;line-height:1.6;margin:0 0 24px">%s</p>
                  <p style="margin:0 0 8px">
                    <a href="%s" style="display:inline-block;background:#7316d6;color:#ffffff;text-decoration:none;font-weight:bold;padding:10px 20px;border-radius:0">Mở ViệcSV</a>
                  </p>
                  <p style="font-size:12px;color:#6b7280;line-height:1.5;margin:0 0 24px">
                    Trên điện thoại đã cài ứng dụng ViệcSV, nút này mở thẳng trong ứng dụng. Chưa có ứng dụng thì mở bằng trình duyệt, trên máy tính thì mở trang web.
                  </p>
                  <p style="font-size:12px;color:#6b7280;line-height:1.5;margin:0">
                    Không muốn nhận email thông báo? Tắt ở mục thông báo (biểu tượng cái chuông) trên ViệcSV.
                  </p>
                </div>
                """.formatted(HtmlUtils.htmlEscape(title), HtmlUtils.htmlEscape(body), HtmlUtils.htmlEscape(url));
    }
}
