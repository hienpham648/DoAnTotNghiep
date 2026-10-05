package vn.viecsv.communication.user;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/**
 * Bản sao tài khoản (không có mật khẩu). Bản gốc do identity-service quản lý; bảng này chỉ được cập nhật
 * khi nhận sự kiện identity.user (xem ReplicaConsumer), các phần khác của dịch vụ chỉ đọc.
 * Dùng để hiện tên, email, trạng thái khóa trong hộp thư hỗ trợ và để biết ai là quản trị viên.
 */
@Entity
@Table(name = "users")
public class User {

    /** Trùng với mã tài khoản bên identity-service (không tự sinh) */
    @Id
    private Long id;

    @Column(nullable = false)
    private String email;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(nullable = false)
    private UserRole role;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(nullable = false)
    private UserStatus status = UserStatus.unverified;

    @Column(name = "lock_reason")
    private String lockReason;

    // Khóa tin nhắn (riêng với khóa tài khoản): không nhắn được cho quản trị viên (chống spam / quấy rối)
    @Column(name = "chat_locked_at")
    private Instant chatLockedAt;

    @Column(name = "chat_lock_reason")
    private String chatLockReason;

    protected User() {
    }

    public User(Long id, String email, UserRole role) {
        this.id = id;
        this.email = email;
        this.role = role;
    }

    /** Ghi đè bằng trạng thái mới nhất từ identity-service. */
    public void sync(String email, UserStatus status, String lockReason, boolean chatLocked, String chatLockReason,
                     Instant now) {
        this.email = email;
        this.status = status;
        this.lockReason = lockReason;
        if (!chatLocked) {
            this.chatLockedAt = null;
        } else if (this.chatLockedAt == null) {
            this.chatLockedAt = now;
        }
        this.chatLockReason = chatLocked ? chatLockReason : null;
    }

    public boolean isChatLocked() { return chatLockedAt != null; }
    public String getChatLockReason() { return chatLockReason; }
    public Long getId() { return id; }
    public String getEmail() { return email; }
    public UserRole getRole() { return role; }
    public UserStatus getStatus() { return status; }
    public String getLockReason() { return lockReason; }
}
