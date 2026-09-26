package vn.viecsv.backend.config;

import java.nio.charset.StandardCharsets;
import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.stereotype.Component;
import vn.viecsv.backend.auth.JwtProperties;

/**
 * Khóa bí mật ký JWT (HMAC-SHA256), đọc từ app.jwt.secret. Dùng chung cho access token và vé đổi mật khẩu.
 */
@Component
public class JwtKeys {

    private final SecretKey key;

    public JwtKeys(JwtProperties props) {
        String secret = props.secret();
        if (secret == null || secret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalStateException(
                    "Thiếu hoặc quá ngắn app.jwt.secret (cần tối thiểu 32 ký tự). Điền vào backend/local.properties.");
        }
        this.key = new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256");
    }

    public SecretKey key() {
        return key;
    }
}
