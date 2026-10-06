package vn.viecsv.recruitment.feedback;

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
import vn.viecsv.recruitment.user.Company;

/**
 * Góp ý của nhà tuyển dụng gửi quản trị viên: đề xuất thêm ngành nghề mới hoặc góp ý khác về hệ thống.
 */
@Entity
@Table(name = "feedbacks")
public class Feedback {

    /** category: đề xuất thêm ngành nghề mới; city: đề xuất thêm địa điểm mới; other: góp ý khác. */
    public enum FeedbackKind { category, city, other }

    /** pending: chờ quản trị viên xem; accepted: đã tiếp nhận; declined: không tiếp nhận. */
    public enum FeedbackStatus { pending, accepted, declined }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "company_id")
    private Company company;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(nullable = false)
    private FeedbackKind kind;

    /** Tên ngành nghề / địa điểm đề xuất; loại other không có */
    @Column(name = "suggested_name")
    private String suggestedName;

    @Column(nullable = false)
    private String content;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(nullable = false)
    private FeedbackStatus status = FeedbackStatus.pending;

    /** Phản hồi của quản trị viên cho nhà tuyển dụng */
    @Column(name = "admin_note")
    private String adminNote;

    @Column(name = "handled_by")
    private Long handledBy;

    @Column(name = "handled_at")
    private Instant handledAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected Feedback() {
    }

    public Feedback(Company company, FeedbackKind kind, String suggestedName, String content, Instant createdAt) {
        this.company = company;
        this.kind = kind;
        this.suggestedName = suggestedName;
        this.content = content;
        this.createdAt = createdAt;
    }

    public void handle(FeedbackStatus result, Long adminId, String note, Instant now) {
        this.status = result;
        this.handledBy = adminId;
        this.adminNote = note;
        this.handledAt = now;
    }

    public Long getId() { return id; }
    public Company getCompany() { return company; }
    public FeedbackKind getKind() { return kind; }
    public String getSuggestedName() { return suggestedName; }
    public String getContent() { return content; }
    public FeedbackStatus getStatus() { return status; }
    public String getAdminNote() { return adminNote; }
    public Instant getHandledAt() { return handledAt; }
    public Instant getCreatedAt() { return createdAt; }
}
