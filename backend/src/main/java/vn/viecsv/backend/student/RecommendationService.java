package vn.viecsv.backend.student;

import java.text.Normalizer;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.viecsv.backend.common.ApiException;
import vn.viecsv.backend.job.ApplicationRepository;
import vn.viecsv.backend.job.Job;
import vn.viecsv.backend.job.JobDtos.JobSummary;
import vn.viecsv.backend.job.JobEnums.ApplicationStatus;
import vn.viecsv.backend.job.JobEnums.JobShift;
import vn.viecsv.backend.job.JobRepository;
import vn.viecsv.backend.job.JobSearch;
import vn.viecsv.backend.user.Availability;
import vn.viecsv.backend.user.Skill;
import vn.viecsv.backend.user.StudentProfile;
import vn.viecsv.backend.user.StudentProfileRepository;

/**
 * Gợi ý việc làm phù hợp cho sinh viên (chức năng mở rộng "gợi ý việc làm thông minh").
 *
 * Chấm điểm theo quy tắc, không dùng AI, để giải thích được vì sao một việc được gợi ý:
 *   điểm = 50% hợp lịch rảnh + 25% cùng thành phố + 25% hợp ngành học / kỹ năng.
 * Thông tin nào sinh viên chưa điền thì tiêu chí đó tính nửa điểm (không cộng, không trừ),
 * và báo lại để sinh viên bổ sung.
 * Không gợi ý: việc không trùng ca rảnh nào, và việc ở thành phố khác (khi sinh viên đã điền thành phố),
 * vì việc bán thời gian ở thành phố khác thì sinh viên không đi làm được.
 */
@Service
public class RecommendationService {

    private static final double W_SCHEDULE = 0.50;
    private static final double W_CITY = 0.25;
    private static final double W_FIELD = 0.25;
    private static final int MIN_SCORE = 40;
    private static final int MAX_ITEMS = 20;

    /**
     * Từ khóa (viết thường, bỏ dấu) cho biết ngành học / kỹ năng liên quan tới từng ngành nghề.
     * Muốn gợi ý chính xác hơn thì bổ sung từ khóa ở đây.
     */
    private static final Map<String, List<String>> CATEGORY_KEYWORDS = Map.of(
            "Gia sư, trợ giảng", List.of("su pham", "giao duc", "ngon ngu", "tieng anh", "anh van", "toan",
                    "vat ly", "hoa hoc", "van hoc", "day kem", "gia su", "tro giang"),
            "Bán hàng", List.of("kinh doanh", "thuong mai", "marketing", "ban hang", "ban le",
                    "cham soc khach hang", "tai chinh"),
            "Phục vụ, F&B", List.of("du lich", "nha hang", "khach san", "am thuc", "pha che", "phuc vu",
                    "dich vu", "barista"),
            "Văn phòng, nội dung", List.of("bao chi", "truyen thong", "van hoc", "marketing", "ngon ngu",
                    "cong nghe thong tin", "tin hoc", "viet noi dung", "thiet ke", "ke toan", "code", "lap trinh"),
            "Kho vận", List.of("logistics", "van tai", "chuoi cung ung", "kho", "xuat nhap khau"),
            "Sự kiện", List.of("su kien", "du lich", "truyen thong", "marketing", "to chuc su kien"));

    public record Recommendation(JobSummary job, int score, List<String> reasons) {
    }

    /** missing: thông tin hồ sơ còn thiếu làm gợi ý kém chính xác (availability, city, major). */
    public record Result(List<String> missing, List<Recommendation> items) {
    }

    private final StudentProfileRepository profiles;
    private final JobRepository jobs;
    private final ApplicationRepository applications;

    public RecommendationService(StudentProfileRepository profiles, JobRepository jobs,
                                 ApplicationRepository applications) {
        this.profiles = profiles;
        this.jobs = jobs;
        this.applications = applications;
    }

