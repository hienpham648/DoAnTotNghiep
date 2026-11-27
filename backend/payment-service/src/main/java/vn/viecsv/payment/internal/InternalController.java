package vn.viecsv.payment.internal;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vn.viecsv.common.ApiException;
import vn.viecsv.payment.payment.PaymentService;
import vn.viecsv.payment.payment.PaymentService.PendingResult;

/**
 * API nội bộ cho recruitment-service gọi trực tiếp (không đi qua API Gateway, Gateway chặn mọi đường dẫn /internal):
 * - bỏ mã thanh toán đang chờ khi nhà tuyển dụng sửa / đóng tin đang chờ thanh toán;
 * - doanh thu cho trang Tổng quan và trang Thống kê của quản trị viên.
 */
@RestController
@RequestMapping("/internal/payments")
public class InternalController {

    private static final ZoneId ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    /** Tổng số giao dịch đã thanh toán, tổng doanh thu, và phần của gói mở khóa xem hồ sơ. */
    public record Summary(long paidCount, long revenue, long passCount, long passRevenue) {
    }

    /** Một ngày (hoặc một tháng): số giao dịch đã thanh toán, doanh thu, phần của gói mở khóa xem hồ sơ. */
    public record Point(LocalDate date, long count, long revenue, long passRevenue) {
    }

    /** Số liệu một khoảng thời gian: từng điểm theo ngày / tháng, và tổng của cả khoảng. */
    public record Stats(List<Point> points, long count, long revenue, long passRevenue) {
    }

    private final PaymentService payments;
    private final JdbcTemplate jdbc;

    public InternalController(PaymentService payments, JdbcTemplate jdbc) {
        this.payments = payments;
        this.jdbc = jdbc;
    }

    @PostMapping("/jobs/{jobId}/close-pending")
    public PendingResult closePending(@PathVariable Long jobId) {
        return payments.closePending(jobId);
    }

    @GetMapping("/summary")
    @Transactional(readOnly = true)
    public Summary summary() {
        long[] s = payments.paidSummary();
        return new Summary(s[0], s[1], s[2], s[3]);
    }

    /**
     * Số giao dịch đã thanh toán và doanh thu trong [start, end), gộp theo ngày hoặc tháng (giờ Việt Nam).
     *
     * @param unit day hoặc month
     */
    @GetMapping("/stats")
    @Transactional(readOnly = true)
    public Stats stats(@RequestParam Instant start, @RequestParam Instant end, @RequestParam String unit) {
        if (!"day".equals(unit) && !"month".equals(unit)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Đơn vị phải là day hoặc month.");
        }
        List<Point> points = new ArrayList<>();
        // unit chỉ là "day" hoặc "month" (đã kiểm tra ở trên) nên ghép vào câu SQL được
        jdbc.query("select date_trunc('" + unit + "', paid_at at time zone '" + ZONE.getId() + "')::date, count(*),"
                        + " coalesce(sum(amount), 0), coalesce(sum(amount) filter (where kind = 'candidate_pass'), 0)"
                        + " from payments where status = 'paid' and paid_at >= ? and paid_at < ?"
                        + " group by 1 order by 1",
                rs -> {
                    points.add(new Point(rs.getDate(1).toLocalDate(), rs.getLong(2), rs.getLong(3), rs.getLong(4)));
                }, java.sql.Timestamp.from(start), java.sql.Timestamp.from(end));
        return new Stats(points, points.stream().mapToLong(Point::count).sum(),
                points.stream().mapToLong(Point::revenue).sum(), points.stream().mapToLong(Point::passRevenue).sum());
    }
}
