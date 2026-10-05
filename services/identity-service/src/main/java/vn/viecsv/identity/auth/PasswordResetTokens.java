package vn.viecsv.identity.auth;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.time.Instant;
import java.util.HexFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.stereotype.Component;
import vn.viecsv.common.ApiException;
import vn.viecsv.common.JwtConstants;
import vn.viecsv.common.security.JwtSupport;
import vn.viecsv.identity.user.User;

/**
 * "Vé" đổi mật khẩu: cấp sau khi người dùng nhập đúng mã OTP, dùng ở bước đặt mật khẩu mới.
 *
 * Là một JWT sống 10 phút, loại token_use = password_reset (không dùng thay access token được).
 * Vé chứa dấu vân tay của mật khẩu hiện tại, nên đổi mật khẩu xong thì vé tự mất hiệu lực:
 * mỗi vé chỉ dùng được một lần mà không cần lưu vào database.
 */
@Component
public class PasswordResetTokens {

    public static final Duration TTL = Duration.ofMinutes(10);
    private static final String PASSWORD_FINGERPRINT = "pwd";

    private final JwtEncoder encoder;
    private final JwtDecoder decoder;

    public PasswordResetTokens(JwtEncoder encoder, javax.crypto.SecretKey jwtSecretKey) {
        this.encoder = encoder;
        this.decoder = JwtSupport.decoderFor(jwtSecretKey, JwtConstants.USE_PASSWORD_RESET);
    }

    public String issue(User user, Instant now) {
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer(JwtConstants.ISSUER)
                .subject(String.valueOf(user.getId()))
                .issuedAt(now)
                .expiresAt(now.plus(TTL))
                .claim(JwtConstants.TOKEN_USE, JwtConstants.USE_PASSWORD_RESET)
                .claim(PASSWORD_FINGERPRINT, fingerprint(user.getPasswordHash()))
                .build();
        return encoder.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims))
                .getTokenValue();
    }

    /** Đọc vé, trả mã người dùng. Vé sai, hết hạn hoặc sai loại thì báo lỗi. */
    public Long readUserId(String token) {
        try {
            return Long.valueOf(decoder.decode(token).getSubject());
        } catch (JwtException | NumberFormatException e) {
            throw expired();
        }
    }

    /** Vé còn khớp mật khẩu hiện tại không (khác nghĩa là vé đã được dùng để đổi mật khẩu). */
    public void checkStillValid(String token, User user) {
        Jwt jwt = decoder.decode(token);
        if (!fingerprint(user.getPasswordHash()).equals(jwt.getClaimAsString(PASSWORD_FINGERPRINT))) {
            throw expired();
        }
    }

    private static String fingerprint(String passwordHash) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(passwordHash.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest, 0, 8);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    private static ApiException expired() {
        return new ApiException(HttpStatus.BAD_REQUEST,
                "Phiên đặt lại mật khẩu đã hết hạn hoặc đã được dùng. Vui lòng làm lại từ đầu.", "RESET_EXPIRED");
    }
}
