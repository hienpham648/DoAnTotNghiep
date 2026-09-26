package vn.viecsv.backend.employer;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import vn.viecsv.backend.job.JobDtos.JobSummary;

public final class EmployerDtos {

    private EmployerDtos() {
    }

    public record Dashboard(long openJobs, long pendingJobs, long pendingApplications, long acceptedApplications,
                            List<RecentApplication> recent, String verificationStatus, String rejectReason) {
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
            @Pattern(regexp = "^$|^\\d{10}(-\\d{3})?$", message = "Mã số thuế gồm 10 số, hoặc 10 số kèm -3 số của chi nhánh.")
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
            @Pattern(regexp = "^$|^[0-9 +().-]{8,20}$", message = "Số điện thoại không hợp lệ.")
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

    public record RecentApplication(Long id, String studentName, Long jobId, String jobTitle, Instant appliedAt,
                                    String status) {
    }

    /** Tin của nhà tuyển dụng kèm số ứng viên. */
    public record MyJob(JobSummary job, long applicants, long accepted) {
    }

    public record JobCreateRequest(
            @NotBlank(message = "Vui lòng nhập vị trí tuyển dụng.") @Size(max = 200, message = "Vị trí tối đa 200 ký tự.")
            String title,
            @NotNull(message = "Vui lòng chọn ngành nghề.")
            Integer categoryId,
            @NotBlank(message = "Vui lòng chọn thành phố.") @Size(max = 100)
            String city,
            @NotBlank(message = "Vui lòng nhập địa chỉ làm việc.") @Size(max = 255, message = "Địa chỉ tối đa 255 ký tự.")
            String address,
            @NotNull(message = "Vui lòng nhập lương tối thiểu.") @Min(value = 1000, message = "Lương tối thiểu không hợp lệ.")
            Integer salaryMin,
            @NotNull(message = "Vui lòng nhập lương tối đa.") @Max(value = 100_000_000, message = "Lương tối đa không hợp lệ.")
            Integer salaryMax,
            @NotBlank @Pattern(regexp = "hour|shift|month", message = "Đơn vị lương không hợp lệ.")
            String salaryUnit,
            @NotEmpty(message = "Chọn ít nhất một ca làm việc.")
            List<@Pattern(regexp = "morning|afternoon|evening|night", message = "Ca làm việc không hợp lệ.") String> shifts,
            @NotNull(message = "Vui lòng nhập số lượng cần tuyển.")
            @Min(value = 1, message = "Số lượng cần tuyển từ 1 đến 500.") @Max(value = 500, message = "Số lượng cần tuyển từ 1 đến 500.")
            Integer slots,
            @NotNull(message = "Vui lòng chọn hạn nộp hồ sơ.") @Future(message = "Hạn nộp phải sau hôm nay.")
            LocalDate deadline,
            @NotBlank(message = "Vui lòng nhập mô tả công việc.") @Size(max = 5000, message = "Mô tả tối đa 5000 ký tự.")
            String description,
            @Size(max = 3000, message = "Yêu cầu tối đa 3000 ký tự.")
            String requirements,
            @Size(max = 3000, message = "Quyền lợi tối đa 3000 ký tự.")
            String benefits,
            // Vị trí nơi làm việc trên bản đồ, không bắt buộc (có thì phải đủ cả hai)
            @DecimalMin(value = "-90", message = "Vị trí không hợp lệ.") @DecimalMax(value = "90", message = "Vị trí không hợp lệ.")
            Double latitude,
            @DecimalMin(value = "-180", message = "Vị trí không hợp lệ.") @DecimalMax(value = "180", message = "Vị trí không hợp lệ.")
            Double longitude) {
    }

    /** Ứng viên của một tin (thông tin hồ sơ sinh viên kèm theo đơn). */
    public record Applicant(Long id, String status, String message, String feedback, Instant appliedAt,
                            String studentName, String email, String phone, String school, String major,
                            List<String> availability, String cvFileName) {
    }

    public record JobApplicants(JobSummary job, long accepted, List<Applicant> applicants) {
    }

    public record ReviewRequest(
            @NotBlank @Pattern(regexp = "accepted|rejected", message = "Quyết định không hợp lệ.")
            String decision,
            @Size(max = 1000, message = "Phản hồi tối đa 1000 ký tự.")
            String feedback) {
    }
}
