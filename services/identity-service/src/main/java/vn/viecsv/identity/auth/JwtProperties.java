package vn.viecsv.identity.auth;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Cấu hình token (app.jwt.* trong application.yml / local.properties).
 *
 * @param secret             khóa bí mật ký JWT, tối thiểu 32 ký tự, đặt trong local.properties
 * @param accessTokenMinutes thời hạn access token
 * @param refreshTokenDays   thời hạn refresh token (phiên đăng nhập)
 */
@ConfigurationProperties(prefix = "app.jwt")
public record JwtProperties(String secret, int accessTokenMinutes, int refreshTokenDays) {
}
