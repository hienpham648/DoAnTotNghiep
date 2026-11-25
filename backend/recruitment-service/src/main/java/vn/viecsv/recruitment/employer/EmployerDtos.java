package vn.viecsv.recruitment.employer;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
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
import vn.viecsv.recruitment.job.JobDtos.JobSummary;

public final class EmployerDtos {

    private EmployerDtos() {
    }

    public record Dashboard(long openJobs, long pendingJobs, long pendingApplications, long acceptedApplications,
                            List<RecentApplication> recent, String verificationStatus, String rejectReason) {
    }

    /** Hồ sơ mới nhận ở trang Tổng quan: kèm mã, trường, ngành của sinh viên để hiện ảnh đại diện và một dòng giới thiệu. */
    public record RecentApplication(Long id, Long studentId, String studentName, String school, String major, Long jobId,
                                    String jobTitle, Instant appliedAt, String status, String stage, Instant viewedAt) {
    }

    /** Bảng giá đăng tin và tài khoản còn lượt đăng tin thường miễn phí hay không. */
    public record Pricing(List<TierPrice> tiers, boolean freePostAvailable, FeeRules rules) {
    }

    /** perDay: đơn giá mỗi ngày tin hiển thị (đồng). */
    public record TierPrice(String tier, int perDay) {
    }

    /**
     * Quy tắc tính phí để trang đăng tin báo giá ngay khi nhà tuyển dụng chọn.
     * imagePrice: giá cho mỗi imageUnitBytes (100 KB) của ảnh, làm tròn lên theo từng ảnh (ảnh dưới 100 KB tính 1 đơn vị).
     * Không đăng ảnh thì không tính.
     */
    public record FeeRules(int maxDays, int freePostMaxDays, int imagePrice, long imageUnitBytes, int maxImages,
                           long maxImageBytes, int minFee) {
    }

    /**
     * Một tin để nhà tuyển dụng sửa: dữ liệu đang có và những gì được phép đổi.
     *
     * @param requirements yêu cầu, mỗi dòng một ý (nguyên văn như lúc nhập)
     * @param feeLocked    tin đã tính phí (đã thanh toán hoặc dùng lượt miễn phí): không đổi được loại tin và hạn nộp
     * @param accepted     số người đã nhận; số lượng cần tuyển không được nhỏ hơn số này
     */
    public record JobEdit(JobSummary job, String description, String requirements, String benefits,
                          boolean feeLocked, long accepted, List<Long> imageSizes, String targetMajors) {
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
            @NotBlank(message = "Vui lòng chọn hình thức làm việc.")
            @Pattern(regexp = "part_time|seasonal", message = "Hình thức làm việc không hợp lệ.")
            String employmentType,
            // Loại tin; bỏ trống thì là tin thường
            @Pattern(regexp = "standard|featured|urgent", message = "Loại tin không hợp lệ.")
            String tier,
            // Tin yêu cầu ứng viên có file CV; bỏ trống thì là việc không cần CV
            Boolean cvRequired,
            @NotEmpty(message = "Chọn ít nhất một ca làm việc.")
            List<@Pattern(regexp = "morning|afternoon|evening|night", message = "Ca làm việc không hợp lệ.") String> shifts,
            @NotNull(message = "Vui lòng nhập số lượng cần tuyển.")
            @Min(value = 1, message = "Số lượng cần tuyển từ 1 đến 500.") @Max(value = 500, message = "Số lượng cần tuyển từ 1 đến 500.")
            Integer slots,
            // Hạn nộp phải sau hôm nay; kiểm tra trong EmployerService vì khi sửa tin đã tính phí thì hạn nộp giữ nguyên
            @NotNull(message = "Vui lòng chọn hạn nộp hồ sơ.")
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
            Double longitude,
            // Ngành học phù hợp, cách nhau bằng dấu phẩy (không bắt buộc)
            @Size(max = 300, message = "Ngành học phù hợp tối đa 300 ký tự.")
            String targetMajors,
            // Số giờ mỗi ca: bắt buộc khi trả lương theo giờ (kiểm tra trong EmployerService)
            @DecimalMin(value = "0.5", message = "Số giờ mỗi ca từ 0,5 đến 12.") @DecimalMax(value = "12", message = "Số giờ mỗi ca từ 0,5 đến 12.")
            Double hoursPerShift,
            @NotNull(message = "Vui lòng nhập số buổi mỗi tuần.")
            @Min(value = 1, message = "Số buổi mỗi tuần từ 1 đến 7.") @Max(value = 7, message = "Số buổi mỗi tuần từ 1 đến 7.")
            Integer daysMin,
            @NotNull(message = "Vui lòng nhập số buổi mỗi tuần.")
            @Min(value = 1, message = "Số buổi mỗi tuần từ 1 đến 7.") @Max(value = 7, message = "Số buổi mỗi tuần từ 1 đến 7.")
            Integer daysMax) {
    }

    /**
     * Ứng viên của một tin (thông tin hồ sơ sinh viên kèm theo đơn).
     * Hồ sơ là hồ sơ hiện tại của sinh viên; riêng CV là bản chụp lúc nộp (cvFileName null = nộp không kèm CV).
     * rating, reviewCount: điểm trung bình và số lượt nhà tuyển dụng đã đánh giá sinh viên này (rating null khi chưa có).
     */
    public record Applicant(Long id, String status, String message, String feedback, Instant appliedAt,
                            String studentName, String email, String phone, String school, String major,
                            Integer studyYear, String city, LocalDate dateOfBirth, String bio, List<String> skills,
                            List<String> availability, String cvFileName,
                            Long studentId, Double rating, long reviewCount, String stage,
                            Instant interviewInvitedAt, boolean schoolVerified, String profileKind,
                            Integer graduationYear, Instant completedAt) {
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
