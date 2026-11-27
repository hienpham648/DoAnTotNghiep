package vn.viecsv.identity.account;

import java.security.SecureRandom;
import java.time.Instant;
import java.util.HexFormat;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import vn.viecsv.common.storage.FileStorage;
import vn.viecsv.common.ApiException;
import vn.viecsv.identity.auth.AuthService;
import vn.viecsv.identity.auth.RefreshTokenRepository;
import vn.viecsv.identity.events.IdentityEvents;
import vn.viecsv.identity.events.Notifications;
import vn.viecsv.identity.user.CompanyRepository;
import vn.viecsv.identity.user.StudentProfileRepository;
import vn.viecsv.identity.user.User;
import vn.viecsv.identity.user.UserRepository;
import vn.viecsv.identity.user.UserRole;
import vn.viecsv.identity.user.UserStatus;

/**
 * Xóa tài khoản (sinh viên, nhà tuyển dụng), không cần quản trị viên duyệt:
 * 1. người dùng nhập lý do và bấm gửi mã: hệ thống kiểm tra không còn việc dang dở, tài khoản không bị khóa,
 *    rồi gửi mã OTP về email;
 * 2. nhập đúng mã: tài khoản bị ẩn danh và khóa, email, số điện thoại bị chặn đăng ký lại 90 ngày; email cũ và lý do
 *    được lưu cho quản trị viên xem, quản trị viên được báo. Đánh giá đã viết, tin nhắn, giao dịch được giữ (không còn chỉ ra là ai).
 */
@Service
public class AccountDeletionService {

    public record RequestView(Long id, String reason, String status, String adminNote, Instant createdAt, Instant decidedAt) {
        static RequestView of(DeletionRequest r) {
            return r == null ? null : new RequestView(r.getId(), r.getReason(), r.getStatus(), r.getAdminNote(),
                    r.getCreatedAt(), r.getDecidedAt());
        }
    }

    /** Trang "Xóa tài khoản": yêu cầu gần nhất và các lý do đang chặn việc xóa. */
    public record Status(RequestView request, List<String> blockers) {
    }

    public record AdminRow(Long id, Long userId, String role, String name, String email, String reason, String status,
                           String adminNote, Instant createdAt, Instant decidedAt, List<String> blockers) {
    }

    private static final int MIN_REASON = 10;

    private final DeletionRequestRepository requests;
    private final UserRepository users;
    private final StudentProfileRepository students;
    private final CompanyRepository companies;
    private final RefreshTokenRepository refreshTokens;
    private final AuthService auth;
    private final AccountBlockers blockers;
    private final DeletedAccounts deleted;
    private final IdentityEvents events;
    private final Notifications notifications;
    private final FileStorage storage;
    private final PasswordEncoder encoder;
    private final vn.viecsv.common.security.LockedAccounts lockedAccounts;
    private final vn.viecsv.identity.dossier.DossierService dossier;
    private final SecureRandom random = new SecureRandom();

    public AccountDeletionService(DeletionRequestRepository requests, UserRepository users, StudentProfileRepository students,
                                  CompanyRepository companies, RefreshTokenRepository refreshTokens, AuthService auth,
                                  AccountBlockers blockers, DeletedAccounts deleted, IdentityEvents events,
                                  Notifications notifications, FileStorage storage, PasswordEncoder encoder,
                                  vn.viecsv.common.security.LockedAccounts lockedAccounts,
                                  vn.viecsv.identity.dossier.DossierService dossier) {
        this.dossier = dossier;
        this.requests = requests;
        this.users = users;
        this.students = students;
        this.companies = companies;
        this.refreshTokens = refreshTokens;
        this.auth = auth;
        this.blockers = blockers;
        this.deleted = deleted;
        this.events = events;
        this.notifications = notifications;
        this.storage = storage;
        this.encoder = encoder;
        this.lockedAccounts = lockedAccounts;
    }

    // ---------------------------------------------------------------- người dùng

    /** Các lý do đang chặn việc xóa (rỗng là xóa được). */
    @Transactional(readOnly = true)
    public Status status(Long userId) {
        User u = user(userId);
        return new Status(null, blockers.of(userId, u.getRole() == UserRole.employer));
    }

    /** Bước 1: kiểm tra được xóa chưa, rồi gửi mã OTP về email. Trả số giây phải chờ trước khi gửi lại. */
    @Transactional
    public long sendOtp(Long userId, String reason) {
        User u = user(userId);
        checkReason(reason);
        checkCanDelete(u);
        return auth.issueDeletionOtp(u, true);
    }

