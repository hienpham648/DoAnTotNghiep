package vn.viecsv.recruitment.employer;

import java.time.Duration;
import java.time.Instant;
import java.util.Set;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.util.HtmlUtils;
import vn.viecsv.common.mail.EmailHtml;
import vn.viecsv.common.ApiException;
import vn.viecsv.common.events.EmailEvent;
import vn.viecsv.common.events.EventPublisher;
import vn.viecsv.common.events.Topics;
import vn.viecsv.recruitment.job.Application;
import vn.viecsv.recruitment.job.ApplicationRepository;
import vn.viecsv.recruitment.job.JobEnums.ApplicationStatus;
import vn.viecsv.recruitment.notification.NotificationService;
import vn.viecsv.recruitment.user.Company;

/**
 * Nhà tuyển dụng gắn trạng thái cho hồ sơ và mời phỏng vấn, làm theo cách của TopCV:
 * - Trạng thái của hồ sơ đang chờ: "đã xem xét", "đã phỏng vấn"; đã tuyển dụng / đã từ chối dùng nút Nhận / Từ chối.
 *   Mỗi lần đổi trạng thái sinh viên được báo ở cái chuông.
 * - Lời mời phỏng vấn là một email nhà tuyển dụng tự soạn (giờ, địa điểm, cần mang gì...). ViệcSV gửi thư tới email
 *   của sinh viên kèm thông tin liên hệ của công ty; hai bên trao đổi tiếp qua email, điện thoại hoặc tin nhắn.
 *   Không hẹn lịch trên trang.
 */
@Service
public class ApplicationStageService {

    private static final Set<String> STAGES = Set.of("reviewed", "interviewed");
    /** Mỗi đơn gửi lời mời cách nhau tối thiểu 10 phút, tránh bấm gửi nhiều lần */
    private static final Duration INVITE_GAP = Duration.ofMinutes(10);

    /** Trạng thái hiện tại của hồ sơ sau khi cập nhật, để web hiện lại ngay. */
    public record Progress(String stage, Instant stageAt, Instant interviewInvitedAt) {
        static Progress of(Application a) {
            return new Progress(a.getStage(), a.getStageAt(), a.getInterviewInvitedAt());
        }
    }

    public record StageRequest(String stage) {
    }

    /** subject: tiêu đề thư; content: nội dung nhà tuyển dụng tự viết. */
    public record InviteRequest(String subject, String content) {
    }

    private final ApplicationRepository applications;
    private final NotificationService notifications;
    private final EventPublisher events;
    private final String webUrl;

    public ApplicationStageService(ApplicationRepository applications, NotificationService notifications,
                                   EventPublisher events, @Value("${app.web-url}") String webUrl) {
        this.webUrl = webUrl;
        this.applications = applications;
        this.notifications = notifications;
        this.events = events;
    }

    @Transactional
    public Progress changeStage(Long companyId, Long applicationId, StageRequest req) {
        Application a = pending(companyId, applicationId);
        String stage = req == null ? null : req.stage();
        if (stage == null || !STAGES.contains(stage)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Trạng thái không hợp lệ.");
        }
        if (stage.equals(a.getStage())) {
            return Progress.of(a);
        }
        a.changeStage(stage, Instant.now());
        String company = a.getJob().getCompany().getCompanyName();
        String title = a.getJob().getTitle();
        if ("reviewed".equals(stage)) {
            notifications.notify(a.getStudent().getUserId(), "application_stage", "Hồ sơ của bạn đã được xem xét",
                    company + " đã xem xét hồ sơ ứng tuyển vị trí \"" + title + "\". Kết quả sẽ được báo cho bạn.",
                    "/student/applications");
        } else {
            notifications.notify(a.getStudent().getUserId(), "application_stage", "Hồ sơ chuyển sang \"Đã phỏng vấn\"",
                    company + " đã cập nhật hồ sơ vị trí \"" + title + "\" sang Đã phỏng vấn. Kết quả sẽ được báo cho bạn.",
                    "/student/applications");
        }
        return Progress.of(a);
    }

