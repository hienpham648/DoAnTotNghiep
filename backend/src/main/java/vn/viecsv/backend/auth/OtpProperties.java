package vn.viecsv.backend.auth;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Quy tắc OTP (app.otp.* trong application.yml).
 */
@ConfigurationProperties(prefix = "app.otp")
public record OtpProperties(int expiryMinutes, int resendSeconds, int maxAttempts) {
}
