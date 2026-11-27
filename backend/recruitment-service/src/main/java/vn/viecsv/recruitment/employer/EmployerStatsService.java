package vn.viecsv.recruitment.employer;

import java.sql.Timestamp;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Theo dõi quá trình tuyển dụng của một nhà tuyển dụng (UC23): mỗi tin có bao nhiêu lượt xem, bao nhiêu hồ sơ,
 * đã nhận mấy người trên số cần tuyển, còn hạn tới khi nào; và số hồ sơ nhận được theo từng ngày.
 *
 * Dùng SQL thuần vì toàn phép đếm gộp nhóm; mọi câu truy vấn đều lọc theo mã công ty của người đang đăng nhập.
 */
@Service
public class EmployerStatsService {

    private static final ZoneId ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    /**
     * Tiến độ của một tin.
     *
     * @param applications số hồ sơ đã nhận (không tính đơn sinh viên tự hủy)
     * @param pending      số hồ sơ chưa xử lý
     */
    public record JobProgress(Long id, String title, String status, String tier, LocalDate deadline,
                              LocalDate postedAt, int slots, long views, long applications, long pending,
                              long accepted, long rejected) {
    }

    public record DayCount(LocalDate date, long applications) {
    }

    /** Tổng trên mọi tin của nhà tuyển dụng. openJobs: số tin đang hiển thị, còn hạn và chưa đủ người. */
    public record Totals(long openJobs, long views, long applications, long pending, long accepted) {
    }

    /** days: số ngày của biểu đồ; daily: số hồ sơ nhận được mỗi ngày, đủ mọi ngày kể cả ngày không có hồ sơ. */
    public record EmployerStats(Totals totals, int days, List<DayCount> daily, List<JobProgress> jobs) {
    }

    private final JdbcTemplate jdbc;

    public EmployerStatsService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Transactional(readOnly = true)
    public EmployerStats stats(Long companyId, int days) {
        // Tin đang tuyển lên đầu, rồi tới tin mới đăng
        List<JobProgress> jobs = jdbc.query("""
                select j.id, j.title, j.status::text, j.tier::text, j.deadline, j.created_at, j.slots, j.view_count,
                       count(a.id) filter (where a.status <> 'cancelled'),
                       count(a.id) filter (where a.status = 'pending'),
                       count(a.id) filter (where a.status = 'accepted'),
                       count(a.id) filter (where a.status = 'rejected')
                from jobs j left join applications a on a.job_id = j.id
                where j.company_id = ?
                group by j.id
                order by (j.status = 'approved' and j.deadline >= current_date) desc, j.created_at desc""",
                (rs, i) -> new JobProgress(rs.getLong(1), rs.getString(2), rs.getString(3), rs.getString(4),
                        rs.getDate(5).toLocalDate(),
                        rs.getTimestamp(6).toInstant().atZone(ZONE).toLocalDate(),
                        rs.getInt(7), rs.getLong(8), rs.getLong(9), rs.getLong(10), rs.getLong(11), rs.getLong(12)),
                companyId);

        LocalDate today = LocalDate.now(ZONE);
        LocalDate from = today.minusDays(days - 1L);
        Map<LocalDate, Long> byDay = new HashMap<>();
        jdbc.query("""
                select (a.created_at at time zone 'Asia/Ho_Chi_Minh')::date, count(*)
                from applications a join jobs j on j.id = a.job_id
                where j.company_id = ? and a.status <> 'cancelled' and a.created_at >= ?
                group by 1""",
                rs -> {
                    byDay.put(rs.getDate(1).toLocalDate(), rs.getLong(2));
                }, companyId, Timestamp.from(from.atStartOfDay(ZONE).toInstant()));
        List<DayCount> daily = new ArrayList<>();
        for (LocalDate d = from; !d.isAfter(today); d = d.plusDays(1)) {
            daily.add(new DayCount(d, byDay.getOrDefault(d, 0L)));
        }

        Totals totals = new Totals(
                jobs.stream().filter(j -> j.status().equals("approved") && !j.deadline().isBefore(today)
                        && j.accepted() < j.slots()).count(),
                jobs.stream().mapToLong(JobProgress::views).sum(),
                jobs.stream().mapToLong(JobProgress::applications).sum(),
                jobs.stream().mapToLong(JobProgress::pending).sum(),
                jobs.stream().mapToLong(JobProgress::accepted).sum());
        return new EmployerStats(totals, days, daily, jobs);
    }
}
