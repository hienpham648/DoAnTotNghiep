package vn.viecsv.recruitment.student;

import java.text.Normalizer;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.viecsv.common.ApiException;
import vn.viecsv.recruitment.job.Application;
import vn.viecsv.recruitment.job.ApplicationRepository;
import vn.viecsv.recruitment.job.GeoUtils;
import vn.viecsv.recruitment.job.Job;
import vn.viecsv.recruitment.job.JobDtos.JobSummary;
import vn.viecsv.recruitment.job.JobEnums.ApplicationStatus;
import vn.viecsv.recruitment.job.JobEnums.JobShift;
import vn.viecsv.recruitment.job.JobEnums.JobStatus;
import vn.viecsv.recruitment.job.JobRepository;
import vn.viecsv.recruitment.job.JobSearch;
import vn.viecsv.recruitment.job.SavedJob;
import vn.viecsv.recruitment.job.SavedJobRepository;
import vn.viecsv.recruitment.user.Skill;
import vn.viecsv.recruitment.user.StudentProfile;
import vn.viecsv.recruitment.user.StudentProfileRepository;

/**
 * Gợi ý việc làm thông minh cho sinh viên (chức năng mở rộng của đề tài).
 *
 * Điểm thang 100 = ngành nghề (50) + thành phố hoặc khoảng cách (30) + ca làm (20).
 * Khi sinh viên chọn một vị trí trên bản đồ (trang "Việc làm quanh bạn") thì 30 điểm này tính theo khoảng cách:
 * trong 1 km đầu đủ điểm, giảm đều về 0 ở mép bán kính đã chọn.
 * - Ngành nghề: lấy mức cao hơn của hai phần.
 *   (a) Hợp hồ sơ: Gemini (AI) so độ gần về nghĩa giữa ngành học, kỹ năng của sinh viên và nội dung tin (embedding),
 *       nên hiểu được cả khi hai bên không có chữ nào trùng. Chưa có vector (Gemini lỗi, hết hạn mức, tin mới chưa
 *       kịp tính) thì so bằng bảng từ khóa ngành học / kỹ năng → ngành nghề.
 *   (b) Đã quan tâm: ngành của các tin sinh viên đã xem, lưu, ứng tuyển trong 30 ngày (bấm "Không quan tâm" thì trừ).
 * - Thành phố: cùng thành phố đang ở; khác thành phố thì không gợi ý (việc bán thời gian ở xa không đi làm được).
 * - Ca làm: tin có ca sinh viên chọn ở "Tùy chỉnh gợi ý".
 * Tiêu chí nào sinh viên chưa điền thì tính nửa điểm. Loại tin trả phí không được cộng điểm.
 */
@Service
public class RecommendationService {

    private static final int W_CATEGORY = 50;
    private static final int W_CITY = 30;
    private static final int W_SHIFT = 20;

    private static final int MIN_SCORE = 40;
    private static final int MAX_ITEMS = 30;
    /** Khi tìm quanh một vị trí, bản đồ cần nhiều tin hơn. */
    private static final int MAX_ITEMS_NEAR = 100;
    /** Chỉ tính những việc đã xem, lưu, ứng tuyển trong chừng này ngày. */
    private static final Duration BEHAVIOR_WINDOW = Duration.ofDays(30);
    /**
     * Quy độ gần về nghĩa (cosine của hai vector Gemini) ra điểm 0..1: từ 0,68 trở lên là rất hợp, từ 0,52 trở xuống
     * là không liên quan. Hai mốc đo bằng gemini-embedding-2 trên dữ liệu thử ngày 23/10/2026 (việc đúng ngành
     * khoảng 0,6–0,78, việc không liên quan khoảng 0,48–0,58).
     */
    private static final double SIM_LOW = 0.52, SIM_HIGH = 0.68;
    /**
     * Hồ sơ không có ngành học (tài khoản Tự do) dùng kỹ năng và phần giới thiệu, đoạn chữ dài hơn nên độ gần với mọi tin
     * đều cao hơn (đo trên 6 hồ sơ: trung vị khoảng 0,70, cao nhất 0,73 tới 0,85), nên quy đổi theo hai mốc riêng.
     */
    private static final double SIM_LOW_NO_MAJOR = 0.70, SIM_HIGH_NO_MAJOR = 0.78;

