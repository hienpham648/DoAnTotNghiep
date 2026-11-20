package vn.viecsv.identity.auth;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Locale;
import java.util.Optional;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.viecsv.identity.auth.AuthDtos.ChangePasswordRequest;
import vn.viecsv.identity.auth.SessionDtos.LoginRequest;
import vn.viecsv.identity.auth.SessionDtos.RefreshRequest;
import vn.viecsv.identity.auth.SessionDtos.TokenResponse;
import vn.viecsv.identity.auth.SessionDtos.UserInfo;
import vn.viecsv.common.ApiException;
import vn.viecsv.common.JwtConstants;
import vn.viecsv.identity.user.User;
import vn.viecsv.identity.user.UserNames;
import vn.viecsv.identity.user.UserRepository;
import vn.viecsv.identity.user.UserStatus;

/**
 * Đăng nhập, làm mới phiên (refresh token), đăng xuất.
 *
 * Access token là JWT sống ngắn, không lưu trong database.
 * Refresh token là chuỗi ngẫu nhiên sống dài, database chỉ lưu mã băm SHA-256,
 * mỗi lần làm mới thì đổi token mới và thu hồi token cũ (xoay vòng token).
 */
@Service
public class SessionService {

    private final UserRepository users;
    private final UserNames names;
    private final RefreshTokenRepository refreshTokens;
    private final PasswordEncoder encoder;
    private final JwtEncoder jwtEncoder;
    private final JwtProperties jwtProps;
    private final LoginAttempts attempts;
    private final SecureRandom random = new SecureRandom();
    // Dùng để so mật khẩu khi email không tồn tại, để thời gian phản hồi giống nhau
    // và người ngoài không dò được email nào đã đăng ký
    private final String dummyHash;

    public SessionService(UserRepository users, UserNames names, RefreshTokenRepository refreshTokens,
                          PasswordEncoder encoder, JwtEncoder jwtEncoder, JwtProperties jwtProps,
                          LoginAttempts attempts) {
        this.attempts = attempts;
        this.users = users;
        this.names = names;
        this.refreshTokens = refreshTokens;
        this.encoder = encoder;
        this.jwtEncoder = jwtEncoder;
        this.jwtProps = jwtProps;
        this.dummyHash = encoder.encode("khong-phai-mat-khau-that");
    }

    @Transactional
    public TokenResponse login(LoginRequest req) {
        String email = req.email().trim().toLowerCase(Locale.ROOT);
        // Sai mật khẩu quá MAX_FAILURES lần thì tạm khóa đăng nhập email này, kể cả khi lần này nhập đúng
        long locked = attempts.lockedMinutes(email);
        if (locked > 0) {
            throw loginLocked(locked);
        }
        Optional<User> found = users.findByEmail(email);
        if (found.isEmpty()) {
            encoder.matches(req.password(), dummyHash);
            throw failed(email);
        }
        User user = found.get();
        if (!encoder.matches(req.password(), user.getPasswordHash())) {
            throw failed(email);
        }
        attempts.clear(email);

        // Chỉ báo tình trạng tài khoản khi mật khẩu đã đúng
        if (user.getStatus() == UserStatus.unverified) {
            throw new ApiException(HttpStatus.FORBIDDEN,
                    "Tài khoản chưa xác thực email. Hãy nhập mã đã gửi tới email để kích hoạt.",
                    "EMAIL_NOT_VERIFIED");
        }
        // Tài khoản bị khóa vẫn đăng nhập được, nhưng chỉ dùng được mục liên hệ quản trị viên
        // (LockedAccountFilter chặn các API khác), để giải trình và xin mở khóa.

        Instant now = Instant.now();
        user.recordLogin(now);
        return issueTokens(user, now);
    }

    /**
     * Đổi refresh token lấy cặp token mới. Không rollback khi báo lỗi,
     * để việc thu hồi phiên (khi phát hiện token bị dùng lại) vẫn được lưu.
     */
    @Transactional(noRollbackFor = ApiException.class)
    public TokenResponse refresh(RefreshRequest req) {
        RefreshToken token = refreshTokens.findByTokenHash(sha256(req.refreshToken()))
                .orElseThrow(SessionService::invalidSession);
        Instant now = Instant.now();

        if (token.getRevokedAt() != null) {
            // Token đã thu hồi mà vẫn được gửi lên: có thể đã bị lộ.
            // Thu hồi mọi phiên của tài khoản, buộc đăng nhập lại.
            refreshTokens.revokeAllForUser(token.getUserId(), now);
            throw invalidSession();
        }
        if (!token.isUsable(now)) {
            throw invalidSession();
        }
        User user = users.findById(token.getUserId()).orElseThrow(SessionService::invalidSession);
        token.revoke(now);
        if (user.getStatus() == UserStatus.unverified) {
            throw invalidSession();
        }
        return issueTokens(user, now);
    }

