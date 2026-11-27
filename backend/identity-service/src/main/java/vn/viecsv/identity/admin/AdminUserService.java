package vn.viecsv.identity.admin;

import java.time.Instant;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import vn.viecsv.common.ApiException;
import vn.viecsv.common.security.LockedAccounts;
import vn.viecsv.identity.admin.AdminDtos.CompanyInfo;
import vn.viecsv.identity.admin.AdminDtos.UserRow;
import vn.viecsv.identity.events.IdentityEvents;
import vn.viecsv.identity.events.Notifications;
import vn.viecsv.identity.user.AdminProfileRepository;
import vn.viecsv.identity.user.Company;
import vn.viecsv.identity.user.CompanyRepository;
import vn.viecsv.identity.user.StudentProfileRepository;
import vn.viecsv.identity.user.User;
import vn.viecsv.identity.user.UserRepository;
import vn.viecsv.identity.user.UserRole;
import vn.viecsv.identity.user.UserStatus;

/**
 * Chức năng của quản trị viên trên tài khoản: quản lý người dùng (UC24), xác minh nhà tuyển dụng (UC25).
 * Kiểm duyệt tin và thống kê nằm ở recruitment-service.
 */
@Service
public class AdminUserService {

    private static final int MIN_LOCK_REASON = 5;

    private final UserRepository users;
    private final StudentProfileRepository students;
    private final CompanyRepository companies;
    private final AdminProfileRepository admins;
    private final Notifications notifications;
    private final IdentityEvents events;
    private final LockedAccounts lockedAccounts;

    public AdminUserService(UserRepository users, StudentProfileRepository students, CompanyRepository companies,
                            AdminProfileRepository admins, Notifications notifications, IdentityEvents events,
                            LockedAccounts lockedAccounts) {
        this.users = users;
        this.students = students;
        this.companies = companies;
        this.admins = admins;
        this.notifications = notifications;
        this.events = events;
        this.lockedAccounts = lockedAccounts;
    }

    // ---------------------------------------------------------------- xác minh nhà tuyển dụng (UC25)