    @Transactional
    public Progress invite(Long companyId, Long applicationId, InviteRequest req) {
        Application a = pending(companyId, applicationId);
        String subject = req == null ? null : trim(req.subject());
        String content = req == null ? null : trim(req.content());
        if (subject == null || subject.length() < 5 || subject.length() > 150) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Tiêu đề thư từ 5 đến 150 ký tự.");
        }
        if (content == null || content.length() < 20 || content.length() > 3000) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "Nội dung thư từ 20 đến 3000 ký tự (ghi rõ thời gian, địa điểm hoặc cách phỏng vấn).");
        }
        Instant now = Instant.now();
        if (a.getInterviewInvitedAt() != null && a.getInterviewInvitedAt().isAfter(now.minus(INVITE_GAP))) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS,
                    "Bạn vừa gửi lời mời cho ứng viên này. Vui lòng chờ ít phút rồi gửi lại nếu cần.");
        }
        String email = a.getStudent().getEmail();
        if (email == null || email.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Ứng viên chưa có email để nhận thư.");
        }
        Company company = a.getJob().getCompany();
        events.publish(Topics.EMAIL_REQUESTED, email, new EmailEvent(email, subject,
                html(company, a.getJob().getTitle(), a.getStudent().getFullName(), subject, content, webUrl + "/student/applications"),
                content + "\n\n" + company.getCompanyName() + " mời bạn phỏng vấn vị trí \"" + a.getJob().getTitle()
                        + "\". Hãy trả lời trực tiếp nhà tuyển dụng."));
        a.markInterviewInvited(now);
        notifications.notify(a.getStudent().getUserId(), "interview_invited", "Bạn có lời mời phỏng vấn",
                company.getCompanyName() + " đã gửi lời mời phỏng vấn vị trí \"" + a.getJob().getTitle()
                        + "\" tới email " + email + ". Hãy kiểm tra hộp thư (cả mục Thư rác) và trả lời nhà tuyển dụng.",
                "/student/applications");
        return Progress.of(a);
    }

    // ----------------------------------------------------------------

    private Application pending(Long companyId, Long applicationId) {
        Application a = applications.findById(applicationId)
                .filter(x -> x.getJob().getCompany().getUserId().equals(companyId))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy đơn ứng tuyển."));
        if (a.getStatus() != ApplicationStatus.pending) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Hồ sơ này đã có kết quả.");
        }
        return a;
    }

    /** Thư mời phỏng vấn: nội dung nhà tuyển dụng viết, kèm cách liên hệ công ty để ứng viên trả lời. */
    private static String html(Company c, String jobTitle, String studentName, String subject, String content, String url) {
        String body = HtmlUtils.htmlEscape(content).replace("\n", "<br>");
        StringBuilder contact = new StringBuilder();
        if (c.getContactName() != null) contact.append("Người liên hệ: ").append(HtmlUtils.htmlEscape(c.getContactName())).append("<br>");
        if (c.getPhone() != null) contact.append("Điện thoại: ").append(HtmlUtils.htmlEscape(c.getPhone())).append("<br>");
        String mail = c.getContactEmail() != null ? c.getContactEmail() : c.getEmail();
        if (mail != null) contact.append("Email: ").append(HtmlUtils.htmlEscape(mail)).append("<br>");
        if (c.getAddress() != null) contact.append("Địa chỉ: ").append(HtmlUtils.htmlEscape(c.getAddress())).append("<br>");
        // Đoạn xem trước: ai mời, vị trí nào (chủ đề do nhà tuyển dụng tự đặt nên có thể đã ghi điều này)
        return EmailHtml.preheader(c.getCompanyName() + " mời bạn phỏng vấn vị trí \"" + jobTitle + "\".") + """
                <div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#1f2937">
                  <p style="font-size:15px;font-weight:bold;color:#5636c2;margin:0 0 16px">ViệcSV</p>
                  <h1 style="font-size:20px;margin:0 0 8px">%s</h1>
                  <p style="font-size:14px;color:#6b7280;margin:0 0 20px">%s mời %s phỏng vấn vị trí "%s"</p>
                  <div style="font-size:15px;line-height:1.6;margin:0 0 20px">%s</div>
                  <div style="font-size:14px;line-height:1.6;background:#f3f4f6;border-radius:8px;padding:12px 16px;margin:0 0 20px">
                    <b>Liên hệ %s</b><br>%s
                  </div>
                  <p style="margin:0 0 8px">
                    <a href="%s" style="display:inline-block;background:#7316d6;color:#ffffff;text-decoration:none;font-weight:bold;padding:10px 20px;border-radius:0">Mở ViệcSV</a>
                  </p>
                  <p style="font-size:12px;color:#6b7280;line-height:1.5;margin:0 0 20px">
                    Trên điện thoại đã cài ứng dụng ViệcSV, nút này mở thẳng trong ứng dụng. Chưa có ứng dụng thì mở bằng trình duyệt, trên máy tính thì mở trang web.
                  </p>
                  <p style="font-size:12px;color:#6b7280;line-height:1.5;margin:0">
                    Thư được ViệcSV gửi thay mặt nhà tuyển dụng. Hãy trả lời trực tiếp nhà tuyển dụng qua số điện thoại,
                    email ở trên hoặc nhắn tin trên ViệcSV. ViệcSV không bao giờ yêu cầu bạn đóng phí để được phỏng vấn.
                  </p>
                </div>
                """.formatted(HtmlUtils.htmlEscape(subject), HtmlUtils.htmlEscape(c.getCompanyName()),
                HtmlUtils.htmlEscape(studentName), HtmlUtils.htmlEscape(jobTitle), body,
                HtmlUtils.htmlEscape(c.getCompanyName()), contact, HtmlUtils.htmlEscape(url));
    }

    private static String trim(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
