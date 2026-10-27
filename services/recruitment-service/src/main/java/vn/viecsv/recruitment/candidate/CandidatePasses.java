package vn.viecsv.recruitment.candidate;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * Gói mở khóa xem hồ sơ ứng viên (bảng candidate_passes): trả 10.000 đ thì xem không giới hạn hồ sơ ở mục Tìm ứng viên
 * trong 24 giờ kể từ lúc tiền về; hết 24 giờ thì quay về giới hạn mỗi ngày. Giao dịch do payment-service thực hiện,
 * tiền về thì ghi gói ở đây khi nhận sự kiện payment.paid.
 */
@Component
public class CandidatePasses {

    public static final int PRICE = 10_000;
    public static final Duration LENGTH = Duration.ofHours(24);

    private final JdbcTemplate jdbc;

    public CandidatePasses(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** Hạn của gói còn hiệu lực (null là không có gói nào còn hạn). */
    public Instant activeUntil(Long companyId) {
        List<Instant> rows = jdbc.query("""
                        select max(expires_at) from recruitment.candidate_passes where company_id = ? and expires_at > now()""",
                (rs, i) -> rs.getTimestamp(1) == null ? null : rs.getTimestamp(1).toInstant(), companyId);
        return rows.isEmpty() ? null : rows.get(0);
    }

    /**
     * Ghi gói vừa thanh toán; bắt đầu từ lúc tiền về (hoặc từ lúc gói đang có hết hạn, nếu còn hạn). Nhận trùng sự kiện
     * thì bỏ qua (mỗi giao dịch một gói).
     *
     * @return hạn của gói
     */
    public Instant record(Long companyId, Long paymentId, Instant paidAt) {
        Instant current = activeUntil(companyId);
        Instant start = current != null && current.isAfter(paidAt) ? current : paidAt;
        jdbc.update("""
                insert into recruitment.candidate_passes (company_id, payment_id, starts_at, expires_at) values (?, ?, ?, ?)
                on conflict (payment_id) do nothing""",
                companyId, paymentId, java.sql.Timestamp.from(start), java.sql.Timestamp.from(start.plus(LENGTH)));
        return activeUntil(companyId);
    }
}
