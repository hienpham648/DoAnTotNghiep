package vn.viecsv.recruitment.admin;

import java.sql.Timestamp;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.viecsv.common.ApiException;
import vn.viecsv.recruitment.billing.PaymentClient;

/**
 * Thống kê, báo cáo hoạt động cho quản trị viên (UC28) theo một khoảng ngày: số liệu theo từng ngày hoặc
 * từng tháng, tổng trong kỳ so với kỳ liền trước, và phân bố theo ngành nghề, địa điểm, trạng thái.
 *
 * Dùng SQL thuần (JdbcTemplate) vì toàn là phép đếm, gộp nhóm theo thời gian; viết bằng JPA sẽ dài và chậm hơn.
 * Số sinh viên, nhà tuyển dụng mới lấy từ bản sao hồ sơ trong schema recruitment.
 * Ngày được tính theo giờ Việt Nam: một tin đăng lúc 23 giờ thuộc về ngày hôm đó, không lệch sang hôm sau.
 */
@Service
public class StatsService {

    private static final ZoneId ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    /** Khoảng dài hơn số ngày này thì gộp theo tháng, ngắn hơn thì theo ngày */
    private static final int MAX_DAILY_DAYS = 62;
    private static final int MAX_RANGE_DAYS = 366 * 3;

    /** Số liệu của một ngày hoặc một tháng. date: ngày đó, hoặc ngày đầu tháng. */
    public record Point(LocalDate date, long jobs, long applications, long students, long employers, long payments,
                        long revenue, long passRevenue) {
    }

    /** Tổng trong một kỳ. */
    public record Totals(long jobs, long applications, long students, long employers, long payments, long revenue,
                         long passRevenue) {
    }

    public record Count(String name, long count) {
    }

    /** Một ngành nghề: số tin đăng và số lượt ứng tuyển trong kỳ. */
    public record CategoryRow(String name, long jobs, long applications) {
    }

    /** Một nhà tuyển dụng: số tin đăng, số lượt ứng tuyển nhận được và số người đã nhận trong kỳ. */
    public record CompanyRow(Long id, String name, long jobs, long applications, long accepted) {
    }

    /**
     * @param bucket   day hoặc month: mỗi điểm trong points là một ngày hay một tháng
     * @param previous tổng của kỳ liền trước có cùng độ dài, để so sánh tăng giảm
     */
    public record Stats(LocalDate from, LocalDate to, String bucket, List<Point> points, Totals totals,
                        Totals previous, List<CategoryRow> byCategory, List<Count> jobsByCity,
                        List<Count> jobsByStatus, List<Count> jobsByTier, List<Count> applicationsByStatus,
                        List<CompanyRow> topCompanies) {
    }

    private final JdbcTemplate jdbc;
    private final PaymentClient payments;

    public StatsService(JdbcTemplate jdbc, PaymentClient payments) {
        this.jdbc = jdbc;
        this.payments = payments;
    }

    /** from, to: ngày đầu và ngày cuối của kỳ, tính cả hai đầu. */
    @Transactional(readOnly = true)
    public Stats stats(LocalDate from, LocalDate to) {
        if (from.isAfter(to)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.");
        }
        long days = ChronoUnit.DAYS.between(from, to) + 1;
        if (days > MAX_RANGE_DAYS) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Khoảng thống kê tối đa 3 năm.");
        }
        boolean daily = days <= MAX_DAILY_DAYS;
        String unit = daily ? "day" : "month";
        Timestamp start = at(from);
        Timestamp end = at(to.plusDays(1));

        Map<LocalDate, Long> jobs = series(unit, "jobs", "created_at", "count(*)", null, start, end);
        Map<LocalDate, Long> applications = series(unit, "applications", "created_at", "count(*)", null, start, end);
        Map<LocalDate, Long> students = series(unit, "student_profiles", "created_at", "count(*)", null, start, end);
        Map<LocalDate, Long> employers = series(unit, "companies", "created_at", "count(*)", null, start, end);
        // Giao dịch và doanh thu thuộc payment-service: hỏi qua REST nội bộ, gộp theo cùng đơn vị ngày / tháng
        PaymentClient.Stats paid = this.payments.stats(start.toInstant(), end.toInstant(), unit);
        Map<LocalDate, Long> payments = new HashMap<>();
        Map<LocalDate, Long> revenue = new HashMap<>();
        Map<LocalDate, Long> passRevenue = new HashMap<>();
        for (PaymentClient.Point p : paid.points()) {
            payments.put(p.date(), p.count());
            revenue.put(p.date(), p.revenue());
            passRevenue.put(p.date(), p.passRevenue());
        }

        // Dựng đủ mọi ngày / tháng trong kỳ, kể cả ngày không có gì (giá trị 0), để biểu đồ không bị hụt cột
        List<Point> points = new ArrayList<>();
        LocalDate cursor = daily ? from : from.withDayOfMonth(1);
        while (!cursor.isAfter(to)) {
            points.add(new Point(cursor, jobs.getOrDefault(cursor, 0L), applications.getOrDefault(cursor, 0L),
                    students.getOrDefault(cursor, 0L), employers.getOrDefault(cursor, 0L),
                    payments.getOrDefault(cursor, 0L), revenue.getOrDefault(cursor, 0L),
                    passRevenue.getOrDefault(cursor, 0L)));
            cursor = daily ? cursor.plusDays(1) : cursor.plusMonths(1);
        }

