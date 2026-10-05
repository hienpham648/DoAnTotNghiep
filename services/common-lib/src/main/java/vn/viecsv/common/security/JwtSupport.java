package vn.viecsv.common.security;

import java.nio.charset.StandardCharsets;
import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtClaimValidator;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtGrantedAuthoritiesConverter;
import vn.viecsv.common.JwtConstants;

/**
 * Các hàm dùng chung để đọc JWT (HMAC-SHA256 với khóa bí mật app.jwt.secret).
 * identity-service ký token; mọi dịch vụ đều kiểm tra token bằng cùng khóa này.
 */
public final class JwtSupport {

    private JwtSupport() {
    }

    public static SecretKey key(String secret) {
        if (secret == null || secret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalStateException(
                    "Thiếu hoặc quá ngắn app.jwt.secret (cần tối thiểu 32 ký tự). Điền vào services/local.properties.");
        }
        return new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256");
    }

    /** Tạo bộ đọc token chỉ chấp nhận đúng một loại token_use: đúng chữ ký, còn hạn, đúng issuer. */
    public static JwtDecoder decoderFor(SecretKey key, String tokenUse) {
        NimbusJwtDecoder decoder = NimbusJwtDecoder.withSecretKey(key).macAlgorithm(MacAlgorithm.HS256).build();
        decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<Jwt>(
                JwtValidators.createDefaultWithIssuer(JwtConstants.ISSUER),
                new JwtClaimValidator<String>(JwtConstants.TOKEN_USE, tokenUse::equals)));
        return decoder;
    }

    /**
     * Lấy vai trò từ claim "role" trong JWT thành quyền ROLE_student / ROLE_employer / ROLE_admin,
     * để phân quyền API bằng hasRole("employer")...
     */
    public static JwtAuthenticationConverter authenticationConverter() {
        JwtGrantedAuthoritiesConverter authorities = new JwtGrantedAuthoritiesConverter();
        authorities.setAuthoritiesClaimName(JwtConstants.ROLE);
        authorities.setAuthorityPrefix("ROLE_");
        JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
        converter.setJwtGrantedAuthoritiesConverter(authorities);
        return converter;
    }
}
