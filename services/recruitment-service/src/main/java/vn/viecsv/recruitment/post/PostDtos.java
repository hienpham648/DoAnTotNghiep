package vn.viecsv.recruitment.post;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import vn.viecsv.recruitment.user.Skill;
import vn.viecsv.recruitment.user.StudentProfile;

public final class PostDtos {

    private PostDtos() {
    }

    /**
     * Tin tìm việc hiển thị công khai. Không có email, số điện thoại, CV:
     * các thông tin này chỉ nhà tuyển dụng / quản trị viên lấy được qua API riêng.
     */
    public record PostSummary(Long id, String title, String description, Integer categoryId, String category,
                              String city, Integer expectedSalary, String salaryUnit, List<String> shifts,
                              boolean hasCv, Instant postedAt, String status, String rejectReason,
                              Long studentId, String studentName, String school, String major, Integer studyYear,
                              List<String> skills, boolean mine) {
        /** mine: người đang xem là chủ tin (chỉ tính ở trang chi tiết; danh sách luôn là false). */
        public static PostSummary from(StudentPost p) {
            return from(p, false);
        }

        public static PostSummary from(StudentPost p, boolean mine) {
            StudentProfile s = p.getStudent();
            return new PostSummary(p.getId(), p.getTitle(), p.getDescription(), p.getCategory().getId(),
                    p.getCategory().getName(), p.getCity(), p.getExpectedSalary(),
                    p.getSalaryUnit() == null ? null : p.getSalaryUnit().name(),
                    p.getShifts().stream().sorted().map(Enum::name).toList(), p.getCvFileKey() != null,
                    p.getCreatedAt(), p.getStatus().name(), p.getRejectReason(),
                    s.getUserId(), s.getFullName(), s.getSchool(), s.getMajor(), s.getStudyYear(),
                    s.getSkills().stream().map(Skill::getName).toList(), mine);
        }
    }

    public record PostCreateRequest(
            @NotBlank(message = "Vui lòng nhập tiêu đề.") @Size(max = 200, message = "Tiêu đề tối đa 200 ký tự.")
            String title,
            @NotNull(message = "Vui lòng chọn ngành nghề muốn làm.")
            Integer categoryId,
            @NotBlank(message = "Vui lòng chọn thành phố.") @Size(max = 100)
            String city,
            @NotEmpty(message = "Chọn ít nhất một ca có thể làm.")
            List<@Pattern(regexp = "morning|afternoon|evening|night", message = "Ca làm việc không hợp lệ.") String> shifts,
            @Min(value = 1000, message = "Mức lương mong muốn không hợp lệ.") @Max(value = 100_000_000, message = "Mức lương mong muốn không hợp lệ.")
            Integer expectedSalary,
            @Pattern(regexp = "^$|^(hour|shift|month)$", message = "Đơn vị lương không hợp lệ.")
            String salaryUnit,
            @NotBlank(message = "Vui lòng giới thiệu ngắn về bản thân và công việc mong muốn.")
            @Size(max = 3000, message = "Giới thiệu tối đa 3000 ký tự.")
            String description) {
    }

    /** Thông tin liên hệ sinh viên (chỉ nhà tuyển dụng / quản trị viên). */
    public record Contact(String name, String email, String phone) {
    }
}
