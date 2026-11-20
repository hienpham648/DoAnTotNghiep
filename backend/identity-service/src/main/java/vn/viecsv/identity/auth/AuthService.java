package vn.viecsv.identity.auth;

import vn.viecsv.identity.profile.DefaultAvatars;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Locale;
import java.util.Optional;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.viecsv.identity.auth.AuthDtos.ForgotPasswordRequest;
import vn.viecsv.identity.auth.AuthDtos.OtpSentResponse;
import vn.viecsv.identity.auth.AuthDtos.RegisterRequest;
import vn.viecsv.identity.auth.AuthDtos.ResendOtpRequest;
import vn.viecsv.identity.auth.AuthDtos.ResetPasswordRequest;
import vn.viecsv.identity.auth.AuthDtos.ResetTokenResponse;
import vn.viecsv.identity.auth.AuthDtos.VerifyResetCodeRequest;
import vn.viecsv.identity.auth.AuthDtos.VerifyEmailRequest;
import vn.viecsv.common.mail.EmailHtml;
import vn.viecsv.common.ApiException;
import vn.viecsv.identity.events.IdentityEvents;
import vn.viecsv.identity.mail.EmailSender;
import vn.viecsv.identity.user.Company;
import vn.viecsv.identity.user.CompanyRepository;
import vn.viecsv.identity.user.StudentProfile;
import vn.viecsv.identity.user.StudentProfileRepository;
import vn.viecsv.identity.user.User;
import vn.viecsv.identity.user.UserRepository;
import vn.viecsv.identity.user.UserRole;
import vn.viecsv.identity.user.UserStatus;

/**
 * Đăng ký tài khoản, xác thực email và đặt lại mật khẩu bằng mã OTP gửi qua email.
 */
@Service
public class AuthService {

    /** Phiên bản Điều khoản sử dụng và Chính sách bảo mật hiện hành (trùng ngày ghi trên hai trang ở web). Đổi nội dung thì tăng. */
    static final String TERMS_VERSION = "2026-11-14";

    private final UserRepository users;
    private final StudentProfileRepository students;
    private final CompanyRepository companies;
    private final EmailOtpRepository otps;
    private final RefreshTokenRepository refreshTokens;
    private final PasswordResetTokens resetTokens;
    private final PasswordEncoder encoder;
    private final EmailSender emailSender;
    private final OtpProperties otpProps;
    private final IdentityEvents events;
    private final DefaultAvatars defaultAvatars;
    private final vn.viecsv.identity.account.DeletedAccounts deletedAccounts;
    private final SecureRandom random = new SecureRandom();

    private final LoginAttempts loginAttempts;

    public AuthService(UserRepository users, StudentProfileRepository students, CompanyRepository companies,
                       EmailOtpRepository otps, RefreshTokenRepository refreshTokens,
                       PasswordResetTokens resetTokens, PasswordEncoder encoder,
                       EmailSender emailSender, OtpProperties otpProps, IdentityEvents events,
                       DefaultAvatars defaultAvatars, vn.viecsv.identity.account.DeletedAccounts deletedAccounts,
                       LoginAttempts loginAttempts) {
        this.loginAttempts = loginAttempts;
        this.defaultAvatars = defaultAvatars;
        this.deletedAccounts = deletedAccounts;
        this.users = users;
        this.students = students;
        this.companies = companies;
        this.otps = otps;
        this.refreshTokens = refreshTokens;
        this.resetTokens = resetTokens;
        this.encoder = encoder;
        this.emailSender = emailSender;
        this.otpProps = otpProps;
        this.events = events;
    }