    /**
     * Bảng từ khóa (viết thường, bỏ dấu): ngành học / kỹ năng nào hợp ngành nghề nào. Dùng khi chưa có vector Gemini.
     * Ngành nghề mới thêm vào danh mục thì bổ sung từ khóa ở đây.
     */
    private static final Map<String, List<String>> CATEGORY_KEYWORDS = Map.ofEntries(
            Map.entry("Gia sư, trợ giảng", List.of("su pham", "giao duc", "ngon ngu", "tieng anh", "anh van", "toan",
                    "vat ly", "hoa hoc", "van hoc", "day kem", "gia su", "tro giang")),
            Map.entry("Bán hàng", List.of("kinh doanh", "thuong mai", "marketing", "ban hang", "ban le",
                    "cham soc khach hang", "tai chinh", "quan tri")),
            Map.entry("Phục vụ, F&B", List.of("du lich", "nha hang", "khach san", "am thuc", "phuc vu", "dich vu")),
            Map.entry("Văn phòng, nội dung", List.of("bao chi", "truyen thong", "van hoc", "ngon ngu", "tin hoc",
                    "viet noi dung", "ke toan", "hanh chinh", "van phong", "word", "excel")),
            Map.entry("Kho vận", List.of("logistics", "van tai", "chuoi cung ung", "kho", "xuat nhap khau")),
            Map.entry("Sự kiện", List.of("su kien", "du lich", "truyen thong", "marketing", "to chuc su kien", "mc")),
            Map.entry("Giao hàng", List.of("logistics", "van tai", "giao hang", "xe may", "shipper")),
            Map.entry("Trợ lý nghiên cứu, phòng thí nghiệm", List.of("hoa hoc", "sinh hoc", "vat ly", "cong nghe sinh hoc",
                    "moi truong", "y duoc", "nong nghiep", "thuc pham", "ky thuat", "thi nghiem", "nghien cuu")),
            Map.entry("Khảo sát, nghiên cứu thị trường", List.of("xa hoi", "tam ly", "thong ke", "marketing", "kinh te",
                    "quan he cong chung", "khao sat", "nghien cuu")),
            Map.entry("Biên tập, viết nội dung", List.of("bao chi", "truyen thong", "van hoc", "ngon ngu", "bien tap",
                    "viet noi dung", "content", "quan he cong chung")),
            Map.entry("Kế toán, tài chính", List.of("ke toan", "kiem toan", "tai chinh", "ngan hang", "thue", "so sach")),
            Map.entry("Hỗ trợ y tế, chăm sóc sức khỏe", List.of("y khoa", "dieu duong", "duoc", "y te", "cham soc suc khoe",
                    "ky thuat y hoc", "dinh duong")),
            Map.entry("Chăm sóc khách hàng", List.of("cham soc khach hang", "giao tiep", "quan tri", "dich vu",
                    "tu van", "telesales")),
            Map.entry("Chụp và chỉnh sửa ảnh", List.of("nhiep anh", "chup anh", "photoshop", "lightroom", "thiet ke",
                    "my thuat")),
            Map.entry("Chỉnh sửa video", List.of("video", "premiere", "capcut", "dung phim", "truyen thong da phuong tien",
                    "after effects")),
            Map.entry("Thu ngân", List.of("ke toan", "tai chinh", "ngan hang", "thu ngan", "kinh te")),
            Map.entry("Pha chế", List.of("pha che", "barista", "nha hang", "khach san", "am thuc")),
            Map.entry("Tiếp thị, phát tờ rơi", List.of("marketing", "kinh doanh", "tiep thi", "quang cao")),
            Map.entry("Nhập liệu", List.of("tin hoc", "excel", "nhap lieu", "ke toan", "van phong", "cong nghe thong tin")),
            Map.entry("Thiết kế đồ họa", List.of("thiet ke", "do hoa", "my thuat", "photoshop", "illustrator", "figma",
                    "canva")),
            Map.entry("Lập trình, IT", List.of("cong nghe thong tin", "khoa hoc may tinh", "ky thuat phan mem", "lap trinh",
                    "code", "tin hoc", "he thong thong tin", "java", "python", "web")),
            Map.entry("Marketing, mạng xã hội", List.of("marketing", "truyen thong", "quang cao", "mang xa hoi",
                    "facebook", "tiktok", "content", "seo")),
            Map.entry("Livestream, bán hàng online", List.of("livestream", "ban hang online", "thuong mai dien tu",
                    "marketing", "tiktok", "shopee")),
            Map.entry("Dịch thuật, ngoại ngữ", List.of("ngon ngu", "tieng anh", "anh van", "tieng trung", "tieng nhat",
                    "tieng han", "bien dich", "phien dich", "dich thuat")),
            Map.entry("Dọn dẹp, giúp việc theo giờ", List.of("don dep", "giup viec", "ve sinh")),
            Map.entry("Bảo vệ, trông giữ xe", List.of("bao ve", "giu xe", "an ninh")));

