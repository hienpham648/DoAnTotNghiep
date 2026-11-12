package vn.viecsv.moderation.rating;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

/**
 * Đánh giá của người dùng về một dịch vụ của hệ thống (đăng tin trả phí, gói mở khóa xem hồ sơ, trợ lý AI,
 * gợi ý việc làm): 1-5 sao và nhận xét. Chấm 1-2 sao thì bắt buộc nêu lý do.
 * Mỗi người đánh giá một lần cho mỗi (dịch vụ, refKey): dịch vụ trả phí thì refKey là mã giao dịch,
 * dịch vụ dùng hằng ngày thì refKey là ngày, nên mỗi ngày đánh giá được một lần.
 */
@Entity
@Table(name = "service_ratings")
public class ServiceRating {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    /** student hoặc employer */
    @Column(name = "user_role", nullable = false)
    private String userRole;

    /** job_fee, candidate_pass, assistant, recommendation */
    @Column(nullable = false)
    private String service;

    @Column(name = "ref_key", nullable = false)
    private String refKey;

    @Column(nullable = false)
    private int rating;

    private String comment;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected ServiceRating() {
    }

    public ServiceRating(Long userId, String userRole, String service, String refKey, int rating, String comment, Instant now) {
        this.userId = userId;
        this.userRole = userRole;
        this.service = service;
        this.refKey = refKey;
        this.rating = rating;
        this.comment = comment;
        this.createdAt = now;
    }

    public Long getId() { return id; }
    public Long getUserId() { return userId; }
    public String getUserRole() { return userRole; }
    public String getService() { return service; }
    public String getRefKey() { return refKey; }
    public int getRating() { return rating; }
    public String getComment() { return comment; }
    public Instant getCreatedAt() { return createdAt; }
}
