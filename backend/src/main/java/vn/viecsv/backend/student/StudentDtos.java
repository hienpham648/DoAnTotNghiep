package vn.viecsv.backend.student;

import jakarta.validation.Valid;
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
import vn.viecsv.backend.job.Application;
import vn.viecsv.backend.job.JobDtos.JobSummary;

public final class StudentDtos {

    private StudentDtos() {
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
                                  Instant cvUploadedAt) {
    }

    public record ProfileUpdateRequest(
            @NotBlank(message = "Vui lòng nhập họ tên.") @Size(max = 100, message = "Họ tên tối đa 100 ký tự.")
            String fullName,
            @Size(max = 20, message = "Số điện thoại tối đa 20 ký tự.")
            @Pattern(regexp = "^$|^[0-9 +().-]{8,20}$", message = "Số điện thoại không hợp lệ.")
            String phone,
            @Past(message = "Ngày sinh không hợp lệ.")
            LocalDate dateOfBirth,
            @Size(max = 200, message = "Tên trường tối đa 200 ký tự.")
            String school,
            @Size(max = 150, message = "Ngành học tối đa 150 ký tự.")
            String major,
            @Min(value = 1, message = "Năm học từ 1 đến 7.") @Max(value = 7, message = "Năm học từ 1 đến 7.")
            Integer studyYear,
            @Size(max = 1000, message = "Giới thiệu tối đa 1000 ký tự.")
            String bio,
            @Size(max = 100, message = "Tên thành phố tối đa 100 ký tự.")
            String city,
            @Size(max = 20, message = "Tối đa 20 kỹ năng.")
            List<@NotBlank @Size(max = 100, message = "Tên kỹ năng tối đa 100 ký tự.") String> skills,
            @Size(max = 28, message = "Lịch rảnh không hợp lệ.")
            List<@Valid Slot> availability) {
    }

    public record ApplyRequest(
            @NotNull(message = "Thiếu tin tuyển dụng.") Long jobId,
            @Size(max = 1000, message = "Lời nhắn tối đa 1000 ký tự.") String message) {
    }

    /** UC14: đơn ứng tuyển của sinh viên, kèm thông tin tin tuyển dụng. */
    public record MyApplication(Long id, String status, String message, String feedback, Instant appliedAt,
                                String cvFileName, JobSummary job) {
        public static MyApplication from(Application a) {
            return new MyApplication(a.getId(), a.getStatus().name(), a.getMessage(), a.getFeedback(),
                    a.getCreatedAt(), a.getCvFileName(), JobSummary.from(a.getJob()));
        }
    }
}
