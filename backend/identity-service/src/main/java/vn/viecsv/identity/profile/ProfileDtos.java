package vn.viecsv.identity.profile;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/**
 * Dữ liệu vào / ra của hồ sơ sinh viên (UC11) và hồ sơ doanh nghiệp (UC17).
 */
public final class ProfileDtos {

    private ProfileDtos() {
    }

    public record Slot(
            @NotNull @Min(value = 1, message = "Ngày trong tuần không hợp lệ.") @Max(value = 7, message = "Ngày trong tuần không hợp lệ.")
            Integer day,
            @NotBlank @Pattern(regexp = "morning|afternoon|evening|night", message = "Buổi không hợp lệ.")
            String shift) {
    }

    /** UC11: hồ sơ sinh viên. */
    public record ProfileResponse(String fullName, String email, String phone, LocalDate dateOfBirth, String school,
                                  String major, Integer studyYear, String city, String bio, List<String> skills,
                                  List<Slot> availability, String cvFileName,
                                  Instant cvUploadedAt, boolean searchable, boolean schoolVerified, String profileKind,
                                  Integer graduationYear) {
    }

    public record SearchableRequest(boolean searchable) {
    }

    public record ProfileUpdateRequest(
            @NotBlank(message = "Vui lòng nhập họ tên.") @Size(max = 100, message = "Họ tên tối đa 100 ký tự.")
            String fullName,
            @Size(max = 20, message = "Số điện thoại tối đa 20 ký tự.")
            @ValidPhone
            String phone,
            @Past(message = "Ngày sinh không hợp lệ.")
            LocalDate dateOfBirth,
            @Size(max = 200, message = "Tên trường tối đa 200 ký tự.")
            String school,
            @Size(max = 150, message = "Ngành học tối đa 150 ký tự.")
            String major,
            @Min(value = 1, message = "Năm học từ 1 đến 7.") @Max(value = 7, message = "Năm học từ 1 đến 7.")
            Integer studyYear,
            @Pattern(regexp = "^$|^(graduate|free)$", message = "Loại tài khoản không hợp lệ.")
            String profileKind,
            @Min(value = 1980, message = "Năm tốt nghiệp không hợp lệ.") @Max(value = 2100, message = "Năm tốt nghiệp không hợp lệ.")
            Integer graduationYear,
            @Size(max = 1000, message = "Giới thiệu tối đa 1000 ký tự.")
            String bio,
            @Size(max = 100, message = "Tên thành phố tối đa 100 ký tự.")
            String city,
            @Size(max = 20, message = "Tối đa 20 kỹ năng.")
            List<@NotBlank @Size(max = 100, message = "Tên kỹ năng tối đa 100 ký tự.") String> skills,
            @Size(max = 28, message = "Lịch rảnh không hợp lệ.")
            List<@Valid Slot> availability) {
    }

    /** UC17: hồ sơ doanh nghiệp (chỉ chủ doanh nghiệp xem được, có mã số thuế và email đăng nhập). */
    public record CompanyProfile(String companyName, String accountEmail, String taxCode, String industry,
                                 String companySize, String contactName, String contactEmail, String phone,
                                 String website, String address, String city, String description,
                                 String verificationStatus, String rejectReason) {
    }

    public record CompanyProfileUpdate(
            @NotBlank(message = "Vui lòng nhập tên doanh nghiệp.") @Size(max = 200, message = "Tên doanh nghiệp tối đa 200 ký tự.")
            String companyName,
            // Cửa hàng, hộ kinh doanh chưa có mã số thuế riêng thì nhập số CCCD (12 số) của chủ cửa hàng
            @NotBlank(message = "Vui lòng nhập mã số thuế công ty hoặc số CCCD.")
            @Pattern(regexp = "^\\d{10}(-\\d{3})?$|^\\d{12}$",
                    message = "Mã số thuế gồm 10 số (hoặc 10 số kèm -3 số của chi nhánh); số CCCD gồm 12 số.")
            String taxCode,
            @Size(max = 100, message = "Lĩnh vực tối đa 100 ký tự.")
            String industry,
            @Pattern(regexp = "^$|^(1-9|10-49|50-199|200\\+)$", message = "Quy mô không hợp lệ.")
            String companySize,
            @NotBlank(message = "Vui lòng nhập tên người phụ trách tuyển dụng.")
            @Size(max = 100, message = "Tên người phụ trách tối đa 100 ký tự.")
            String contactName,
            @Email(message = "Email liên hệ không hợp lệ.") @Size(max = 255, message = "Email liên hệ quá dài.")
            String contactEmail,
            @NotBlank(message = "Vui lòng nhập số điện thoại liên hệ.")
            @Size(max = 20, message = "Số điện thoại tối đa 20 ký tự.")
            @ValidPhone
            String phone,
            @Size(max = 255, message = "Website tối đa 255 ký tự.")
            @Pattern(regexp = "^$|^(https?://)?[\\w.-]+\\.[a-zA-Z]{2,}(/\\S*)?$", message = "Website không hợp lệ, ví dụ: moclan.vn")
            String website,
            @NotBlank(message = "Vui lòng nhập địa chỉ.")
            @Size(max = 255, message = "Địa chỉ tối đa 255 ký tự.")
            String address,
            @NotBlank(message = "Vui lòng chọn thành phố.")
            @Size(max = 100, message = "Thành phố tối đa 100 ký tự.")
            String city,
            @Size(max = 2000, message = "Mô tả tối đa 2000 ký tự.")
            String description) {
    }
}