    private static final Map<JobShift, String> SHIFT_NAMES = Map.of(JobShift.morning, "sáng", JobShift.afternoon, "chiều",
            JobShift.evening, "tối", JobShift.night, "đêm");

    /** Một việc được gợi ý: điểm phù hợp (0–100) và các lý do chính. */
    public record Recommendation(JobSummary job, int score, List<String> reasons) {
    }

    /**
     * @param missing thông tin còn thiếu làm gợi ý kém chính xác: city, major, shifts
     * @param cold    chưa biết gì về sinh viên (hồ sơ trống, chưa có hành vi): đang gợi ý tin được xem nhiều
     * @param ai      phần "hợp hồ sơ" đang được Gemini so theo nghĩa (false: đang dùng bảng từ khóa)
     * @param prefs   tùy chỉnh gợi ý hiện tại
     */
    public record Result(List<String> missing, boolean cold, boolean ai, JobPreferences.Prefs prefs,
                         List<Recommendation> items) {
    }

    /** Độ phù hợp của một tin cụ thể (trang chi tiết tin): điểm, điểm cộng và điều còn thiếu. */
    public record Match(Long jobId, int score, boolean ai, List<String> reasons, List<String> gaps) {
    }

    private final StudentProfileRepository profiles;
    private final JobRepository jobs;
    private final ApplicationRepository applications;
    private final SavedJobRepository savedJobs;
    private final JobInteractions interactions;
    private final JobPreferences preferences;
    private final JobEmbeddings embeddings;

    public RecommendationService(StudentProfileRepository profiles, JobRepository jobs, ApplicationRepository applications,
                                 SavedJobRepository savedJobs, JobInteractions interactions, JobPreferences preferences,
                                 JobEmbeddings embeddings) {
        this.profiles = profiles;
        this.jobs = jobs;
        this.applications = applications;
        this.savedJobs = savedJobs;
        this.interactions = interactions;
        this.preferences = preferences;
        this.embeddings = embeddings;
    }

    // ---------------------------------------------------------------- danh sách gợi ý

    /** Danh sách việc làm phù hợp, điểm cao trước. Ghi lại các tin đã gợi ý để đo tỉ lệ bấm. */
    @Transactional
    public Result recommend(Long studentId, int limit) {
        return recommend(studentId, limit, null, null, 0);
    }

