package vn.viecsv.identity.user;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import org.hibernate.annotations.ColumnTransformer;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/**
 * Hồ sơ nhà tuyển dụng (1-1 với users). Mới đăng ký thì trạng thái xác minh là pending.
 */
@Entity
@Table(name = "companies")
public class Company {

    @Id
    @Column(name = "user_id")
    private Long userId;

    // Luôn là employer; database dùng cột này trong khóa ngoại (user_id, role) để chặn gắn sai vai trò
    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(nullable = false, updatable = false)
    private UserRole role = UserRole.employer;

    @Column(name = "company_name", nullable = false)
    private String companyName;

    @Column(name = "tax_code")
    private String taxCode;

    private String industry;

    // Kiểu ENUM company_size có giá trị như '1-9', '200+' (không đặt làm tên hằng Java được),
    // nên lưu dạng chuỗi và ép kiểu khi ghi xuống database
    @Column(name = "company_size")
    @ColumnTransformer(write = "CAST(? AS company_size)")
    private String companySize;

    @Column(name = "contact_name")
    private String contactName;

    @Column(name = "contact_email")
    private String contactEmail;

    private String phone;

    private String website;

    private String address;

    private String city;

    private String description;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(name = "verification_status", nullable = false)
    private VerificationStatus verificationStatus = VerificationStatus.pending;

    @Column(name = "verified_at")
    private Instant verifiedAt;

    @Column(name = "verified_by")
    private Long verifiedBy;

    @Column(name = "reject_reason")
    private String rejectReason;

    protected Company() {
    }

    public Company(Long userId, String companyName, String phone) {
        this.userId = userId;
        this.companyName = companyName;
        this.phone = phone;
    }

    /**
     * UC17: cập nhật hồ sơ. Đã xác minh mà đổi tên hoặc mã số thuế thì phải xác minh lại;
     * đang bị từ chối mà cập nhật thì coi như gửi lại hồ sơ cho quản trị viên xét.
     */
    public void updateProfile(String companyName, String taxCode, String industry, String companySize,
                              String contactName, String contactEmail, String phone, String website,
                              String address, String city, String description) {
        boolean identityChanged = !Objects.equals(this.companyName, companyName)
                || !Objects.equals(this.taxCode, taxCode);
        if ((verificationStatus == VerificationStatus.verified && identityChanged)
                || verificationStatus == VerificationStatus.rejected) {
            verificationStatus = VerificationStatus.pending;
            verifiedAt = null;
            verifiedBy = null;
            rejectReason = null;
        }
        this.companyName = companyName;
        this.taxCode = taxCode;
        this.industry = industry;
        this.companySize = companySize;
        this.contactName = contactName;
        this.contactEmail = contactEmail;
        this.phone = phone;
        this.website = website;
        this.address = address;
        this.city = city;
        this.description = description;
    }

    public void verify(Long adminId, Instant now) {
        verificationStatus = VerificationStatus.verified;
        verifiedAt = now;
        verifiedBy = adminId;
        rejectReason = null;
    }

    /**
     * Thông tin còn thiếu để quản trị viên xét xác minh (rỗng = hồ sơ đã đủ).
     * Web kiểm tra giống hệt (lib/company.ts).
     */
    public List<String> missingForVerification() {
        List<String> missing = new ArrayList<>();
        if (isBlank(taxCode)) missing.add("mã số thuế hoặc CCCD");
        if (isBlank(address)) missing.add("địa chỉ");
        if (isBlank(city)) missing.add("thành phố");
        if (isBlank(contactName)) missing.add("người phụ trách");
        if (isBlank(phone)) missing.add("số điện thoại");
        return missing;
    }

    private static boolean isBlank(String s) {
        return s == null || s.isBlank();
    }

    public void rejectVerification(Long adminId, String reason) {
        verificationStatus = VerificationStatus.rejected;
        verifiedAt = null;
        verifiedBy = adminId;
        rejectReason = reason;
    }

    public Long getUserId() { return userId; }
    public String getCompanyName() { return companyName; }
    public String getTaxCode() { return taxCode; }
    public String getIndustry() { return industry; }
    public String getCompanySize() { return companySize; }
    public String getContactName() { return contactName; }
    public String getContactEmail() { return contactEmail; }
    public String getPhone() { return phone; }
    public String getWebsite() { return website; }
    public String getAddress() { return address; }
    public String getCity() { return city; }
    public String getDescription() { return description; }
    public VerificationStatus getVerificationStatus() { return verificationStatus; }
    public String getRejectReason() { return rejectReason; }

    public void setCompanyName(String companyName) { this.companyName = companyName; }

    /** Xóa tài khoản: bỏ mọi thông tin doanh nghiệp, tên thành "Doanh nghiệp đã xóa". */
    public void anonymize() {
        this.companyName = "Doanh nghiệp đã xóa";
        this.taxCode = null;
        this.industry = null;
        this.companySize = null;
        this.contactName = null;
        this.contactEmail = null;
        this.phone = null;
        this.website = null;
        this.address = null;
        this.city = null;
        this.description = null;
    }
    public void setPhone(String phone) { this.phone = phone; }
}
