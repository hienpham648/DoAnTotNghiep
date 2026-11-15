package vn.viecsv.identity.account;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

/** Một yêu cầu xóa tài khoản: pending (chờ duyệt) → approved (chờ nhập OTP) → done, hoặc rejected / cancelled. */
@Entity
@Table(name = "account_deletion_requests")
public class DeletionRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(nullable = false)
    private String reason;

    @Column(nullable = false)
    private String status = "pending";

    @Column(name = "admin_note")
    private String adminNote;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "decided_at")
    private Instant decidedAt;

    @Column(name = "decided_by")
    private Long decidedBy;

    @Column(name = "done_at")
    private Instant doneAt;

    protected DeletionRequest() {
    }

    public DeletionRequest(Long userId, String reason, Instant now) {
        this.userId = userId;
        this.reason = reason;
        this.createdAt = now;
    }

    public void approve(Long adminId, String note, Instant now) {
        status = "approved";
        adminNote = note;
        decidedBy = adminId;
        decidedAt = now;
    }

    public void reject(Long adminId, String note, Instant now) {
        status = "rejected";
        adminNote = note;
        decidedBy = adminId;
        decidedAt = now;
    }

    public void cancel() { status = "cancelled"; }

    public void done(Instant now) {
        status = "done";
        doneAt = now;
    }

    public boolean isOpen() { return "pending".equals(status) || "approved".equals(status); }

    public Long getId() { return id; }
    public Long getUserId() { return userId; }
    public String getReason() { return reason; }
    public String getStatus() { return status; }
    public String getAdminNote() { return adminNote; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getDecidedAt() { return decidedAt; }
    public Instant getDoneAt() { return doneAt; }
}