    /** Bước 2: nhập đúng mã OTP thì xóa tài khoản. Nhập sai thì giữ số lần sai (không rollback). */
    @Transactional(noRollbackFor = ApiException.class)
    public void confirm(Long userId, String code, String reason) {
        User u = user(userId);
        String why = checkReason(reason);
        checkCanDelete(u);
        auth.consumeDeletionOtp(u, code == null ? "" : code.trim());
        boolean employer = u.getRole() == UserRole.employer;
        Instant now = Instant.now();
        String name = nameOf(u);
        String phone = employer ? companies.findById(userId).map(c -> c.getPhone()).orElse(null)
                : students.findById(userId).map(p -> p.getPhone()).orElse(null);
        deleted.remember(u.getEmail(), phone, now);
        // Lưu lý do để quản trị viên xem lại ở mục Tài khoản đã xóa
        DeletionRequest log = new DeletionRequest(userId, why, now);
        log.done(now);
        requests.save(log);
        // Ẩn danh hồ sơ, xóa file CV và ảnh đại diện
        String cvKey = null;
        List<String> dossierKeys = List.of();
        if (employer) {
            companies.findById(userId).ifPresent(c -> c.anonymize());
        } else {
            var p = students.findById(userId).orElse(null);
            if (p != null) {
                cvKey = p.getCvKey();
                p.anonymize();
            }
            // Hồ sơ giấy tờ (CCCD, văn bằng, giấy khám sức khỏe) xóa hẳn, không giữ lại
            dossierKeys = dossier.wipe(userId);
        }
        dossier.forgetShares(userId);
        String avatarKey = u.getAvatarKey();
        byte[] pw = new byte[24];
        random.nextBytes(pw);
        u.markDeleted(encoder.encode(HexFormat.of().formatHex(pw)), now);
        refreshTokens.revokeAllForUser(userId, now);
        blockers.cleanUp(userId, employer);
        events.accountChanged(u);
        notifications.notifyAdmins("AccountDeleted", "account_deleted", "Một tài khoản vừa bị xóa",
                (employer ? "Nhà tuyển dụng " : "Sinh viên ") + name + " đã xóa tài khoản. Lý do: "
                        + (why.length() > 200 ? why.substring(0, 200) + "…" : why), "/admin/deletion-requests");
        String cv = cvKey;
        List<String> docKeys = dossierKeys;
        afterCommit(() -> {
            lockedAccounts.lock(userId);
            deleteQuietly(cv);
            deleteQuietly(avatarKey);
            docKeys.forEach(this::deleteQuietly);
        });
    }

    private static String checkReason(String reason) {
        String why = reason == null ? "" : reason.trim();
        if (why.length() < MIN_REASON || why.length() > 500) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Lý do từ " + MIN_REASON + " đến 500 ký tự.");
        }
        return why;
    }

    private void checkCanDelete(User u) {
        if (u.getRole() == UserRole.admin) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Tài khoản quản trị viên không xóa bằng chức năng này.");
        }
        if (u.getStatus() != UserStatus.active) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Tài khoản đang bị khóa nên chưa xóa được.");
        }
        List<String> left = blockers.of(u.getId(), u.getRole() == UserRole.employer);
        if (!left.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, String.join(" ", left), "ACCOUNT_BUSY");
        }
    }

    // ---------------------------------------------------------------- quản trị viên

    /** Các tài khoản đã tự xóa, mới nhất trước, kèm lý do người dùng nêu. */
    @Transactional(readOnly = true)
    public List<AdminRow> list() {
        return requests.findByStatusOrderByCreatedAtDesc("done").stream().map(r -> {
            User u = users.findById(r.getUserId()).orElse(null);
            return new AdminRow(r.getId(), r.getUserId(), u == null ? null : u.getRole().name(), u == null ? null : nameOf(u),
                    u == null ? null : u.getDeletedEmail(), r.getReason(), r.getStatus(), null, r.getCreatedAt(), r.getDoneAt(), List.of());
        }).toList();
    }

    // ----------------------------------------------------------------

    private User user(Long id) {
        return users.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy người dùng."));
    }

    private String nameOf(User u) {
        return u.getRole() == UserRole.employer
                ? companies.findById(u.getId()).map(c -> c.getCompanyName()).orElse(u.getEmail())
                : students.findById(u.getId()).map(p -> p.getFullName()).orElse(u.getEmail());
    }

    private void deleteQuietly(String key) {
        if (key == null) {
            return;
        }
        try {
            storage.delete(key);
        } catch (RuntimeException ignored) {
            // File không còn thì thôi
        }
    }

    private static void afterCommit(Runnable action) {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    action.run();
                }
            });
        } else {
            action.run();
        }
    }
}
