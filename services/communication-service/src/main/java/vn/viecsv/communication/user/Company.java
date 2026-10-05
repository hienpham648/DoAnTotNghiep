package vn.viecsv.communication.user;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * Bản sao hồ sơ nhà tuyển dụng, chỉ gồm các cột cần để hiện tên người trò chuyện (tên công ty, thành phố).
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

    private String city;

    protected Company() {
    }

    public Company(Long userId, String companyName) {
        this.userId = userId;
        this.companyName = companyName;
    }

    public void sync(String companyName, String city) {
        this.companyName = companyName;
        this.city = city;
    }

    public Long getUserId() { return userId; }
    public String getCompanyName() { return companyName; }
    public String getCity() { return city; }
}
