package vn.viecsv.recruitment.student;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import vn.viecsv.recruitment.job.Application;
import vn.viecsv.recruitment.job.JobEnums.ApplicationStatus;
import vn.viecsv.recruitment.user.Company;
import vn.viecsv.recruitment.job.JobDtos.JobSummary;

public final class StudentDtos {

    private StudentDtos() {
    }

    public record ApplyRequest(
            @NotNull(message = "Thiếu tin tuyển dụng.") Long jobId,
            @Size(max = 1000, message = "Lời nhắn tối đa 1000 ký tự.") String message) {
    }

    /** UC14: đơn ứng tuyển của sinh viên, kèm thông tin tin tuyển dụng. */
    /**
     * Một đơn đã nộp của sinh viên.
     *
     * @param viewedAt           lúc nhà tuyển dụng xem hồ sơ lần đầu (null là chưa xem)
     * @param stage              trạng thái nhà tuyển dụng gắn khi hồ sơ còn chờ: reviewed, interviewed (null là chưa gắn)
     * @param interviewInvitedAt lần gần nhất nhà tuyển dụng gửi email mời phỏng vấn
     * @param contact            cách liên hệ nhà tuyển dụng, chỉ có khi đã được nhận
     */
    public record MyApplication(Long id, String status, String message, String feedback, Instant appliedAt,
                                String cvFileName, JobSummary job, Instant viewedAt, String stage,
                                Instant interviewInvitedAt, EmployerContact contact) {
        public static MyApplication from(Application a) {
            return new MyApplication(a.getId(), a.getStatus().name(), a.getMessage(), a.getFeedback(),
                    a.getCreatedAt(), a.getCvFileName(), JobSummary.from(a.getJob()), a.getViewedAt(),
                    a.getStage(), a.getInterviewInvitedAt(),
                    a.getStatus() == ApplicationStatus.accepted ? EmployerContact.of(a.getJob().getCompany()) : null);
        }
    }

    /**
     * Một lần nhà tuyển dụng xem hồ sơ (trang "Lượt xem hồ sơ" của sinh viên).
     *
     * @param source application: xem hồ sơ ứng tuyển tin jobId; search: xem qua mục Tìm ứng viên (jobId null)
     */
    public record Viewer(Long companyId, String companyName, Long jobId, String jobTitle, Instant viewedAt,
                         String source) {
        public static Viewer from(Application a) {
            return new Viewer(a.getJob().getCompany().getUserId(), a.getJob().getCompany().getCompanyName(),
                    a.getJob().getId(), a.getJob().getTitle(), a.getViewedAt(), "application");
        }
    }

    /**
     * Lời mời ứng tuyển nhà tuyển dụng gửi qua mục Tìm ứng viên.
     *
     * @param applied sinh viên đã ứng tuyển tin này
     * @param open    tin còn nhận hồ sơ
     */
    public record JobInvite(Long companyId, String companyName, Long jobId, String jobTitle, Instant invitedAt,
                            boolean applied, boolean open) {
    }

    /** Người phụ trách, số điện thoại, email, địa chỉ của nhà tuyển dụng (lấy từ hồ sơ doanh nghiệp). */
    public record EmployerContact(String contactName, String phone, String email, String address) {
        static EmployerContact of(Company c) {
            return new EmployerContact(c.getContactName(), c.getPhone(),
                    c.getContactEmail() != null ? c.getContactEmail() : c.getEmail(), c.getAddress());
        }
    }
}
