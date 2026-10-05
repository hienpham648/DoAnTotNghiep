package vn.viecsv.communication.mail;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Cấu hình gửi email (app.mail.* trong application.yml / local.properties).
 */
@ConfigurationProperties(prefix = "app.mail")
public record MailProperties(String brevoApiKey, String fromEmail, String fromName) {

    /** Chưa cấu hình Brevo thì chạy chế độ phát triển: in email ra console. */
    public boolean isConfigured() {
        return brevoApiKey != null && !brevoApiKey.isBlank() && fromEmail != null && !fromEmail.isBlank();
    }
}
