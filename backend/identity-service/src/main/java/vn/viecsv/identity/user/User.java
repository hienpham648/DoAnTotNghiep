package vn.viecsv.identity.user;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import org.hibernate.annotations.DynamicUpdate;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/*
 * @DynamicUpdate: chỉ ghi những cột thật sự thay đổi. Nếu ghi lại cả email và role (nằm trong chỉ mục duy nhất)
 * thì PostgreSQL xin khóa mạnh nhất trên dòng, xung đột với khóa của lệnh thêm refresh_tokens trong cùng giao dịch,
 * nên nhiều lần đăng nhập cùng lúc vào một tài khoản bị deadlock.
 */
@Entity
@Table(name = "users")
@DynamicUpdate
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String email;

    @Column(name = "password_hash", nullable = false)
    private String passwordHash;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(nullable = false)
    private UserRole role;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(nullable = false)
    private UserStatus status = UserStatus.unverified;

    @Column(name = "email_verified_at")
    private Instant emailVerifiedAt;

    @Column(name = "last_login_at")
    private Instant lastLoginAt;

    @Column(name = "locked_at")
    private Instant lockedAt;

    @Column(name = "locked_by")
    private Long lockedBy;

    @Column(name = "lock_reason")
    private String lockReason;

    // Khóa tin nhắn (riêng với khóa tài khoản): không nhắn được cho quản trị viên (chống spam / quấy rối)
    @Column(name = "chat_locked_at")
    private Instant chatLockedAt;

    @Column(name = "chat_locked_by")
    private Long chatLockedBy;

    @Column(name = "chat_lock_reason")
    private String chatLockReason;

    // Database tự đặt khi thêm dòng
    /** Khóa file ảnh đại diện trong kho lưu file; null là dùng hình mặc định theo vai trò */
    @Column(name = "avatar_key")
    private String avatarKey;

    @Column(name = "avatar_type")
    private String avatarType;

    /** Số thứ tự hình có sẵn (trong bộ hình của vai trò) được gán ngẫu nhiên lúc đăng ký; null là dùng hình mặc định chung */
    @Column(name = "default_avatar")
    private Integer defaultAvatar;

    @Column(name = "created_at", insertable = false, updatable = false)
    private Instant createdAt;

    /** Lúc tài khoản bị xóa theo yêu cầu (null là chưa xóa) */
    @Column(name = "deleted_at")
    private Instant deletedAt;

    /** Email trước khi xóa tài khoản, giữ lại cho quản trị viên xem (cột email đã đổi thành địa chỉ không dùng được) */
    @Column(name = "deleted_email")
    private String deletedEmail;

    // Lúc người dùng đồng ý Điều khoản sử dụng và Chính sách bảo mật khi đăng ký, kèm phiên bản văn bản đã đồng ý
    @Column(name = "terms_accepted_at")
    private Instant termsAcceptedAt;

    @Column(name = "terms_version")
    private String termsVersion;

    protected User() {
    }

    public User(String email, String passwordHash, UserRole role) {
        this.email = email;
        this.passwordHash = passwordHash;
        this.role = role;
    }

    public void acceptTerms(String version, Instant at) {
        this.termsVersion = version;
        this.termsAcceptedAt = at;
    }

    public void markEmailVerified(Instant at) {
        this.status = UserStatus.active;
        this.emailVerifiedAt = at;
    }

    public void recordLogin(Instant at) {
        this.lastLoginAt = at;
    }

    public void lock(Long adminId, String reason, Instant now) {
        this.status = UserStatus.locked;
        this.lockedAt = now;
        this.lockedBy = adminId;
        this.lockReason = reason;
    }

    /** Mở khóa: về trạng thái hoạt động nếu đã xác thực email, ngược lại về chưa xác thực. */
    /**
     * Xóa tài khoản theo yêu cầu: ẩn danh (email đổi thành địa chỉ không dùng được, mật khẩu ngẫu nhiên, bỏ ảnh),
     * khóa lại để không dùng được nữa. Không xóa dòng để các đánh giá, tin nhắn, giao dịch liên quan người khác còn nguyên.
     */
    public void markDeleted(String randomPasswordHash, Instant now) {
        this.deletedEmail = this.email;
        this.email ="deleted-" + id + "@viecsv.invalid";
        this.passwordHash = randomPasswordHash;
        this.status = UserStatus.locked;
        this.lockedAt = now;
        this.lockedBy = null;
        this.lockReason = "Tài khoản đã xóa";
        this.avatarKey = null;
        this.avatarType = null;
        this.deletedAt = now;
    }

    public boolean isDeleted() { return deletedAt != null; }
    public String getDeletedEmail() { return deletedEmail; }

    public void unlock() {
        this.status = emailVerifiedAt != null ? UserStatus.active : UserStatus.unverified;
        this.lockedAt = null;
        this.lockedBy = null;
        this.lockReason = null;
    }

    public void lockChat(Long adminId, String reason, Instant now) {
        this.chatLockedAt = now;
        this.chatLockedBy = adminId;
        this.chatLockReason = reason;
    }

    public void unlockChat() {
        this.chatLockedAt = null;
        this.chatLockedBy = null;
        this.chatLockReason = null;
    }

    public boolean isChatLocked() { return chatLockedAt != null; }
    public String getChatLockReason() { return chatLockReason; }

    public void setAvatar(String key, String type) {
        this.avatarKey = key;
        this.avatarType = type;
    }

    public void clearAvatar() {
        this.avatarKey = null;
        this.avatarType = null;
    }

    public void assignDefaultAvatar(Integer number) {
        this.defaultAvatar = number;
    }

    public Integer getDefaultAvatar() { return defaultAvatar; }
    public String getAvatarKey() { return avatarKey; }
    public String getAvatarType() { return avatarType; }
    public Long getId() { return id; }
    public String getEmail() { return email; }
    public String getPasswordHash() { return passwordHash; }
    public UserRole getRole() { return role; }
    public UserStatus getStatus() { return status; }
    public Instant getEmailVerifiedAt() { return emailVerifiedAt; }
    public String getLockReason() { return lockReason; }
    public Instant getCreatedAt() { return createdAt; }

    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }
}
