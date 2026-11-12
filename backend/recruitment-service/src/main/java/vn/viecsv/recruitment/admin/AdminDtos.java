package vn.viecsv.recruitment.admin;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;
import vn.viecsv.recruitment.job.JobChanges.Change;
import vn.viecsv.recruitment.job.JobDtos.CompanyInfo;
import vn.viecsv.recruitment.job.JobDtos.JobSummary;

public final class AdminDtos {

    private AdminDtos() {
    }

    /** UC28: số liệu tổng quan. */
    /** paidPayments, revenue: null khi payment-service tạm ngừng (không lấy được số liệu). */
    public record Dashboard(long students, long employers, long openJobs, long applications,
                            List<JobSummary> pendingJobs, List<CategoryCount> applicationsByCategory,
                            List<CompanyInfo> companiesToVerify,
                            long awaitingPaymentJobs, Long paidPayments, Long revenue) {
    }

    public record CategoryCount(String name, long count) {
    }

    /**
     * Tin chờ / đã kiểm duyệt, kèm nội dung để quản trị viên đọc trước khi duyệt.
     *
     * @param edited  tin đã được nhà tuyển dụng sửa sau lần quản trị viên xem gần nhất
     * @param changes các mục đã đổi so với bản quản trị viên đã xem (rỗng nếu sửa mà không đổi gì)
     */
    public record ReviewJob(JobSummary job, String description, String requirements, String benefits,
                            boolean edited, List<Change> changes, int imageCount, String targetMajors) {
    }

    public record ReasonRequest(
            @NotBlank(message = "Vui lòng nhập lý do.") @Size(max = 500, message = "Lý do tối đa 500 ký tự.")
            String reason) {
    }
}