    /**
     * Tạo tài khoản ở trạng thái chưa xác thực, kèm hồ sơ theo vai trò, rồi gửi mã OTP.
     * Email OTP do notification-service gửi (qua sự kiện Kafka) sau khi transaction này thành công.
     * Các dịch vụ khác nhận sự kiện để tạo bản sao tài khoản và hồ sơ.
     */
    @Transactional
    public OtpSentResponse register(RegisterRequest req) {
        String email = normalizeEmail(req.email());
        UserRole role = UserRole.valueOf(req.role());
        String name = req.name().trim();
        String phone = req.phone().trim();
        String passwordHash = encoder.encode(req.password());

        // Email hoặc số điện thoại của tài khoản vừa xóa (chưa đủ 90 ngày) thì chưa cho đăng ký lại
        deletedAccounts.checkCanRegister(email, phone);
        Optional<User> existing = users.findByEmail(email);
        User user;
        if (existing.isPresent()) {
            user = existing.get();
            if (user.getStatus() != UserStatus.unverified) {
                throw new ApiException(HttpStatus.CONFLICT,
                        "Email này đã được đăng ký. Vui lòng đăng nhập hoặc dùng chức năng quên mật khẩu.");
            }
            if (user.getRole() != role) {
                throw new ApiException(HttpStatus.CONFLICT,
                        "Email này đang chờ xác thực với loại tài khoản khác. Hãy nhập mã đã gửi tới email, hoặc dùng email khác.");
            }
            // Đăng ký lại khi chưa xác thực (ví dụ bỏ ngang ở bước nhập mã): cập nhật thông tin mới nhất
            user.setPasswordHash(passwordHash);
            user.acceptTerms(TERMS_VERSION, Instant.now());
            updateProfileNameAndPhone(user, name, phone);
        } else {
            user = new User(email, passwordHash, role);
            // Mỗi tài khoản mới được gán ngẫu nhiên một hình đại diện có sẵn, trong bộ hình của vai trò mình
            user.assignDefaultAvatar(defaultAvatars.pick(role));
            user.acceptTerms(TERMS_VERSION, Instant.now());
            user = users.save(user);
            if (role == UserRole.student) {
                students.save(new StudentProfile(user.getId(), name, phone));
            } else {
                companies.save(new Company(user.getId(), name, phone));
            }
        }
        events.accountChanged(user);

        long waitSeconds = issueOtp(user, OtpPurpose.verify_email, false);
        return new OtpSentResponse(email, waitSeconds);
    }

    /**
     * Kiểm tra mã OTP. Nhập sai vẫn phải lưu số lần sai, nên không rollback khi ném ApiException.
     */
    @Transactional(noRollbackFor = ApiException.class)
    public void verifyEmail(VerifyEmailRequest req) {
        User user = users.findByEmail(normalizeEmail(req.email())).orElseThrow(AuthService::invalidCode);
        if (user.getStatus() == UserStatus.active) {
            throw new ApiException(HttpStatus.CONFLICT, "Email này đã được xác thực. Bạn có thể đăng nhập.");
        }
        if (user.getStatus() != UserStatus.unverified) {
            throw invalidCode();
        }

        Instant now = Instant.now();
        consumeOtp(user, OtpPurpose.verify_email, req.code(), now);
        user.markEmailVerified(now);
        events.accountChanged(user);
    }

    /**
     * UC08 bước 1: gửi mã đặt lại mật khẩu. Luôn trả kết quả giống nhau, dù email không tồn tại,
     * chưa xác thực, bị khóa hay vừa gửi mã chưa đủ 60 giây, để không ai dò được email nào đã đăng ký.
     */
    @Transactional
    public OtpSentResponse forgotPassword(ForgotPasswordRequest req) {
        String email = normalizeEmail(req.email());
        users.findByEmail(email)
                .filter(u -> u.getStatus() == UserStatus.active)
                .ifPresent(u -> issueOtp(u, OtpPurpose.reset_password, false));
        return new OtpSentResponse(email, otpProps.resendSeconds());
    }

    /**
     * UC08 bước 2: kiểm tra mã. Đúng thì cấp vé đổi mật khẩu (10 phút) cho bước 3.
     */
    @Transactional(noRollbackFor = ApiException.class)
    public ResetTokenResponse verifyResetCode(VerifyResetCodeRequest req) {
        User user = users.findByEmail(normalizeEmail(req.email()))
                .filter(u -> u.getStatus() == UserStatus.active)
                .orElseThrow(AuthService::invalidCode);
        Instant now = Instant.now();
        consumeOtp(user, OtpPurpose.reset_password, req.code(), now);
        return new ResetTokenResponse(resetTokens.issue(user, now), PasswordResetTokens.TTL.toSeconds());
    }

