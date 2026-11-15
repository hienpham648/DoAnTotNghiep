package vn.viecsv.recruitment.student;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.sql.Array;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import vn.viecsv.recruitment.job.Job;
import vn.viecsv.recruitment.job.JobRepository;
import vn.viecsv.recruitment.job.JobSearch;
import vn.viecsv.recruitment.user.Skill;
import vn.viecsv.recruitment.user.StudentProfile;

/**
 * Vector (embedding) của tin tuyển dụng và hồ sơ sinh viên, lưu trong bảng job_embeddings, student_embeddings.
 *
 * Mỗi tin / hồ sơ chỉ gọi Gemini một lần, lần sau đọc lại từ database; nội dung đổi (so bằng SHA-256 của đoạn chữ)
 * thì tính lại. Tin đang tuyển được bổ sung vector mỗi phút (tin mới duyệt, tin vừa sửa); hồ sơ sinh viên được tính
 * ngay lúc sinh viên mở trang gợi ý nếu chưa có hoặc đã đổi. Mở trang gợi ý không gọi Gemini cho tin nên vẫn nhanh.
 */
@Component
public class JobEmbeddings {

    private static final Logger log = LoggerFactory.getLogger(JobEmbeddings.class);
    private static final int MAX_JOB_TEXT = 1500;

    private final JdbcTemplate jdbc;
    private final GeminiEmbeddings gemini;
    private final JobRepository jobs;

    public JobEmbeddings(JdbcTemplate jdbc, GeminiEmbeddings gemini, JobRepository jobs) {
        this.jdbc = jdbc;
        this.gemini = gemini;
        this.jobs = jobs;
    }

    /** Đoạn chữ đại diện cho một tin: tiêu đề, ngành nghề, mô tả, yêu cầu. */
    static String jobText(Job j) {
        String text = j.getTitle() + ". Ngành nghề: " + j.getCategory().getName() + ". "
                + nz(j.getDescription()) + " " + nz(j.getRequirements());
        return text.length() > MAX_JOB_TEXT ? text.substring(0, MAX_JOB_TEXT) : text;
    }

    /**
     * Đoạn chữ đại diện cho một sinh viên: ngành học và kỹ năng. Chưa điền cả hai thì null (không so được).
     * Không có ngành học (tài khoản Tự do) thì dùng kỹ năng và phần giới thiệu bản thân thay cho ngành học.
     * Kỹ năng xếp theo tên: database trả về không theo thứ tự cố định, mà đoạn chữ đổi là phải gọi Gemini tính lại.
     */
    static String studentText(StudentProfile p) {
        List<String> skills = p.getSkills().stream().map(Skill::getName).sorted().toList();
        String bio = p.getBio() == null ? "" : p.getBio().trim();
        if (p.getMajor() == null) {
            if (skills.isEmpty() && bio.isEmpty()) {
                return null;
            }
            String b = bio.length() > 400 ? bio.substring(0, 400) : bio;
            return "Người tìm việc" + (skills.isEmpty() ? "" : ", kỹ năng " + String.join(", ", skills))
                    + (b.isEmpty() ? "" : ". Giới thiệu: " + b);
        }
        return "Sinh viên ngành " + p.getMajor()
                + (skills.isEmpty() ? "" : ", kỹ năng " + String.join(", ", skills));
    }

    /** Vector của các tin (chỉ tin đã có vector của model đang dùng). */
    public Map<Long, float[]> jobVectors(Collection<Long> jobIds) {
        Map<Long, float[]> result = new HashMap<>();
        if (jobIds.isEmpty()) {
            return result;
        }
        String ids = jobIds.stream().map(String::valueOf).collect(Collectors.joining(","));
        jdbc.query("select job_id, vector from recruitment.job_embeddings where model = ? and job_id in (" + ids + ")",
                rs -> {
                    result.put(rs.getLong(1), floats(rs.getArray(2)));
                }, gemini.model());
        return result;
    }

    /**
     * Vector của sinh viên. Chưa có hoặc hồ sơ đã đổi thì gọi Gemini tính ngay (một đoạn chữ, chưa tới một giây).
     * Không tính được (hồ sơ trống, Gemini lỗi) thì null.
     */
    public float[] studentVector(StudentProfile p) {
        String text = studentText(p);
        if (text == null) {
            return null;
        }
        String hash = sha256(text);
        List<float[]> stored = jdbc.query("""
                        select vector from recruitment.student_embeddings where student_id = ? and model = ? and text_hash = ?""",
                (rs, i) -> floats(rs.getArray(1)), p.getUserId(), gemini.model(), hash);
        if (!stored.isEmpty()) {
            return stored.get(0);
        }
        List<float[]> v = gemini.embed(List.of(text));
        if (v == null) {
            return null;
        }
        jdbc.update("""
                insert into recruitment.student_embeddings (student_id, model, text_hash, vector, updated_at)
                values (?, ?, ?, ?::real[], now())
                on conflict (student_id) do update set model = excluded.model, text_hash = excluded.text_hash,
                    vector = excluded.vector, updated_at = now()""", p.getUserId(), gemini.model(), hash, literal(v.get(0)));
        return v.get(0);
    }

