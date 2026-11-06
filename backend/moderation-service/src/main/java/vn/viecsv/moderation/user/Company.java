package vn.viecsv.moderation.user;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

/**
 * Bản sao tên công ty của moderation-service (hiện người gửi góp ý cho quản trị viên).
 * Bản gốc do identity-service quản lý; bảng này chỉ được cập nhật khi nhận sự kiện identity.company.
 */
@Entity
@Table(name = "companies")
public class Company {

    @Id
    @Column(name = "user_id")
    private Long userId;

    @Column(name = "company_name", nullable = false)
    private String companyName;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected Company() {
    }

    public Company(Long userId, String companyName, Instant now) {
        this.userId = userId;
        this.companyName = companyName;
        this.updatedAt = now;
    }

    public void rename(String companyName, Instant now) {
        this.companyName = companyName;
        this.updatedAt = now;
    }

    public Long getUserId() { return userId; }
    public String getCompanyName() { return companyName; }
}
