package vn.viecsv.backend.config;

import com.nimbusds.jose.jwk.source.ImmutableSecret;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtClaimValidator;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;

/**
 * Ký và kiểm tra JWT bằng HMAC-SHA256 với khóa bí mật trong cấu hình.
 */
@Configuration
public class JwtConfig {

    /** Người phát hành token, ghi vào claim "iss" và được kiểm tra khi đọc token. */
    public static final String ISSUER = "viecsv";
    /** Claim phân biệt loại token, để vé đổi mật khẩu không dùng thay access token được. */
    public static final String TOKEN_USE = "token_use";
    public static final String USE_ACCESS = "access";
    public static final String USE_PASSWORD_RESET = "password_reset";

    private final JwtKeys keys;

    public JwtConfig(JwtKeys keys) {
        this.keys = keys;
    }

    @Bean
    public JwtEncoder jwtEncoder() {
        return new NimbusJwtEncoder(new ImmutableSecret<>(keys.key()));
    }

    /** Bộ đọc access token cho Spring Security: đúng chữ ký, còn hạn, đúng issuer, đúng loại "access". */
    @Bean
    public JwtDecoder jwtDecoder() {
        return decoderFor(keys, USE_ACCESS);
    }

    /** Tạo bộ đọc token chỉ chấp nhận đúng một loại token_use. */
    public static JwtDecoder decoderFor(JwtKeys keys, String tokenUse) {
        NimbusJwtDecoder decoder = NimbusJwtDecoder.withSecretKey(keys.key()).macAlgorithm(MacAlgorithm.HS256).build();
        decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<Jwt>(
                JwtValidators.createDefaultWithIssuer(ISSUER),
                new JwtClaimValidator<String>(TOKEN_USE, tokenUse::equals)));
        return decoder;
    }
}