    /**
     * UC08 bước 3: đặt mật khẩu mới bằng vé, rồi đăng xuất tài khoản khỏi mọi thiết bị
     * (phòng trường hợp mật khẩu cũ đã bị người khác biết).
     */
    @Transactional
    public void resetPassword(ResetPasswordRequest req) {
        Long userId = resetTokens.readUserId(req.resetToken());
        User user = users.findById(userId)
                .filter(u -> u.getStatus() == UserStatus.active)
                .orElseThrow(AuthService::invalidCode);
        resetTokens.checkStillValid(req.resetToken(), user);
        user.setPasswordHash(encoder.encode(req.newPassword()));
        refreshTokens.revokeAllForUser(user.getId(), Instant.now());
        // Đặt lại mật khẩu xong thì mở luôn khóa đăng nhập do nhập sai nhiều lần
        loginAttempts.clear(user.getEmail());
    }

    /**
     * Kiểm tra mã OTP mới nhất của tài khoản theo mục đích; đúng thì đánh dấu đã dùng.
     * Nhập sai thì tăng số lần sai (người gọi phải dùng noRollbackFor để giữ lại con số này).
     */
    private void consumeOtp(User user, OtpPurpose purpose, String code, Instant now) {
        EmailOtp otp = otps
                .findFirstByUserIdAndPurposeAndUsedAtIsNullOrderByCreatedAtDesc(user.getId(), purpose)
                .orElseThrow(AuthService::invalidCode);
        int maxAttempts = otpProps.maxAttempts();

        if (otp.isExpired(now)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Mã xác thực đã hết hạn. Vui lòng bấm \"Gửi lại mã\".");
        }
        if (otp.getAttempts() >= maxAttempts) {
            throw tooManyAttempts(maxAttempts);
        }
        if (!encoder.matches(code, otp.getCodeHash())) {
            otp.recordFailedAttempt();
            int left = maxAttempts - otp.getAttempts();
            if (left <= 0) {
                throw tooManyAttempts(maxAttempts);
            }
            throw new ApiException(HttpStatus.BAD_REQUEST, "Mã xác thực không đúng. Bạn còn " + left + " lần thử.");
        }
        otp.markUsed(now);
    }

    /**
     * Gửi lại mã xác thực email. Email không tồn tại hoặc đã xác thực vẫn trả kết quả như bình thường,
     * để không ai dò được email nào đã đăng ký.
     */
    @Transactional
    public OtpSentResponse resendVerification(ResendOtpRequest req) {
        String email = normalizeEmail(req.email());
        Optional<User> user = users.findByEmail(email).filter(u -> u.getStatus() == UserStatus.unverified);
        if (user.isEmpty()) {
            return new OtpSentResponse(email, otpProps.resendSeconds());
        }
        long waitSeconds = issueOtp(user.get(), OtpPurpose.verify_email, true);
        return new OtpSentResponse(email, waitSeconds);
    }

    /**
     * Cấp mã mới và gửi email. Nếu mã trước chưa đủ thời gian chờ:
     * - failIfCoolingDown = true: báo lỗi (người dùng bấm "Gửi lại mã" quá sớm)
     * - failIfCoolingDown = false: giữ mã cũ, vẫn còn hiệu lực
     *
     * @return số giây phải chờ trước khi được gửi lại
     */
    private long issueOtp(User user, OtpPurpose purpose, boolean failIfCoolingDown) {
        Instant now = Instant.now();
        Optional<EmailOtp> last = otps.findFirstByUserIdAndPurposeOrderByCreatedAtDesc(user.getId(), purpose);
        if (last.isPresent() && last.get().getUsedAt() == null) {
            long elapsed = Duration.between(last.get().getCreatedAt(), now).toSeconds();
            long remaining = otpProps.resendSeconds() - elapsed;
            if (remaining > 0) {
                if (failIfCoolingDown) {
                    throw new ApiException(HttpStatus.TOO_MANY_REQUESTS,
                            "Vui lòng đợi " + remaining + " giây trước khi gửi lại mã.");
                }
                return remaining;
            }
        }

        otps.deleteUnused(user.getId(), purpose);
        String code = "%06d".formatted(random.nextInt(1_000_000));
        Instant expiresAt = now.plus(Duration.ofMinutes(otpProps.expiryMinutes()));
        otps.save(new EmailOtp(user.getId(), purpose, encoder.encode(code), now, expiresAt));

        if (purpose == OtpPurpose.delete_account) {
            emailSender.send(user.getEmail(), "Xác nhận xóa tài khoản ViệcSV",
                    otpEmailHtml("Xác nhận xóa tài khoản", "Mã xác nhận xóa tài khoản của bạn là:", code,
                            "Nhập mã này là tài khoản bị xóa vĩnh viễn và không khôi phục được. Nếu bạn không yêu cầu xóa tài khoản, hãy đổi mật khẩu ngay."),
                    "Mã xác nhận xóa tài khoản ViệcSV của bạn là " + code + ", có hiệu lực trong " + otpProps.expiryMinutes() + " phút.");
        } else if (purpose == OtpPurpose.reset_password) {
            emailSender.send(user.getEmail(), "Đặt lại mật khẩu ViệcSV",
                    otpEmailHtml("Đặt lại mật khẩu", "Mã đặt lại mật khẩu của bạn là:", code,
                            "Nếu bạn không yêu cầu đặt lại mật khẩu, hãy bỏ qua email này. Mật khẩu hiện tại vẫn giữ nguyên."),
                    "Mã đặt lại mật khẩu ViệcSV của bạn là " + code + ", có hiệu lực trong " + otpProps.expiryMinutes() + " phút.");
        } else {
            emailSender.send(user.getEmail(), "Mã xác thực tài khoản ViệcSV",
                    otpEmailHtml("Xác thực tài khoản", "Mã xác thực của bạn là:", code,
                            "Nếu bạn không đăng ký tài khoản, hãy bỏ qua email này."),
                    "Mã xác thực ViệcSV của bạn là " + code + ", có hiệu lực trong " + otpProps.expiryMinutes() + " phút.");
        }
        return otpProps.resendSeconds();
    }

    /** Gửi mã OTP xác nhận xóa tài khoản. Trả số giây phải chờ trước khi gửi lại. */
    public long issueDeletionOtp(User user, boolean failIfCoolingDown) {
        return issueOtp(user, OtpPurpose.delete_account, failIfCoolingDown);
    }

    /** Kiểm tra mã OTP xóa tài khoản; người gọi dùng noRollbackFor để giữ số lần nhập sai. */
    public void consumeDeletionOtp(User user, String code) {
        consumeOtp(user, OtpPurpose.delete_account, code, Instant.now());
    }

    private void updateProfileNameAndPhone(User user, String name, String phone) {
        if (user.getRole() == UserRole.student) {
            students.findById(user.getId()).ifPresent(p -> {
                p.setFullName(name);
                p.setPhone(phone);
            });
        } else if (user.getRole() == UserRole.employer) {
            companies.findById(user.getId()).ifPresent(c -> {
                c.setCompanyName(name);
                c.setPhone(phone);
            });
        }
    }

    /** Đoạn xem trước (hiện ngay sau chủ đề ở hộp thư) ghi luôn mã, nên đọc được mã mà không cần mở thư. */
    private String otpEmailHtml(String title, String intro, String code, String footer) {
        return EmailHtml.preheader(intro + " " + code + ". Mã có hiệu lực trong " + otpProps.expiryMinutes() + " phút.") + """
                <div style="font-family:Arial,Helvetica,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#1f2937">
                  <p style="font-size:15px;font-weight:bold;color:#5636c2;margin:0 0 16px">ViệcSV</p>
                  <h1 style="font-size:20px;margin:0 0 12px">%s</h1>
                  <p style="font-size:15px;margin:0">%s</p>
                  <p style="font-size:32px;font-weight:bold;letter-spacing:8px;color:#5636c2;margin:16px 0">%s</p>
                  <p style="font-size:15px;line-height:1.6;margin:0 0 20px">Mã có hiệu lực trong %d phút. Không chia sẻ mã này cho bất kỳ ai.</p>
                  <p style="font-size:12px;color:#6b7280;line-height:1.5;margin:0">%s</p>
                </div>
                """.formatted(title, intro, code, otpProps.expiryMinutes(), footer);
    }

    /** Email lưu chữ thường, khớp ràng buộc chk_users_email_lower trong database. */
    private static String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private static ApiException invalidCode() {
        return new ApiException(HttpStatus.BAD_REQUEST, "Mã xác thực không đúng hoặc đã hết hạn.");
    }

    private static ApiException tooManyAttempts(int max) {
        return new ApiException(HttpStatus.BAD_REQUEST,
                "Bạn đã nhập sai quá " + max + " lần. Vui lòng bấm \"Gửi lại mã\" để nhận mã mới.");
    }
}
