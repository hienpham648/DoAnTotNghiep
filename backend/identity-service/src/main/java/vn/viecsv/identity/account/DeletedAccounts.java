package vn.viecsv.identity.account;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.HexFormat;
import java.util.Locale;
import java.util.Optional;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import vn.viecsv.common.ApiException;

/**
 * Chặn đăng ký lại bằng email hoặc số điện thoại của tài khoản vừa xóa, trong {@link #COOLDOWN}.
 * Lưu SHA-256 (không đọc ngược ra được) của email chữ thường và số điện thoại chỉ gồm chữ số.
 */
@Component
public class DeletedAccounts {

    public static final Duration COOLDOWN = Duration.ofDays(90);
    private static final DateTimeFormatter DAY = DateTimeFormatter.ofPattern("dd/MM/yyyy").withZone(ZoneId.of("Asia/Ho_Chi_Minh"));

    private final DeletedAccountRepository repository;

    public DeletedAccounts(DeletedAccountRepository repository) {
        this.repository = repository;
    }

    public void remember(String email, String phone, Instant now) {
        repository.save(new DeletedAccount(emailHash(email), phoneHash(phone), now));
    }

    public void checkCanRegister(String email, String phone) {
        Instant after = Instant.now().minus(COOLDOWN);
        Optional<DeletedAccount> byEmail = repository.findFirstByEmailHashAndDeletedAtAfterOrderByDeletedAtDesc(emailHash(email), after);
        String ph = phoneHash(phone);
        Optional<DeletedAccount> byPhone = ph == null ? Optional.empty()
                : repository.findFirstByPhoneHashAndDeletedAtAfterOrderByDeletedAtDesc(ph, after);
        Optional<DeletedAccount> hit = byEmail.isPresent() ? byEmail : byPhone;
        if (hit.isPresent()) {
            throw new ApiException(HttpStatus.CONFLICT, "Email hoặc số điện thoại này thuộc một tài khoản đã xóa gần đây. Bạn đăng ký lại được từ ngày "
                    + DAY.format(hit.get().getDeletedAt().plus(COOLDOWN)) + ".", "RECENTLY_DELETED");
        }
    }

    static String emailHash(String email) {
        return sha256(email.trim().toLowerCase(Locale.ROOT));
    }

    static String phoneHash(String phone) {
        if (phone == null) {
            return null;
        }
        String digits = phone.replaceAll("[^0-9]", "");
        // 0905... và +84905... là cùng một số
        if (digits.startsWith("84") && digits.length() >= 11) {
            digits = "0" + digits.substring(2);
        }
        return digits.isEmpty() ? null : sha256(digits);
    }

    private static String sha256(String s) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(s.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