        Timestamp previousStart = at(from.minusDays(days));
        return new Stats(from, to, unit, points, totals(start, end, paid),
                totals(previousStart, start, this.payments.stats(previousStart.toInstant(), start.toInstant(), unit)),
                byCategory(start, end),
                counts("select city, count(*) from jobs where created_at >= ? and created_at < ? group by city order by 2 desc, 1", start, end),
                counts("select status::text, count(*) from jobs where created_at >= ? and created_at < ? group by status order by 2 desc, 1", start, end),
                counts("select tier::text, count(*) from jobs where created_at >= ? and created_at < ? group by tier order by 2 desc, 1", start, end),
                counts("select status::text, count(*) from applications where created_at >= ? and created_at < ? group by status order by 2 desc, 1", start, end),
                topCompanies(start, end));
    }

    // ----------------------------------------------------------------

    /** 0 giờ của một ngày theo giờ Việt Nam. */
    private static Timestamp at(LocalDate date) {
        return Timestamp.from(date.atStartOfDay(ZONE).toInstant());
    }

    /**
     * Một chuỗi số liệu gộp theo ngày hoặc tháng. Tên bảng, cột và biểu thức đều là hằng viết trong mã,
     * không lấy từ người dùng; chỉ khoảng thời gian là tham số.
     */
    private Map<LocalDate, Long> series(String unit, String table, String column, String value, String where,
                                        Timestamp start, Timestamp end) {
        String sql = "select date_trunc('" + unit + "', " + column + " at time zone '" + ZONE.getId() + "')::date, " + value
                + " from " + table + " where " + column + " >= ? and " + column + " < ?"
                + (where == null ? "" : " and " + where) + " group by 1";
        Map<LocalDate, Long> result = new HashMap<>();
        jdbc.query(sql, rs -> {
            result.put(rs.getDate(1).toLocalDate(), rs.getLong(2));
        }, start, end);
        return result;
    }

    private Totals totals(Timestamp start, Timestamp end, PaymentClient.Stats paid) {
        return new Totals(
                count("select count(*) from jobs where created_at >= ? and created_at < ?", start, end),
                count("select count(*) from applications where created_at >= ? and created_at < ?", start, end),
                count("select count(*) from student_profiles where created_at >= ? and created_at < ?", start, end),
                count("select count(*) from companies where created_at >= ? and created_at < ?", start, end),
                paid.count(),
                paid.revenue(),
                paid.passRevenue());
    }

    private long count(String sql, Timestamp start, Timestamp end) {
        Long value = jdbc.queryForObject(sql, Long.class, start, end);
        return value == null ? 0 : value;
    }

    private List<Count> counts(String sql, Timestamp start, Timestamp end) {
        return jdbc.query(sql, (rs, i) -> new Count(rs.getString(1), rs.getLong(2)), start, end);
    }

    /** Mọi ngành nghề, kể cả ngành không có tin nào trong kỳ (để báo cáo đủ danh mục). */
    private List<CategoryRow> byCategory(Timestamp start, Timestamp end) {
        return jdbc.query("""
                select c.name,
                       (select count(*) from jobs j where j.category_id = c.id and j.created_at >= ? and j.created_at < ?),
                       (select count(*) from applications a join jobs j on j.id = a.job_id
                         where j.category_id = c.id and a.created_at >= ? and a.created_at < ?)
                from categories c
                order by 2 desc, 3 desc, 1""",
                (rs, i) -> new CategoryRow(rs.getString(1), rs.getLong(2), rs.getLong(3)), start, end, start, end);
    }

    /** 10 nhà tuyển dụng hoạt động nhiều nhất trong kỳ, xếp theo lượt ứng tuyển nhận được rồi số tin đăng. */
    private List<CompanyRow> topCompanies(Timestamp start, Timestamp end) {
        return jdbc.query("""
                select * from (
                    select co.user_id, co.company_name,
                           (select count(*) from jobs j where j.company_id = co.user_id and j.created_at >= ? and j.created_at < ?) as jobs,
                           (select count(*) from applications a join jobs j on j.id = a.job_id
                             where j.company_id = co.user_id and a.created_at >= ? and a.created_at < ?) as applications,
                           (select count(*) from applications a join jobs j on j.id = a.job_id
                             where j.company_id = co.user_id and a.status = 'accepted' and a.created_at >= ? and a.created_at < ?) as accepted
                    from companies co
                ) t
                where jobs > 0 or applications > 0
                order by applications desc, jobs desc, company_name
                limit 10""",
                (rs, i) -> new CompanyRow(rs.getLong(1), rs.getString(2), rs.getLong(3), rs.getLong(4), rs.getLong(5)),
                start, end, start, end, start, end);
    }
}
