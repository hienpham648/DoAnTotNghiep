package vn.viecsv.recruitment.job;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.Instant;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import vn.viecsv.recruitment.job.JobEnums.ApplicationStatus;
import vn.viecsv.recruitment.user.StudentProfile;

/**
 * Đơn ứng tuyển của sinh viên vào một tin tuyển dụng.
 */
@Entity
@Table(name = "applications")
public class Application {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "job_id")
    private Job job;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "student_id")
    private StudentProfile student;

    private String message;

    /** Bản chụp CV lúc ứng tuyển (không đổi khi sinh viên đổi CV sau này) */
    @Column(name = "cv_file_key")
    private String cvFileKey;

    @Column(name = "cv_file_name")
    private String cvFileName;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(nullable = false)
    private ApplicationStatus status = ApplicationStatus.pending;

    private String feedback;

    @Column(name = "reviewed_at")
    private Instant reviewedAt;

    /** Lần đầu nhà tuyển dụng mở danh sách ứng viên có đơn này */
    @Column(name = "viewed_at")
    private Instant viewedAt;

    /**
     * Trạng thái nhà tuyển dụng gắn khi hồ sơ còn chờ (giống TopCV): reviewed (đã xem xét), interviewed (đã phỏng vấn);
     * null là chưa gắn. Đã tuyển dụng / đã từ chối ghi ở status.
     */
    private String stage;

    @Column(name = "stage_at")
    private Instant stageAt;

    /** Lần gần nhất nhà tuyển dụng gửi email mời phỏng vấn */
    @Column(name = "interview_invited_at")
    private Instant interviewInvitedAt;

    /** Lúc sinh viên rút hồ sơ và lý do (chỉ có khi status là cancelled) */
    @Column(name = "cancelled_at")
    private Instant cancelledAt;

    @Column(name = "cancel_reason")
    private String cancelReason;

    /** Lúc công việc hoàn thành (hai bên xác nhận làm xong), review-service báo qua sự kiện review.work_done; null là chưa xong */
    @Column(name = "completed_at")
    private Instant completedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected Application() {
    }

    /**
     * @param cvFileKey khóa bản chụp CV (file riêng của đơn này, null nếu sinh viên chưa có CV)
     */
    public Application(Job job, StudentProfile student, String message, String cvFileKey, String cvFileName,
                       Instant createdAt) {
        this.job = job;
        this.student = student;
        this.message = message;
        this.cvFileKey = cvFileKey;
        this.cvFileName = cvFileKey == null ? null : cvFileName;
        this.createdAt = createdAt;
    }

    /** Sinh viên rút hồ sơ khi đơn còn chờ. Bản chụp CV bị xóa nên bỏ luôn khóa file. */
    public void cancel(String reason, Instant now) {
        status = ApplicationStatus.cancelled;
        cancelReason = reason;
        cancelledAt = now;
        cvFileKey = null;
    }

    public void review(ApplicationStatus decision, String feedback, Instant now) {
        this.status = decision;
        this.feedback = feedback;
        this.reviewedAt = now;
        if (viewedAt == null) {
            viewedAt = now;
        }
    }

    /** Ghi nhận lần đầu nhà tuyển dụng xem đơn. Trả về true nếu đây là lần đầu. */
    public boolean markViewed(Instant now) {
        if (viewedAt != null) {
            return false;
        }
        viewedAt = now;
        return true;
    }

    /** Nhà tuyển dụng gắn trạng thái cho hồ sơ đang chờ: reviewed hoặc interviewed. */
    public void changeStage(String stage, Instant now) {
        markViewed(now);
        this.stage = stage;
        this.stageAt = now;
    }

    /** Đánh dấu công việc đã hoàn thành. Trả về true nếu đây là lần đầu. */
    public boolean markCompleted(Instant at) {
        if (completedAt != null) {
            return false;
        }
        completedAt = at;
        return true;
    }

    public void markInterviewInvited(Instant now) {
        markViewed(now);
        this.interviewInvitedAt = now;
    }

    public Long getId() { return id; }
    public Job getJob() { return job; }
    public StudentProfile getStudent() { return student; }
    public String getMessage() { return message; }
    public String getCvFileKey() { return cvFileKey; }
    public String getCvFileName() { return cvFileName; }
    public ApplicationStatus getStatus() { return status; }
    public String getFeedback() { return feedback; }
    public Instant getReviewedAt() { return reviewedAt; }
    public Instant getViewedAt() { return viewedAt; }
    public String getStage() { return stage; }
    public Instant getStageAt() { return stageAt; }
    public Instant getInterviewInvitedAt() { return interviewInvitedAt; }
    public Instant getCancelledAt() { return cancelledAt; }
    public Instant getCompletedAt() { return completedAt; }
    public String getCancelReason() { return cancelReason; }
    public Instant getCreatedAt() { return createdAt; }
}
