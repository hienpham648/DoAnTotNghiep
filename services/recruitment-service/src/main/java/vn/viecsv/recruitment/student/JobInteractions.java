package vn.viecsv.recruitment.student;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * Ghi hành vi của sinh viên với tin tuyển dụng (bảng job_interactions), để gợi ý việc làm học được sinh viên
 * quan tâm gì và để đo gợi ý có tốt không. Mỗi (sinh viên, tin, loại) một dòng, lặp lại thì tăng số lần.
 *
 * Loại: view (mở trang chi tiết), dismiss ("Không quan tâm"), rec_shown (được đưa vào danh sách gợi ý),
 * rec_click (bấm vào tin từ danh sách gợi ý). Lưu tin và ứng tuyển đọc thẳng từ saved_jobs, applications.
 * Dùng SQL thuần vì chỉ là ghi đè một dòng (INSERT ... ON CONFLICT).
 */
@Component
public class JobInteractions {

    public static final String VIEW = "view";
    public static final String DISMISS = "dismiss";
    public static final String SHOWN = "rec_shown";
    public static final String CLICK = "rec_click";

    /** Một hành vi đã ghi. */
    public record Interaction(Long jobId, String kind, int times, Instant lastAt) {
    }

    private static final Logger log = LoggerFactory.getLogger(JobInteractions.class);
    private static final String UPSERT = """
            insert into recruitment.job_interactions (student_id, job_id, kind) values (?, ?, ?)
            on conflict (student_id, job_id, kind) do update
               set times = recruitment.job_interactions.times + 1, last_at = now()""";

    private final JdbcTemplate jdbc;

    public JobInteractions(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public void record(Long studentId, Long jobId, String kind) {
        jdbc.update(UPSERT, studentId, jobId, kind);
    }

    /**
     * Ghi lượt xem tin. Lỗi khi ghi không được làm hỏng trang chi tiết tin (gợi ý chỉ kém chính xác hơn một chút).
     */
    public void recordView(Long studentId, Long jobId) {
        try {
            record(studentId, jobId, VIEW);
        } catch (RuntimeException e) {
            log.warn("Không ghi được lượt xem để gợi ý việc làm: {}", e.getMessage());
        }
    }

    /** Các tin vừa được đưa vào danh sách gợi ý (để tính tỉ lệ bấm). */
    public void recordShown(Long studentId, Collection<Long> jobIds) {
        if (jobIds.isEmpty()) {
            return;
        }
        jdbc.batchUpdate(UPSERT, jobIds.stream().map(id -> new Object[]{studentId, id, SHOWN}).toList());
    }

    public void undoDismiss(Long studentId, Long jobId) {
        jdbc.update("delete from recruitment.job_interactions where student_id = ? and job_id = ? and kind = ?",
                studentId, jobId, DISMISS);
    }

    /** Các hành vi xem và "không quan tâm" của một sinh viên (không lấy rec_shown, rec_click). */
    public List<Interaction> of(Long studentId) {
        return jdbc.query("""
                        select job_id, kind, times, last_at from recruitment.job_interactions
                        where student_id = ? and kind in ('view', 'dismiss')""",
                (rs, i) -> new Interaction(rs.getLong(1), rs.getString(2), rs.getInt(3), rs.getTimestamp(4).toInstant()),
                studentId);
    }

    /**
     * Số liệu đo chất lượng gợi ý trên toàn hệ thống.
     *
     * @param shown    số cặp (sinh viên, tin) đã được gợi ý
     * @param clicked  số cặp sinh viên đã bấm vào từ danh sách gợi ý
     * @param applied  số cặp sinh viên đã ứng tuyển sau khi bấm vào từ gợi ý
     * @param students số sinh viên đã được gợi ý
     */
    public record Metrics(long shown, long clicked, long applied, long students) {
    }

    public Metrics metrics() {
        return jdbc.queryForObject("""
                select (select count(*) from recruitment.job_interactions where kind = 'rec_shown'),
                       (select count(*) from recruitment.job_interactions where kind = 'rec_click'),
                       (select count(*) from recruitment.job_interactions c
                          join recruitment.applications a on a.student_id = c.student_id and a.job_id = c.job_id
                         where c.kind = 'rec_click' and a.status <> 'cancelled' and a.created_at >= c.first_at),
                       (select count(distinct student_id) from recruitment.job_interactions where kind = 'rec_shown')""",
                (rs, i) -> new Metrics(rs.getLong(1), rs.getLong(2), rs.getLong(3), rs.getLong(4)));
    }
}