    @Transactional
    public void logout(RefreshRequest req) {
        Instant now = Instant.now();
        refreshTokens.findByTokenHash(sha256(req.refreshToken())).ifPresent(t -> t.revoke(now));
    }

    /**
     * UC09: đổi mật khẩu khi đang đăng nhập (nhập mật khẩu hiện tại, không cần mã).
     * Thu hồi mọi phiên cũ rồi cấp phiên mới cho thiết bị đang dùng, nên chỉ các thiết bị khác bị đăng xuất.
     * Báo lỗi bằng mã 400 chứ không phải 401, để web không hiểu nhầm là hết phiên đăng nhập.
     */
    @Transactional
    public TokenResponse changePassword(Long userId, ChangePasswordRequest req) {
        User user = users.findById(userId).orElseThrow(SessionService::invalidSession);
        if (!encoder.matches(req.currentPassword(), user.getPasswordHash())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Mật khẩu hiện tại không đúng.");
        }
        if (encoder.matches(req.newPassword(), user.getPasswordHash())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Mật khẩu mới phải khác mật khẩu hiện tại.");
        }
        Instant now = Instant.now();
        user.setPasswordHash(encoder.encode(req.newPassword()));
        refreshTokens.revokeAllForUser(user.getId(), now);
        return issueTokens(user, now);
    }

    @Transactional(readOnly = true)
    public UserInfo currentUser(Long userId) {
        User user = users.findById(userId).orElseThrow(SessionService::invalidSession);
        return userInfo(user);
    }

    private TokenResponse issueTokens(User user, Instant now) {
        Duration accessTtl = Duration.ofMinutes(jwtProps.accessTokenMinutes());
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer(JwtConstants.ISSUER)
                .subject(String.valueOf(user.getId()))
                .issuedAt(now)
                .expiresAt(now.plus(accessTtl))
                .claim("email", user.getEmail())
                .claim("role", user.getRole().name())
                .claim(JwtConstants.TOKEN_USE, JwtConstants.USE_ACCESS)
                .build();
        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
        String accessToken = jwtEncoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();

        byte[] raw = new byte[32];
        random.nextBytes(raw);
        String refreshToken = Base64.getUrlEncoder().withoutPadding().encodeToString(raw);
        Instant refreshExpiry = now.plus(Duration.ofDays(jwtProps.refreshTokenDays()));
        refreshTokens.save(new RefreshToken(user.getId(), sha256(refreshToken), now, refreshExpiry));

        return new TokenResponse(accessToken, refreshToken, accessTtl.toSeconds(), userInfo(user));
    }

    private UserInfo userInfo(User user) {
        boolean locked = user.getStatus() == UserStatus.locked;
        return new UserInfo(user.getId(), user.getEmail(), user.getRole().name(), names.of(user),
                locked, locked ? user.getLockReason() : null, user.isChatLocked(), user.getChatLockReason());
    }

    private static String sha256(String value) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    private static ApiException badCredentials() {
        return new ApiException(HttpStatus.UNAUTHORIZED, "Email hoặc mật khẩu không đúng.");
    }

    /** Ghi một lần sai. Lần sai thứ MAX_FAILURES thì báo khóa luôn, các lần trước báo còn mấy lần thử. */
    private ApiException failed(String email) {
        long n = attempts.recordFailure(email);
        if (n >= LoginAttempts.MAX_FAILURES) {
            return loginLocked(LoginAttempts.WINDOW.toMinutes());
        }
        long left = LoginAttempts.MAX_FAILURES - n;
        if (n > 0 && left <= 2) {
            return new ApiException(HttpStatus.UNAUTHORIZED, "Email hoặc mật khẩu không đúng. Bạn còn " + left
                    + " lần thử trước khi bị tạm khóa đăng nhập " + LoginAttempts.WINDOW.toMinutes() + " phút.");
        }
        return badCredentials();
    }

    private static ApiException loginLocked(long minutes) {
        return new ApiException(HttpStatus.TOO_MANY_REQUESTS, "Bạn đã nhập sai mật khẩu " + LoginAttempts.MAX_FAILURES
                + " lần. Vui lòng thử lại sau " + minutes + " phút, hoặc dùng Quên mật khẩu để đặt lại.", "LOGIN_LOCKED");
    }

    private static ApiException invalidSession() {
        return new ApiException(HttpStatus.UNAUTHORIZED, "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.",
                "SESSION_EXPIRED");
    }
}