    @Transactional(readOnly = true)
    public Result recommend(Long studentId) {
        StudentProfile p = profiles.findById(studentId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy hồ sơ sinh viên."));

        // Buổi rảnh của sinh viên trùng tên với ca của tin: sáng / chiều / tối / đêm
        Set<JobShift> freeShifts = EnumSet.noneOf(JobShift.class);
        for (Availability a : p.getAvailability()) {
            freeShifts.add(JobShift.valueOf(a.getShift().name()));
        }
        boolean hasSchedule = !freeShifts.isEmpty();
        String city = p.getCity();
        // Ngành học và từng kỹ năng, viết thường bỏ dấu để dò từ khóa
        String major = p.getMajor();
        List<String> skillNames = p.getSkills().stream().map(Skill::getName).toList();
        Profile profile = new Profile(freeShifts, city, major, major == null ? "" : normalize(major), skillNames);

        List<String> missing = new ArrayList<>();
        if (!hasSchedule) missing.add("availability");
        if (city == null) missing.add("city");
        if (p.getMajor() == null) missing.add("major");

        // Bỏ các tin sinh viên đã ứng tuyển (đơn chưa hủy)
        Set<Long> applied = applications.findByStudent_UserIdOrderByCreatedAtDesc(studentId).stream()
                .filter(a -> a.getStatus() != ApplicationStatus.cancelled)
                .map(a -> a.getJob().getId())
                .collect(Collectors.toSet());

        List<Recommendation> items = jobs.findAll(JobSearch.open(LocalDate.now())).stream()
                .filter(j -> !applied.contains(j.getId()))
                .map(j -> score(j, profile))
                .filter(r -> r != null && r.score() >= MIN_SCORE)
                .sorted(Comparator.comparingInt(Recommendation::score).reversed()
                        .thenComparing(r -> r.job().deadline()))
                .limit(MAX_ITEMS)
                .toList();
        return new Result(missing, items);
    }

    /** Thông tin hồ sơ dùng để chấm điểm (chuẩn bị một lần, dùng cho mọi tin). */
    private record Profile(Set<JobShift> freeShifts, String city, String major, String majorNorm,
                           List<String> skills) {
    }

    /** Chấm điểm một tin; trả null nếu không gợi ý (không trùng ca rảnh, hoặc khác thành phố). */
    private Recommendation score(Job job, Profile p) {
        List<String> reasons = new ArrayList<>();

        // 1. Lịch rảnh: tỉ lệ ca của tin mà sinh viên rảnh
        double schedule;
        if (!p.freeShifts().isEmpty()) {
            List<JobShift> matched = job.getShifts().stream().filter(p.freeShifts()::contains).sorted().toList();
            if (matched.isEmpty()) {
                return null;
            }
            schedule = (double) matched.size() / job.getShifts().size();
            reasons.add("Hợp lịch rảnh: " + matched.stream().map(RecommendationService::shiftLabel)
                    .collect(Collectors.joining(", ")));
        } else {
            schedule = 0.5;
        }

        // 2. Thành phố: khác thành phố thì không gợi ý
        double cityScore;
        if (p.city() == null) {
            cityScore = 0.5;
        } else if (p.city().equals(job.getCity())) {
            cityScore = 1;
            reasons.add("Ở " + p.city());
        } else {
            return null;
        }

        // 3. Ngành học / kỹ năng: có từ khóa của ngành nghề tin này. Ghi rõ khớp ngành nào hay kỹ năng nào.
        double field;
        if (p.major() == null && p.skills().isEmpty()) {
            field = 0.5;
        } else {
            List<String> keywords = CATEGORY_KEYWORDS.getOrDefault(job.getCategory().getName(), List.of());
            String matchedSkill = p.skills().stream()
                    .filter(s -> keywords.stream().anyMatch(normalize(s)::contains))
                    .findFirst().orElse(null);
            if (keywords.stream().anyMatch(p.majorNorm()::contains)) {
                field = 1;
                reasons.add("Hợp ngành " + p.major());
            } else if (matchedSkill != null) {
                field = 1;
                reasons.add("Có kỹ năng " + matchedSkill);
            } else {
                field = 0;
            }
        }

        int total = (int) Math.round(100 * (W_SCHEDULE * schedule + W_CITY * cityScore + W_FIELD * field));
        return new Recommendation(JobSummary.from(job), total, reasons);
    }

    private static String shiftLabel(JobShift s) {
        return switch (s) {
            case morning -> "sáng";
            case afternoon -> "chiều";
            case evening -> "tối";
            case night -> "đêm";
        };
    }

    /** Viết thường, bỏ dấu tiếng Việt ("Sư phạm" → "su pham") để so khớp từ khóa. */
    static String normalize(String s) {
        String noMarks = Normalizer.normalize(s.toLowerCase(Locale.ROOT), Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "");
        return noMarks.replace('đ', 'd');
    }
}
