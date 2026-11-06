package vn.viecsv.common.events;

/**
 * Toàn bộ hồ sơ hiện tại của một doanh nghiệp (topic identity.company). Phát mỗi khi hồ sơ thay đổi
 * hoặc quản trị viên xác minh / từ chối. Bên nhận ghi đè bản sao của mình.
 *
 * @param verificationStatus pending, verified hoặc rejected
 */
public record CompanyEvent(Long userId, String email, String companyName, String taxCode, String industry,
                           String companySize, String contactName, String contactEmail, String phone,
                           String website, String address, String city, String description,
                           String verificationStatus, String rejectReason) {
}
