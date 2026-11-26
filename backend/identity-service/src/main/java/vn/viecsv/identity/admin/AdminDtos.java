package vn.viecsv.identity.admin;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import vn.viecsv.identity.user.Company;
import vn.viecsv.identity.user.VerificationStatus;

public final class AdminDtos {

    private AdminDtos() {
    }

    public record UserRow(Long id, String name, String email, String role, String status, Instant createdAt,
                          String lockReason, boolean chatLocked, String chatLockReason, boolean deleted) {
    }

    /** Thông tin công ty trả về sau khi xác minh / từ chối (không có mã số thuế). */
    public record CompanyInfo(Long id, String name, String industry, String size, String address, String city,
                              String description, String contactName, String contactEmail, String phone,
                              String website, boolean verified, String verificationStatus, String rejectReason) {

        public static CompanyInfo from(Company c) {
            return new CompanyInfo(c.getUserId(), c.getCompanyName(), c.getIndustry(), c.getCompanySize(),
                    c.getAddress(), c.getCity(), c.getDescription(), c.getContactName(), c.getContactEmail(),
                    c.getPhone(), c.getWebsite(),
                    c.getVerificationStatus() == VerificationStatus.verified,
                    c.getVerificationStatus().name(), c.getRejectReason());
        }
    }

    public record ReasonRequest(
            @NotBlank(message = "Vui lòng nhập lý do.") @Size(max = 500, message = "Lý do tối đa 500 ký tự.")
            String reason) {
    }

    public record LockRequest(
            @Size(max = 500, message = "Lý do tối đa 500 ký tự.")
            String reason) {
    }
}