    @Transactional
    public CompanyInfo verifyCompany(Long adminId, Long companyId) {
        Company c = company(companyId);
        List<String> missing = c.missingForVerification();
        if (!missing.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "Hồ sơ doanh nghiệp chưa đủ thông tin để xác minh. Còn thiếu: " + String.join(", ", missing) + ".");
        }
        c.verify(adminId, Instant.now());
        notifications.notify("CompanyVerified", c.getUserId(), "company_verified", "Doanh nghiệp đã được xác minh",
                "Hồ sơ doanh nghiệp của bạn đã được quản trị viên xác minh.", "/employer/profile");
        events.accountChanged(user(companyId));
        return CompanyInfo.from(c);
    }

    @Transactional
    public CompanyInfo rejectCompany(Long adminId, Long companyId, String reason) {
        Company c = company(companyId);
        c.rejectVerification(adminId, reason.trim());
        notifications.notify("CompanyRejected", c.getUserId(), "company_rejected", "Hồ sơ doanh nghiệp chưa được xác minh",
                "Lý do: " + reason.trim() + ". Hãy cập nhật hồ sơ để được xét lại.", "/employer/profile");
        events.accountChanged(user(companyId));
        return CompanyInfo.from(c);
    }

    // ---------------------------------------------------------------- người dùng (UC24)

    @Transactional(readOnly = true)
    public List<UserRow> users(UserRole role, String q, String status) {
        // Lấy tên hiển thị theo vai trò bằng 3 truy vấn, thay vì truy vấn từng người
        Map<Long, String> names = new HashMap<>();
        students.findAll().forEach(s -> names.put(s.getUserId(), s.getFullName()));
        companies.findAll().forEach(c -> names.put(c.getUserId(), c.getCompanyName()));
        admins.findAll().forEach(a -> names.put(a.getUserId(), a.getFullName()));
        String keyword = q == null ? "" : q.trim().toLowerCase(Locale.ROOT);
        return users.findAll().stream()
                .filter(u -> role == null || u.getRole() == role)
                .filter(u -> status == null || status.isBlank() || status.equals(statusGroup(u)))
                .map(u -> new UserRow(u.getId(), names.getOrDefault(u.getId(), u.getEmail()), shownEmail(u),
                        u.getRole().name(), u.getStatus().name(), u.getCreatedAt(), u.getLockReason(),
                        u.isChatLocked(), u.getChatLockReason(), u.isDeleted()))
                .filter(r -> keyword.isEmpty() || r.name().toLowerCase(Locale.ROOT).contains(keyword)
                        || r.email().contains(keyword))
                .sorted(Comparator.comparing(UserRow::id))
                .toList();
    }

    /** Nhóm để lọc: tài khoản đã xóa tách riêng, không tính vào nhóm bị khóa. */
    private static String statusGroup(User u) {
        return u.isDeleted() ? "deleted" : u.getStatus().name();
    }

    /** Tài khoản đã xóa thì hiện email thật trước khi xóa (rỗng nếu xóa từ trước khi hệ thống lưu lại). */
    private static String shownEmail(User u) {
        if (!u.isDeleted()) {
            return u.getEmail();
        }
        return u.getDeletedEmail() == null ? "" : u.getDeletedEmail();
    }

    /**
     * Khóa tài khoản. Không khóa được tài khoản quản trị viên.
     * Không đăng xuất người dùng: trạng thái khóa được ghi vào Redis, mọi dịch vụ chặn ngay các chức năng,
     * người dùng chỉ còn nhắn tin với quản trị viên để giải trình.
     */
    @Transactional
    public void lockUser(Long adminId, Long userId, String reason) {
        User u = user(userId);
        if (u.getRole() == UserRole.admin) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Không thể khóa tài khoản quản trị viên.");
        }
        // Lý do bắt buộc: người bị khóa thấy lý do ở trang "Tài khoản bị khóa" để biết và giải trình
        String why = reason == null ? "" : reason.trim();
        if (why.length() < MIN_LOCK_REASON) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "Vui lòng nhập lý do khóa tài khoản (tối thiểu " + MIN_LOCK_REASON + " ký tự).", "LOCK_REASON_REQUIRED");
        }
        boolean wasLocked = u.getStatus() == UserStatus.locked;
        u.lock(adminId, why, Instant.now());
        // Báo cho người bị khóa (thông báo và email): họ có thể không mở ứng dụng nên không biết vì sao không dùng được.
        // Khóa lại tài khoản đã khóa sẵn thì không gửi thêm
        if (!wasLocked) {
            notifications.notify("AccountLocked", userId, "account_locked", "Tài khoản của bạn đã bị khóa",
                    "Lý do: " + why + ". Bạn vẫn đăng nhập được để nhắn tin giải trình với quản trị viên. "
                            + "Khi được mở khóa, bạn sẽ nhận được email thông báo.", null);
        }
        events.accountChanged(u);
        afterCommit(() -> lockedAccounts.lock(userId));
    }

    @Transactional
    public void unlockUser(Long userId) {
        User u = user(userId);
        if (u.getStatus() != UserStatus.locked) {
            return;
        }
        if (u.isDeleted()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Tài khoản đã xóa theo yêu cầu của người dùng, không mở khóa được.");
        }
        u.unlock();
        // Mở khóa tài khoản thì kênh giải trình đóng lại, khóa tin nhắn (nếu có) không còn tác dụng nên gỡ luôn
        if (u.isChatLocked()) {
            u.unlockChat();
        }
        notifications.notify("AccountUnlocked", userId, "account_unlocked", "Tài khoản đã được mở khóa",
                "Bạn có thể sử dụng lại mọi chức năng.", null);
        events.accountChanged(u);
        afterCommit(() -> lockedAccounts.unlock(userId));
    }

    /** Khóa tin nhắn: tài khoản đang bị khóa mà spam / quấy rối quản trị viên trong lúc giải trình thì không nhắn được nữa. */
    @Transactional
    public void lockChat(Long adminId, Long userId, String reason) {
        User u = user(userId);
        if (u.getRole() == UserRole.admin) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Không thể khóa tin nhắn của quản trị viên.");
        }
        // Chỉ tài khoản đang bị khóa mới nhắn giải trình với quản trị viên, nên chỉ khi đó mới có tin nhắn để khóa
        if (u.getStatus() != UserStatus.locked) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Chỉ khóa tin nhắn được khi tài khoản đang bị khóa.");
        }
        String r = reason == null || reason.isBlank() ? null : reason.trim();
        u.lockChat(adminId, r, Instant.now());
        notifications.notify("ChatLocked", userId, "chat_locked", "Bạn đã bị khóa nhắn tin với quản trị viên",
                (r != null ? "Lý do: " + r + ". " : "") + "Các chức năng khác vẫn dùng bình thường.",
                "/locked");
        events.accountChanged(u);
    }

    @Transactional
    public void unlockChat(Long userId) {
        User u = user(userId);
        if (!u.isChatLocked()) {
            return;
        }
        u.unlockChat();
        notifications.notify("ChatUnlocked", userId, "chat_unlocked", "Bạn đã được mở khóa nhắn tin với quản trị viên",
                "Bạn có thể nhắn giải trình với quản trị viên trở lại.", "/locked");
        events.accountChanged(u);
    }

    // ----------------------------------------------------------------

    /** Chỉ ghi Redis sau khi database đã lưu xong, để hai nơi không lệch nhau khi transaction bị hủy. */
    private static void afterCommit(Runnable action) {
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                action.run();
            }
        });
    }

    private Company company(Long id) {
        return companies.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy nhà tuyển dụng."));
    }

    private User user(Long id) {
        return users.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy người dùng."));
    }
}
