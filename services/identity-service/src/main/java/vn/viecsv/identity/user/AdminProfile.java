package vn.viecsv.identity.user;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * Hồ sơ quản trị viên (1-1 với users). Hiện chỉ đọc tên để hiển thị sau khi đăng nhập.
 */
@Entity
@Table(name = "admin_profiles")
public class AdminProfile {

    @Id
    @Column(name = "user_id")
    private Long userId;

    @Column(name = "full_name", nullable = false)
    private String fullName;

    protected AdminProfile() {
    }

    public Long getUserId() { return userId; }
    public String getFullName() { return fullName; }
}
