package vn.viecsv.identity.cvbuilder;

import java.time.Instant;
import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import tools.jackson.databind.json.JsonMapper;

/**
 * Bản nháp CV của sinh viên (bảng identity.cv_drafts), nội dung lưu dạng JSON. Dùng SQL thuần vì chỉ đọc / ghi đè
 * một dòng theo mã sinh viên.
 */
@Component
public class CvDrafts {

    /** Bản nháp đã lưu và lúc lưu. */
    public record Stored(CvContent content, Instant savedAt) {
    }

    private final JdbcTemplate jdbc;
    private final JsonMapper json;

    public CvDrafts(JdbcTemplate jdbc, JsonMapper json) {
        this.jdbc = jdbc;
        this.json = json;
    }

    public Stored find(Long studentId) {
        List<Stored> rows = jdbc.query("select content::text, updated_at from identity.cv_drafts where student_id = ?",
                (rs, i) -> new Stored(json.readValue(rs.getString(1), CvContent.class), rs.getTimestamp(2).toInstant()),
                studentId);
        return rows.isEmpty() ? null : rows.get(0);
    }

    public Instant save(Long studentId, CvContent content) {
        jdbc.update("""
                insert into identity.cv_drafts (student_id, template, content, updated_at) values (?, ?, ?::jsonb, now())
                on conflict (student_id) do update set template = excluded.template, content = excluded.content, updated_at = now()""",
                studentId, content.template(), json.writeValueAsString(content));
        return Instant.now();
    }
}
