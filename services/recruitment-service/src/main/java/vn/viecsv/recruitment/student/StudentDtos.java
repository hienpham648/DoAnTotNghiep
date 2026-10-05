package vn.viecsv.recruitment.student;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import vn.viecsv.recruitment.job.Application;
import vn.viecsv.recruitment.job.JobDtos.JobSummary;

public final class StudentDtos {

    private StudentDtos() {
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
