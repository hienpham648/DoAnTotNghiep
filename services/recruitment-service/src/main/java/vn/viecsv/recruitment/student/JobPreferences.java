package vn.viecsv.recruitment.student;

import java.util.Arrays;
import java.util.Collection;
import java.util.HashMap;
import java.util.Map;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import vn.viecsv.recruitment.job.JobEnums.JobShift;

/**
 * Tùy chỉnh gợi ý việc làm của sinh viên (bảng job_preferences): ca muốn làm. Không bắt buộc; bỏ trống thì gợi ý
 * không xét tiêu chí ca làm. Để ở recruitment-service (không nằm trong hồ sơ ở identity-service) vì chỉ phần gợi ý
 * việc làm dùng tới.
 */
@Component
public class JobPreferences {

    /** @param shifts ca muốn làm, rỗng là không chọn */
    public record Prefs(List<String> shifts) {

        public Set<JobShift> shiftSet() {
            Set<JobShift> set = EnumSet.noneOf(JobShift.class);
            if (shifts != null) {
                for (String s : shifts) {
                    set.add(JobShift.valueOf(s));
                }
            }
            return set;
        }
    }

    private final JdbcTemplate jdbc;

    public JobPreferences(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public Prefs get(Long studentId) {
        List<Prefs> rows = jdbc.query("select shifts from recruitment.job_preferences where student_id = ?",
                (rs, i) -> new Prefs(split(rs.getString(1))), studentId);
        return rows.isEmpty() ? new Prefs(List.of()) : rows.get(0);
    }

    /** Ca muốn làm của nhiều sinh viên (sinh viên chưa chọn ca thì không có trong kết quả). */
    public Map<Long, Set<JobShift>> of(Collection<Long> studentIds) {
        Map<Long, Set<JobShift>> result = new HashMap<>();
        if (studentIds.isEmpty()) {
            return result;
        }
        String ids = studentIds.stream().map(String::valueOf).collect(Collectors.joining(","));
        jdbc.query("select student_id, shifts from recruitment.job_preferences where student_id in (" + ids + ")",
                rs -> {
                    result.put(rs.getLong(1), new Prefs(split(rs.getString(2))).shiftSet());
                });
        return result;
    }

    /** Lưu tùy chỉnh. Ca không hợp lệ thì báo lỗi (JobShift.valueOf ném IllegalArgumentException). */
    public Prefs save(Long studentId, Prefs prefs) {
        Set<JobShift> shifts = prefs.shiftSet();
        String joined = shifts.isEmpty() ? null : shifts.stream().map(Enum::name).collect(Collectors.joining(","));
        jdbc.update("""
                insert into recruitment.job_preferences (student_id, shifts, updated_at) values (?, ?, now())
                on conflict (student_id) do update set shifts = excluded.shifts, updated_at = now()""",
                studentId, joined);
        return new Prefs(shifts.stream().map(Enum::name).toList());
    }

    private static List<String> split(String s) {
        return s == null || s.isBlank() ? List.of() : Arrays.asList(s.split(","));
    }
}
