package vn.viecsv.communication.mail;

import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

/**
 * Gửi email qua API của Brevo (https://developers.brevo.com/reference/sendtransacemail).
 * Khi chưa cấu hình API key, không gửi mà in nội dung ra console để tiện phát triển.
 */
@Service
public class EmailSender {

    private static final Logger log = LoggerFactory.getLogger(EmailSender.class);
    private static final String BREVO_URL = "https://api.brevo.com/v3/smtp/email";

    private final MailProperties props;
    private final RestClient restClient = RestClient.create();

    public EmailSender(MailProperties props) {
        this.props = props;
    }

    /**
     * @param devSummary dòng tóm tắt in ra console ở chế độ phát triển (ví dụ: mã OTP)
     */
    public void send(String toEmail, String subject, String html, String devSummary) {
        if (!props.isConfigured()) {
            log.warn("[CHẾ ĐỘ PHÁT TRIỂN] Chưa cấu hình Brevo, không gửi email. Tới: {} | {}", toEmail, devSummary);
            return;
        }
        Map<String, Object> body = Map.of(
                "sender", Map.of("name", props.fromName(), "email", props.fromEmail()),
                "to", List.of(Map.of("email", toEmail)),
                "subject", subject,
                "htmlContent", html);
        try {
            restClient.post()
                    .uri(BREVO_URL)
                    .header("api-key", props.brevoApiKey())
                    .contentType(MediaType.APPLICATION_JSON)
                    .accept(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .toBodilessEntity();
        } catch (RestClientException ex) {
            throw new MailSendException("Gửi email qua Brevo thất bại", ex);
        }
    }
}