    /**
     * Như trên, nhưng khi có vị trí (lat, lng) thì chỉ lấy việc trong bán kính radiusKm và chấm điểm khoảng cách
     * thay cho điểm thành phố. Tin chưa ghim vị trí vẫn được xét nếu cùng thành phố (không có khoảng cách).
     */
    @Transactional
    public Result recommend(Long studentId, int limit, Double lat, Double lng, double radiusKm) {
        Context ctx = context(studentId);
        Geo geo = lat == null || lng == null ? null : new Geo(lat, lng, Math.clamp(radiusKm, 0.5, 20));
        List<Job> open = jobs.findAll(JobSearch.open(LocalDate.now())).stream()
                .filter(j -> !ctx.applied().contains(j.getId()) && !ctx.dismissed().contains(j.getId()))
                .filter(j -> geo == null ? sameCityOrUnknown(ctx, j) : inRange(ctx, j, geo))
                .toList();
        Map<Long, float[]> vectors = ctx.vector() == null ? Map.of() : embeddings.jobVectors(open.stream().map(Job::getId).toList());
        int max = geo == null ? MAX_ITEMS : MAX_ITEMS_NEAR;
        List<Recommendation> items = open.stream()
                .map(j -> score(j, ctx, vectors.get(j.getId()), geo))
                .filter(s -> ctx.cold() || s.score() >= MIN_SCORE)
                // Điểm bằng nhau thì tin được xem nhiều hơn, rồi tin mới hơn đứng trước
                .sorted(Comparator.comparingInt(Scored::score).reversed()
                        .thenComparing(Comparator.comparingInt((Scored s) -> s.job().getViewCount()).reversed())
                        .thenComparing(Comparator.comparing((Scored s) -> s.job().getCreatedAt()).reversed()))
                .limit(Math.min(Math.max(limit, 1), max))
                .map(s -> new Recommendation(JobSummary.from(s.job(), s.distanceKm()), s.score(),
                        ctx.cold() ? List.of("Được nhiều sinh viên xem") : s.reasons()))
                .toList();
        interactions.recordShown(studentId, items.stream().map(r -> r.job().id()).toList());
        return new Result(ctx.missing(), ctx.cold(), !vectors.isEmpty(), ctx.prefs(), items);
    }

    /** Vị trí người tìm và bán kính (km). */
    private record Geo(double lat, double lng, double radiusKm) {
    }

    /** Khác thành phố thì không gợi ý (khi sinh viên đã điền thành phố). */
    private static boolean sameCityOrUnknown(Context ctx, Job j) {
        return ctx.city() == null || ctx.city().equals(j.getCity());
    }

    /** Tin có ghim vị trí: nằm trong bán kính. Tin chưa ghim: cùng thành phố với sinh viên. */
    private static boolean inRange(Context ctx, Job j, Geo geo) {
        if (j.getLatitude() == null || j.getLongitude() == null) {
            return sameCityOrUnknown(ctx, j);
        }
        return GeoUtils.distanceKm(geo.lat(), geo.lng(), j.getLatitude(), j.getLongitude()) <= geo.radiusKm();
    }

    /**
     * Mức gần 0..1: trong 1 km đầu được trọn điểm, rồi giảm đều về 0 ở mép bán kính.
     */
    public static double distanceFit(double km, double radiusKm) {
        if (km <= 1 || radiusKm <= 1) {
            return km <= radiusKm ? 1 : 0;
        }
        return Math.max(0, Math.min(1, 1 - (km - 1) / (radiusKm - 1)));
    }

    /** Độ phù hợp của sinh viên với một tin, kèm điều còn thiếu (ví dụ tin yêu cầu CV mà chưa có CV). */
    @Transactional
    public Match match(Long studentId, Long jobId) {
        Job job = jobs.findById(jobId).filter(j -> j.getStatus() == JobStatus.approved || j.getStatus() == JobStatus.closed)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy tin tuyển dụng."));
        Context ctx = context(studentId);
        float[] v = ctx.vector() == null ? null : embeddings.jobVectors(List.of(jobId)).get(jobId);
        Scored s = score(job, ctx, v, null);
        return new Match(jobId, s.score(), v != null, s.reasons(), s.gaps());
    }

    @Transactional
    public void dismiss(Long studentId, Long jobId) {
        requireJob(jobId);
        interactions.record(studentId, jobId, JobInteractions.DISMISS);
    }

    @Transactional
    public void undoDismiss(Long studentId, Long jobId) {
        interactions.undoDismiss(studentId, jobId);
    }

