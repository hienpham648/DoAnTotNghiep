package vn.viecsv.backend.admin;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import vn.viecsv.backend.job.JobDtos.CompanyInfo;
import vn.viecsv.backend.job.JobDtos.JobSummary;

public final class AdminDtos {

    private AdminDtos() {
    }

    /** UC28: số liệu tổng quan. */
    public record Dashboard(long students, long employers, long openJobs, long applications, long pendingPosts,
                            List<JobSummary> pendingJobs, List<CategoryCount> applicationsByCategory,
                            List<CompanyInfo> companiesToVerify) {
    }

    public record CategoryCount(String name, long count) {
    }

    /** Tin chờ / đã kiểm duyệt, kèm mô tả để quản trị viên đọc trước khi duyệt. */
    public record ReviewJob(JobSummary job, String description) {
    }

    public record UserRow(Long id, String name, String email, String role, String status, Instant createdAt,
                          String lockReason, boolean chatLocked, String chatLockReason) {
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