    /**
     * Vector của nhiều sinh viên (mục Tìm ứng viên). Sinh viên chưa có vector hoặc hồ sơ đã đổi thì tính chung một lần
     * gọi Gemini; Gemini lỗi thì các sinh viên đó không có trong kết quả (so bằng bảng từ khóa).
     */
    public Map<Long, float[]> studentVectors(Collection<StudentProfile> students) {
        Map<Long, float[]> result = new HashMap<>();
        Map<Long, String> texts = new HashMap<>();
        for (StudentProfile p : students) {
            String text = studentText(p);
            if (text != null) texts.put(p.getUserId(), text);
        }
        if (texts.isEmpty()) {
            return result;
        }
        String ids = texts.keySet().stream().map(String::valueOf).collect(Collectors.joining(","));
        jdbc.query("select student_id, text_hash, vector from recruitment.student_embeddings where model = ? and student_id in ("
                + ids + ")", rs -> {
                    long id = rs.getLong(1);
                    if (sha256(texts.get(id)).equals(rs.getString(2))) result.put(id, floats(rs.getArray(3)));
                }, gemini.model());
        List<Long> todo = texts.keySet().stream().filter(id -> !result.containsKey(id)).toList();
        if (todo.isEmpty() || !gemini.available()) {
            return result;
        }
        List<float[]> vectors = gemini.embed(todo.stream().map(texts::get).toList());
        if (vectors == null) {
            return result;
        }
        for (int i = 0; i < todo.size(); i++) {
            Long id = todo.get(i);
            jdbc.update("""
                    insert into recruitment.student_embeddings (student_id, model, text_hash, vector, updated_at)
                    values (?, ?, ?, ?::real[], now())
                    on conflict (student_id) do update set model = excluded.model, text_hash = excluded.text_hash,
                        vector = excluded.vector, updated_at = now()""",
                    id, gemini.model(), sha256(texts.get(id)), literal(vectors.get(i)));
            result.put(id, vectors.get(i));
        }
        return result;
    }

    /** Mỗi phút: tính vector cho các tin đang tuyển chưa có vector hoặc vừa sửa nội dung. */
    @Scheduled(initialDelay = 20_000, fixedDelay = 60_000)
    @Transactional
    public void syncJobs() {
        if (!gemini.available()) {
            return;
        }
        Map<Long, String> current = new HashMap<>();
        jdbc.query("select job_id, text_hash from recruitment.job_embeddings where model = ?",
                rs -> {
                    current.put(rs.getLong(1), rs.getString(2));
                }, gemini.model());
        List<Job> todo = new ArrayList<>();
        List<String> texts = new ArrayList<>();
        for (Job j : jobs.findAll(JobSearch.open(LocalDate.now()))) {
            String text = jobText(j);
            if (!sha256(text).equals(current.get(j.getId()))) {
                todo.add(j);
                texts.add(text);
            }
        }
        if (todo.isEmpty()) {
            return;
        }
        List<float[]> vectors = gemini.embed(texts);
        if (vectors == null) {
            return;
        }
        for (int i = 0; i < todo.size(); i++) {
            jdbc.update("""
                    insert into recruitment.job_embeddings (job_id, model, text_hash, vector, updated_at)
                    values (?, ?, ?, ?::real[], now())
                    on conflict (job_id) do update set model = excluded.model, text_hash = excluded.text_hash,
                        vector = excluded.vector, updated_at = now()""",
                    todo.get(i).getId(), gemini.model(), sha256(texts.get(i)), literal(vectors.get(i)));
        }
        log.info("Đã tính vector gợi ý việc làm cho {} tin", todo.size());
    }

    private static float[] floats(Array array) throws SQLException {
        Object[] values = (Object[]) array.getArray();
        float[] v = new float[values.length];
        for (int i = 0; i < v.length; i++) {
            v[i] = ((Number) values[i]).floatValue();
        }
        return v;
    }

    /** Mảng số dạng chữ của PostgreSQL: {0.1,0.2,...} */
    private static String literal(float[] v) {
        StringBuilder sb = new StringBuilder(v.length * 12).append('{');
        for (int i = 0; i < v.length; i++) {
            if (i > 0) sb.append(',');
            sb.append(v[i]);
        }
        return sb.append('}').toString();
    }

    static String sha256(String text) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(text.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    private static String nz(String s) {
        return s == null ? "" : s;
    }
}
