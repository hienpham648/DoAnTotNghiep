package vn.viecsv.common.security;

import javax.crypto.SecretKey;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import vn.viecsv.common.JwtConstants;

/**
 * Khóa JWT và bộ đọc access token cho Spring Security, dùng chung cho mọi dịch vụ.
 */
@Configuration
public class JwtDecoderConfig {

    @Bean
    public SecretKey jwtSecretKey(@Value("${app.jwt.secret:}") String secret) {
        return JwtSupport.key(secret);
    }

    /** Bộ đọc access token: đúng chữ ký, còn hạn, đúng issuer, đúng loại "access". */
    @Bean
    public JwtDecoder jwtDecoder(SecretKey jwtSecretKey) {
        return JwtSupport.decoderFor(jwtSecretKey, JwtConstants.USE_ACCESS);
    }
}
