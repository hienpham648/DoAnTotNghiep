package vn.viecsv.identity.dossier;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Duration;
import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.Set;

/**
 * Quyền một nhà tuyển dụng xem hồ sơ giấy tờ của một sinh viên. Mỗi cặp chỉ một dòng: nhà tuyển dụng yêu cầu,
 * sinh viên đồng ý (chọn phần cho xem) hoặc từ chối, đã đồng ý thì xem được trong {@link #LENGTH} và thu hồi được.
 */
@Entity
@Table(name = "dossier_shares")
public class DossierShare {

    /** Các phần xin xem được: sơ yếu lý lịch, văn bằng, CCCD, giấy khám sức khỏe (CV đã gửi kèm hồ sơ ứng tuyển). */
    public static final List<String> PARTS = List.of("resume", "degrees", "id", "health");

    /** Thời gian được xem, tính từ lúc sinh viên đồng ý. */
    public static final Duration LENGTH = Duration.ofDays(7);

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "student_id", nullable = false)
    private Long studentId;

    @Column(name = "company_id", nullable = false)
    private Long companyId;

    @Column(name = "requested_parts", nullable = false)
    private String requestedParts;

    @Column(name = "granted_parts")
    private String grantedParts;

    @Column(nullable = false)
    private String status;

    @Column(name = "requested_at", nullable = false)
    private Instant requestedAt;

    @Column(name = "responded_at")
    private Instant respondedAt;

    @Column(name = "expires_at")
    private Instant expiresAt;

    @Column(name = "viewed_at")
    private Instant viewedAt;

    protected DossierShare() {
    }

    public DossierShare(Long studentId, Long companyId) {
        this.studentId = studentId;
        this.companyId = companyId;
    }

    /** Trạng thái đang có hiệu lực: đã đồng ý nhưng quá hạn thì là expired. */
    public String effectiveStatus(Instant now) {
        return "granted".equals(status) && (expiresAt == null || !now.isBefore(expiresAt)) ? "expired" : status;
    }

    /** Nhà tuyển dụng gửi yêu cầu mới, thay cho lần trước. */
    public void request(Set<String> parts, Instant now) {
        requestedParts = join(parts);
        grantedParts = null;
        status = "requested";
        requestedAt = now;
        respondedAt = null;
        expiresAt = null;
        viewedAt = null;
    }

    public void grant(Set<String> parts, Instant now) {
        grantedParts = join(parts);
        status = "granted";
        respondedAt = now;
        expiresAt = now.plus(LENGTH);
    }

    public void decline(Instant now) {
        status = "declined";
        respondedAt = now;
    }

    public void revoke(Instant now) {
        status = "revoked";
        respondedAt = now;
        expiresAt = now;
    }

    public void viewed(Instant now) {
        if (viewedAt == null) {
            viewedAt = now;
        }
    }

    /** Giữ đúng thứ tự trong PARTS, để hiển thị lúc nào cũng giống nhau. */
    private static String join(Set<String> parts) {
        return String.join(",", PARTS.stream().filter(parts::contains).toList());
    }

    private static List<String> split(String s) {
        return s == null || s.isBlank() ? List.of() : Arrays.asList(s.split(","));
    }

    public Long getStudentId() { return studentId; }
    public Long getCompanyId() { return companyId; }
    public List<String> requested() { return split(requestedParts); }
    public List<String> granted() { return split(grantedParts); }
    public Instant getRequestedAt() { return requestedAt; }
    public Instant getExpiresAt() { return expiresAt; }
    public Instant getViewedAt() { return viewedAt; }
}
