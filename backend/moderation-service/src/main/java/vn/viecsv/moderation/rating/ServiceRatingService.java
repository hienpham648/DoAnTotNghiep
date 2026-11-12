package vn.viecsv.moderation.rating;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.viecsv.common.ApiException;
import vn.viecsv.moderation.user.CompanyRepository;
import vn.viecsv.moderation.user.StudentRepository;

/**
 * Đánh giá dịch vụ (feedback về chính hệ thống): mọi dịch vụ người dùng dùng đều có chỗ đánh giá.
 * - Nhà tuyển dụng: đăng tin trả phí (job_fee), gói mở khóa xem hồ sơ (candidate_pass), trợ lý AI (assistant).
 * - Sinh viên: gợi ý việc làm (recommendation), trợ lý AI (assistant).
 * Quản trị viên xem điểm trung bình từng dịch vụ và đọc nhận xét để cải thiện.
 */
@Service
public class ServiceRatingService {

    public static final String JOB_FEE = "job_fee";
    public static final String CANDIDATE_PASS = "candidate_pass";
    public static final String ASSISTANT = "assistant";
    public static final String RECOMMENDATION = "recommendation";

    private static final Map<String, Set<String>> ALLOWED = Map.of(
            "employer", Set.of(JOB_FEE, CANDIDATE_PASS, ASSISTANT),
            "student", Set.of(RECOMMENDATION, ASSISTANT));
    /** Dịch vụ trả phí: đánh giá theo từng giao dịch, refKey do web gửi lên (mã giao dịch). */
    private static final Set<String> PER_TRANSACTION = Set.of(JOB_FEE, CANDIDATE_PASS);
    private static final Map<String, String> LABELS = Map.of(
            JOB_FEE, "Đăng tin trả phí", CANDIDATE_PASS, "Mở khóa xem hồ sơ",
            ASSISTANT, "Trợ lý AI", RECOMMENDATION, "Gợi ý việc làm");
    private static final List<String> ORDER = List.of(JOB_FEE, CANDIDATE_PASS, ASSISTANT, RECOMMENDATION);
    private static final int LOW_RATING = 2;
    private static final int LOW_RATING_MIN_COMMENT = 10;
    private static final ZoneId VN = ZoneId.of("Asia/Ho_Chi_Minh");

    public record RatingRequest(
            @NotBlank(message = "Thiếu tên dịch vụ.")
            String service,
            @Size(max = 40, message = "Mã tham chiếu quá dài.")
            String refKey,
            @NotNull(message = "Vui lòng chọn số sao.")
            @Min(value = 1, message = "Số sao từ 1 đến 5.") @Max(value = 5, message = "Số sao từ 1 đến 5.")
            Integer rating,
            @Size(max = 1000, message = "Nhận xét tối đa 1000 ký tự.")
            String comment) {
    }

    /** Một đánh giá mình đã gửi (web dùng để không hỏi lại). */
    public record Mine(String service, String refKey, int rating) {
    }

    public record RatingView(Long id, String service, String serviceLabel, String refKey, int rating, String comment,
                             Instant createdAt, String userRole, Long userId, String userName) {
    }

    /** Điểm từng dịch vụ: số đánh giá, điểm trung bình, số đánh giá thấp (1-2 sao). */
    public record ServiceSummary(String service, String label, long count, Double average, long low) {
    }

    public record AdminOverview(List<ServiceSummary> summary, List<RatingView> items) {
    }

    private final ServiceRatingRepository ratings;
    private final StudentRepository students;
    private final CompanyRepository companies;

    public ServiceRatingService(ServiceRatingRepository ratings, StudentRepository students, CompanyRepository companies) {
        this.ratings = ratings;
        this.students = students;
        this.companies = companies;
    }

    @Transactional
    public Mine submit(Long userId, String role, RatingRequest req) {
        String service = req.service().trim();
        if (!ALLOWED.getOrDefault(role, Set.of()).contains(service)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Dịch vụ này không có mục đánh giá cho tài khoản của bạn.");
        }
        String refKey;
        if (PER_TRANSACTION.contains(service)) {
            refKey = req.refKey() == null ? "" : req.refKey().trim();
            if (refKey.isEmpty()) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Thiếu mã giao dịch cần đánh giá.");
            }
        } else {
            // Dịch vụ dùng hằng ngày: mỗi ngày đánh giá một lần
            refKey = LocalDate.now(VN).toString();
        }
        String comment = req.comment() == null || req.comment().isBlank() ? null : req.comment().trim();
        if (req.rating() <= LOW_RATING && (comment == null || comment.length() < LOW_RATING_MIN_COMMENT)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Chấm " + req.rating() + " sao thì vui lòng nêu lý do (tối thiểu "
                    + LOW_RATING_MIN_COMMENT + " ký tự) để chúng tôi cải thiện dịch vụ.", "COMMENT_REQUIRED");
        }
        if (ratings.existsByUserIdAndServiceAndRefKey(userId, service, refKey)) {
            throw new ApiException(HttpStatus.CONFLICT, "Bạn đã đánh giá dịch vụ này rồi, cảm ơn bạn.");
        }
        ratings.save(new ServiceRating(userId, role, service, refKey, req.rating(), comment, Instant.now()));
        return new Mine(service, refKey, req.rating());
    }

    @Transactional(readOnly = true)
    public List<Mine> mine(Long userId) {
        return ratings.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(r -> new Mine(r.getService(), r.getRefKey(), r.getRating())).toList();
    }

    /** Quản trị viên: điểm từng dịch vụ và các đánh giá mới nhất (tối đa 300), lọc theo dịch vụ nếu có. */
    @Transactional(readOnly = true)
    public AdminOverview overview(String service) {
        Map<String, List<ServiceRating>> byService = ratings.findAll().stream()
                .collect(Collectors.groupingBy(ServiceRating::getService));
        List<ServiceSummary> summary = new ArrayList<>();
        for (String s : ORDER) {
            List<ServiceRating> list = byService.getOrDefault(s, List.of());
            Double avg = list.isEmpty() ? null
                    : Math.round(list.stream().mapToInt(ServiceRating::getRating).average().orElse(0) * 10) / 10.0;
            summary.add(new ServiceSummary(s, LABELS.get(s), list.size(), avg,
                    list.stream().filter(r -> r.getRating() <= LOW_RATING).count()));
        }
        List<ServiceRating> items = service == null || service.isBlank()
                ? ratings.findTop300ByOrderByCreatedAtDesc() : ratings.findTop300ByServiceOrderByCreatedAtDesc(service);
        Map<Long, String> names = new LinkedHashMap<>();
        for (ServiceRating r : items) {
            names.computeIfAbsent(r.getUserId(), id -> "student".equals(r.getUserRole())
                    ? students.findById(id).map(x -> x.getFullName()).orElse("Sinh viên " + id)
                    : companies.findById(id).map(x -> x.getCompanyName()).orElse("Nhà tuyển dụng " + id));
        }
        List<RatingView> views = items.stream().sorted(Comparator.comparing(ServiceRating::getCreatedAt).reversed())
                .map(r -> new RatingView(r.getId(), r.getService(), LABELS.getOrDefault(r.getService(), r.getService()),
                        r.getRefKey(), r.getRating(), r.getComment(), r.getCreatedAt(), r.getUserRole(), r.getUserId(),
                        names.get(r.getUserId())))
                .toList();
        return new AdminOverview(summary, views);
    }
}
