package vn.viecsv.communication.user;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * Bản sao tên quản trị viên, để hiện tên người trả lời trong hộp thư hỗ trợ.
 * Cập nhật khi nhận sự kiện identity.user của tài khoản vai trò admin.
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

    public AdminProfile(Long userId, String fullName) {
        this.userId = userId;
        this.fullName = fullName;
    }

    public void setFullName(String fullName) { this.fullName = fullName; }

    public Long getUserId() { return userId; }
    public String getFullName() { return fullName; }
}