    /** Sinh viên bấm vào một tin từ danh sách gợi ý. */
    @Transactional
    public void click(Long studentId, Long jobId) {
        requireJob(jobId);
        interactions.record(studentId, jobId, JobInteractions.CLICK);
    }

    @Transactional(readOnly = true)
    public JobPreferences.Prefs preferences(Long studentId) {
        return preferences.get(studentId);
    }

    @Transactional
    public JobPreferences.Prefs savePreferences(Long studentId, JobPreferences.Prefs prefs) {
        profile(studentId);
        try {
            return preferences.save(studentId, prefs);
        } catch (IllegalArgumentException e) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Ca làm không hợp lệ.");
        }
    }

    // ---------------------------------------------------------------- dữ liệu về sinh viên

    /**
     * Mọi thứ biết về sinh viên, chuẩn bị một lần rồi dùng để chấm mọi tin.
     *
     * @param vector      vector Gemini của ngành học, kỹ năng (null: không có, so bằng bảng từ khóa)
     * @param profileCats ngành nghề hợp hồ sơ theo bảng từ khóa → lý do ("Hợp ngành học …", "Có kỹ năng …")
     * @param interest    mức đã quan tâm từng ngành nghề trong 30 ngày, 0..1 (ngành quan tâm nhiều nhất là 1)
     */
    private record Context(String city, String major, boolean hasProfile, boolean hasCv, float[] vector, JobPreferences.Prefs prefs,
                           Set<JobShift> shifts, Map<String, String> profileCats, Map<Integer, Double> interest,
                           Set<Long> applied, Set<Long> dismissed, List<String> missing, boolean cold) {
    }

    private Context context(Long studentId) {
        StudentProfile p = profile(studentId);
        Instant since = Instant.now().minus(BEHAVIOR_WINDOW);
        List<String> skills = p.getSkills().stream().map(Skill::getName).toList();
        boolean hasBio = p.getBio() != null && !p.getBio().isBlank();
        boolean hasProfile = p.getMajor() != null || !skills.isEmpty() || hasBio;
        Map<String, String> profileCats = profileCategories(p.getMajor(), skills, p.getBio());

        // Đã quan tâm: mỗi tin đã xem, lưu, ứng tuyển trong 30 ngày tính một lượt cho ngành của tin; "Không quan tâm" trừ một
        Map<Long, Integer> signals = new HashMap<>();
        Set<Long> applied = new HashSet<>();
        for (Application a : applications.findByStudent_UserIdOrderByCreatedAtDesc(studentId)) {
            if (a.getStatus() != ApplicationStatus.cancelled) {
                applied.add(a.getJob().getId());
            }
            if (a.getCreatedAt().isAfter(since)) signals.merge(a.getJob().getId(), 1, Integer::sum);
        }
        for (SavedJob s : savedJobs.findByIdStudentIdOrderByCreatedAtDesc(studentId)) {
            if (s.getCreatedAt().isAfter(since)) signals.merge(s.getId().jobId(), 1, Integer::sum);
        }
        Set<Long> dismissed = new HashSet<>();
        for (JobInteractions.Interaction i : interactions.of(studentId)) {
            boolean dismiss = JobInteractions.DISMISS.equals(i.kind());
            if (dismiss) dismissed.add(i.jobId());
            if (i.lastAt().isAfter(since)) signals.merge(i.jobId(), dismiss ? -1 : 1, Integer::sum);
        }
        Map<Integer, Integer> byCategory = new HashMap<>();
        if (!signals.isEmpty()) {
            for (Job j : jobs.findAllById(signals.keySet())) {
                byCategory.merge(j.getCategory().getId(), signals.get(j.getId()), Integer::sum);
            }
        }
        int max = byCategory.values().stream().mapToInt(Integer::intValue).max().orElse(0);
        Map<Integer, Double> interest = new HashMap<>();
        if (max > 0) {
            byCategory.forEach((cat, n) -> interest.put(cat, Math.max(0, n) / (double) max));
        }

        JobPreferences.Prefs prefs = preferences.get(studentId);
        List<String> missing = new ArrayList<>();
        if (p.getCity() == null) missing.add("city");
        if (!hasProfile) missing.add("major");
        if (prefs.shifts().isEmpty()) missing.add("shifts");
        boolean cold = p.getCity() == null && !hasProfile && interest.isEmpty();
        return new Context(p.getCity(), p.getMajor(), hasProfile, p.getCvKey() != null, embeddings.studentVector(p), prefs,
                prefs.shiftSet(), profileCats, interest, applied, dismissed, missing, cold);
    }

    /**
     * Tin có ghi ngành học phù hợp và ngành sinh viên đang học khớp với một trong số đó
     * (so không phân biệt hoa thường, bỏ dấu, một chuỗi chứa chuỗi kia).
     */
    public static boolean matchesMajor(Job job, String major) {
        if (major == null || major.isBlank()) {
            return false;
        }
        String m = normalize(major);
        return job.targetMajorList().stream().map(RecommendationService::normalize)
                .anyMatch(t -> t.length() >= 3 && (m.contains(t) || (m.length() >= 3 && t.contains(m))));
    }

    /** Quy độ gần về nghĩa (cosine) ra mức hợp 0..1. Dùng chung với mục Tìm ứng viên của nhà tuyển dụng. */
    public static double semanticFit(double similarity, boolean hasMajor) {
        double low = hasMajor ? SIM_LOW : SIM_LOW_NO_MAJOR;
        double high = hasMajor ? SIM_HIGH : SIM_HIGH_NO_MAJOR;
        return Math.max(0, Math.min(1, (similarity - low) / (high - low)));
    }

    /** Bảng từ khóa: ngành nghề nào hợp ngành học / kỹ năng (dùng khi chưa có vector Gemini). */
    /**
     * Ngành nghề hợp hồ sơ theo bảng từ khóa. Không có ngành học (tài khoản Tự do) thì so thêm phần giới thiệu bản thân.
     */
    public static Map<String, String> profileCategories(String major, List<String> skills, String bio) {
        Map<String, String> result = keywordCategories(major, skills);
        if (major == null && bio != null && !bio.isBlank()) {
            String bioNorm = normalize(bio);
            CATEGORY_KEYWORDS.forEach((cat, keywords) -> {
                if (keywords.stream().anyMatch(k -> k.length() >= 3 && bioNorm.contains(k))) {
                    result.putIfAbsent(cat, "Hợp kinh nghiệm bạn giới thiệu");
                }
            });
        }
        return result;
    }

    public static Map<String, String> keywordCategories(String major, List<String> skills) {
        String majorNorm = major == null ? "" : normalize(major);
        List<String> skillsNorm = skills.stream().map(RecommendationService::normalize).toList();
        Map<String, String> result = new HashMap<>();
        CATEGORY_KEYWORDS.forEach((cat, keywords) -> {
            if (!majorNorm.isEmpty() && keywords.stream().anyMatch(majorNorm::contains)) {
                result.put(cat, "Hợp ngành học " + major);
                return;
            }
            for (int i = 0; i < skills.size(); i++) {
                String s = skillsNorm.get(i);
                if (keywords.stream().anyMatch(k -> s.contains(k) || k.contains(s) && s.length() >= 3)) {
                    result.put(cat, "Có kỹ năng " + skills.get(i));
                    return;
                }
            }
        });
        return result;
    }

    // ---------------------------------------------------------------- chấm điểm một tin

    private record Scored(Job job, int score, List<String> reasons, List<String> gaps, Double distanceKm) {
    }

    /**
     * jobVector: vector Gemini của tin (null: chưa có, so bằng bảng từ khóa).
     * geo: vị trí người tìm (null: chấm theo thành phố như trước, có: chấm theo khoảng cách).
     */
    private Scored score(Job job, Context ctx, float[] jobVector, Geo geo) {
        List<String> reasons = new ArrayList<>();
        List<String> gaps = new ArrayList<>();
        String cat = job.getCategory().getName();

        // 1. Ngành nghề: mức cao hơn giữa "hợp hồ sơ" và "đã quan tâm"
        double fit;
        if (!ctx.hasProfile()) {
            fit = 0.5;
        } else if (ctx.vector() != null && jobVector != null) {
            double sim = GeminiEmbeddings.dot(ctx.vector(), jobVector);
            fit = semanticFit(sim, ctx.major() != null);
            if (fit >= 0.5) reasons.add(ctx.major() != null ? "AI: hợp ngành học, kỹ năng của bạn"
                    : "AI: hợp kỹ năng, kinh nghiệm của bạn");
        } else {
            String why = ctx.profileCats().get(cat);
            fit = why != null ? 1 : 0;
            if (why != null) reasons.add(why);
        }
        // Tin ghi rõ "ngành học phù hợp" khớp với ngành sinh viên đang học thì hợp ngành trọn điểm
        if (ctx.hasProfile() && matchesMajor(job, ctx.major())) {
            fit = 1;
            reasons.add("Đúng chuyên ngành bạn học");
        }
        double interest = ctx.interest().getOrDefault(job.getCategory().getId(), 0.0);
        if (interest >= 0.5) reasons.add("Bạn hay quan tâm việc " + cat);
        double category = ctx.interest().isEmpty() && !ctx.hasProfile() ? 0.5 : Math.max(fit, interest);

        // 2. Thành phố (lý do "Ở …" thêm sau cùng: trong danh sách gợi ý việc nào cũng cùng thành phố)
        double city;
        boolean sameCity = false;
        Double distanceKm = null;
        if (geo != null && job.getLatitude() != null && job.getLongitude() != null) {
            // Có vị trí người tìm và tin có ghim: điểm theo khoảng cách thật
            distanceKm = GeoUtils.distanceKm(geo.lat(), geo.lng(), job.getLatitude(), job.getLongitude());
            city = distanceFit(distanceKm, geo.radiusKm());
        } else if (geo != null) {
            // Tin chưa ghim vị trí: không biết khoảng cách, cùng thành phố thì được nửa điểm
            city = 0.5;
            gaps.add("Tin chưa ghim vị trí nên chưa biết cách bạn bao xa");
        } else if (ctx.city() == null) {
            city = 0.5;
        } else if (ctx.city().equals(job.getCity())) {
            city = 1;
            sameCity = true;
        } else {
            city = 0;
            gaps.add("Việc ở " + job.getCity() + ", khác thành phố bạn đang ở");
        }

        // 3. Ca làm
        double shift;
        if (ctx.shifts().isEmpty()) {
            shift = 0.5;
        } else {
            List<String> common = job.getShifts().stream().filter(ctx.shifts()::contains).sorted()
                    .map(SHIFT_NAMES::get).toList();
            if (!common.isEmpty()) {
                shift = 1;
                reasons.add("Có ca " + String.join(", ", common) + " bạn muốn làm");
            } else {
                shift = 0;
                gaps.add("Không có ca bạn muốn làm");
            }
        }

        if (sameCity) {
            reasons.add("Ở " + ctx.city());
        }
        if (job.isCvRequired() && !ctx.hasCv()) {
            gaps.add("Tin yêu cầu CV, bạn chưa có CV trong hồ sơ");
        }
        int total = (int) Math.round(W_CATEGORY * category + W_CITY * city + W_SHIFT * shift);
        return new Scored(job, total, reasons.stream().limit(3).toList(), gaps, distanceKm);
    }

    private void requireJob(Long jobId) {
        if (!jobs.existsById(jobId)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy tin tuyển dụng.");
        }
    }

    private StudentProfile profile(Long studentId) {
        return profiles.findById(studentId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy hồ sơ sinh viên."));
    }

    /** Viết thường, bỏ dấu tiếng Việt ("Sư phạm" → "su pham") để so khớp từ khóa. */
    public static String normalize(String s) {
        String noMarks = Normalizer.normalize(s.toLowerCase(Locale.ROOT), Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "");
        return noMarks.replace('đ', 'd');
    }
}
