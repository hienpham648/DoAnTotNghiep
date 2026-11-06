package vn.viecsv.notification.user;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

/**
 * Bản sao tài khoản của notification-service: chỉ giữ email (để gửi thư) và vai trò (để biết ai là quản trị viên).
 * Bản gốc do identity-service quản lý; bảng này chỉ được cập nhật khi nhận sự kiện identity.user.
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
    @Column(nullable = false)
    private UserRole role;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected User() {
    }

    public User(Long id, String email, UserRole role, Instant now) {
        this.id = id;
        this.email = email;
        this.role = role;
        this.updatedAt = now;
    }

    /** Ghi đè bằng thông tin mới nhất từ identity-service. */
    public void sync(String email, Instant now) {
        this.email = email;
        this.updatedAt = now;
    }

    public Long getId() { return id; }
    public String getEmail() { return email; }
    public UserRole getRole() { return role; }
}
