package vn.viecsv.recruitment.job;

import java.util.Map;
import java.util.HashMap;
import jakarta.servlet.http.HttpServletRequest;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;
import java.util.stream.Stream;
import vn.viecsv.recruitment.student.JobInteractions;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vn.viecsv.common.ApiException;
import vn.viecsv.common.JwtConstants;
import vn.viecsv.recruitment.job.JobDtos.CategoryInfo;
import vn.viecsv.recruitment.job.JobDtos.CompanyInfo;
import vn.viecsv.recruitment.job.JobDtos.CompanyPage;
import vn.viecsv.recruitment.job.JobDtos.JobDetail;
import vn.viecsv.recruitment.job.JobDtos.JobPage;
import vn.viecsv.recruitment.job.JobDtos.JobSummary;
import vn.viecsv.recruitment.job.JobEnums.ApplicationStatus;
import vn.viecsv.recruitment.job.JobEnums.EmploymentType;
import vn.viecsv.recruitment.job.JobEnums.JobShift;
import vn.viecsv.recruitment.job.JobEnums.SalaryUnit;
import vn.viecsv.recruitment.job.JobEnums.JobStatus;
import vn.viecsv.recruitment.job.JobEnums.JobTier;
import vn.viecsv.recruitment.user.CompanyRepository;

/**
 * API công khai, không cần đăng nhập: xem, tìm việc làm (UC01–UC04).
 */
@RestController
@RequestMapping("/api")
public class PublicJobController {

    private final JobRepository jobs;
    private final CategoryRepository categories;
    private final CompanyRepository companies;
    private final ApplicationRepository applications;

    private final CityRepository cities;

    private final JobViews views;
    private final JobInteractions interactions;
    private final JobImageService images;

    public PublicJobController(JobRepository jobs, CategoryRepository categories, CompanyRepository companies,
                               ApplicationRepository applications, CityRepository cities, JobViews views,
                               JobInteractions interactions, JobImageService images) {
        this.images = images;
        this.applications = applications;
        this.cities = cities;
        this.views = views;
        this.interactions = interactions;
        this.jobs = jobs;
        this.categories = categories;
        this.companies = companies;
    }

    @GetMapping("/categories")
    @Transactional(readOnly = true)
    public List<CategoryInfo> categories() {
        Map<Integer, Long> open = new HashMap<>();
        for (Object[] row : jobs.countByCategory(JobStatus.approved, LocalDate.now())) {
            open.put((Integer) row[0], (Long) row[1]);
        }
        return categories.findAllByOrderByNameAsc().stream()
                .map(c -> new CategoryInfo(c.getId(), c.getName(), open.getOrDefault(c.getId(), 0L)))
                .toList();
    }

    /** Danh mục thành phố (bảng cities), cho các ô chọn thành phố trên web. */
    @GetMapping("/cities")
    @Transactional(readOnly = true)
    public List<String> cities() {
        return cities.findAllByOrderBySortOrderAscNameAsc().stream().map(City::getName).toList();
    }

    /** UC01, UC02: danh sách việc làm đang tuyển, có lọc và sắp xếp. */
    @GetMapping("/jobs")
    @Transactional(readOnly = true)
    public List<JobSummary> search(@RequestParam(required = false) String q,
                                   @RequestParam(required = false) String city,
                                   @RequestParam(required = false) String category,
                                   @RequestParam(required = false) EmploymentType employmentType,
                                   @RequestParam(required = false) JobTier tier,
                                   @RequestParam(required = false) Boolean cvRequired,
                                   @RequestParam(required = false) Integer minHourly,
                                   @RequestParam(required = false) SalaryUnit unit,
                                   @RequestParam(required = false) List<JobShift> shifts,
                                   @RequestParam(required = false) Double lat,
                                   @RequestParam(required = false) Double lng,
                                   @RequestParam(defaultValue = "5") double radiusKm,
                                   @RequestParam(defaultValue = "new") String sort,
                                   @RequestParam(defaultValue = "50") int limit) {
        boolean near = lat != null && lng != null;
        if (near && (Math.abs(lat) > 90 || Math.abs(lng) > 180)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Vị trí không hợp lệ.");
        }
        double radius = Math.clamp(radiusKm, 0.5, 50);

        Specification<Job> spec = filters(q, city, category, employmentType, tier, cvRequired, minHourly, unit, shifts,
                near ? JobSearch.nearBox(lat, lng, radius) : null);
        List<Job> found = jobs.findAll(spec, order(sort));
        int max = Math.clamp(limit, 1, 100);

        if (!near) {
            return found.stream().limit(max).map(JobSummary::from).toList();
        }
        // Việc gần tôi (UC02): tính khoảng cách thật, bỏ các tin ở góc khung vuông nằm ngoài bán kính.
        // Sắp gần nhất trước, trừ khi người dùng chọn "Sắp hết hạn".
        Stream<JobSummary> withDistance = found.stream()
                .map(j -> JobSummary.from(j, GeoUtils.distanceKm(lat, lng, j.getLatitude(), j.getLongitude())))
                .filter(s -> s.distanceKm() <= radius);
        if (!"deadline".equals(sort)) {
            withDistance = withDistance.sorted(Comparator.comparingDouble(JobSummary::distanceKm));
        }
        return withDistance.limit(max).toList();
    }

    /**
     * UC01, UC02: như /jobs nhưng trả từng trang, kèm tổng số tin, cho trang danh sách việc làm.
     * Database chỉ đọc đúng số tin của trang đang xem. Không dùng cho "Việc gần tôi"
     * (bản đồ cần mọi tin trong bán kính nên vẫn gọi /jobs).
     */
    @GetMapping("/jobs/page")
    @Transactional(readOnly = true)
    public JobPage searchPage(@RequestParam(required = false) String q,
                              @RequestParam(required = false) String city,
                              @RequestParam(required = false) String category,
                              @RequestParam(required = false) EmploymentType employmentType,
                              @RequestParam(required = false) JobTier tier,
                              @RequestParam(required = false) Boolean cvRequired,
                              @RequestParam(required = false) Integer minHourly,
                              @RequestParam(required = false) SalaryUnit unit,
                              @RequestParam(required = false) List<JobShift> shifts,
                              @RequestParam(defaultValue = "new") String sort,
                              @RequestParam(defaultValue = "1") int page,
                              @RequestParam(defaultValue = "10") int size) {
        int pageSize = Math.clamp(size, 1, 50);
        Specification<Job> spec = filters(q, city, category, employmentType, tier, cvRequired, minHourly, unit, shifts, null);
        // Thêm id vào cuối thứ tự sắp xếp để hai tin giống nhau mọi tiêu chí không đổi chỗ giữa các trang
        Sort stable = order(sort).and(Sort.by(Sort.Order.desc("id")));
        Page<Job> found = jobs.findAll(spec, PageRequest.of(Math.max(page, 1) - 1, pageSize, stable));
        return new JobPage(found.map(JobSummary::from).getContent(), found.getTotalElements(),
                found.getNumber() + 1, pageSize, found.getTotalPages());
    }

    /** Ghép các điều kiện tìm có giá trị; điều kiện nào trống (null) thì bỏ qua. Luôn chỉ lấy tin đang tuyển. */
    private static Specification<Job> filters(String q, String city, String category, EmploymentType employmentType,
                                              JobTier tier, Boolean cvRequired, Integer minHourly,
                                              SalaryUnit unit, List<JobShift> shifts, Specification<Job> nearBox) {
        return Stream.of(
                        JobSearch.open(LocalDate.now()), JobSearch.keyword(q), JobSearch.city(city),
                        JobSearch.category(category), JobSearch.employmentType(employmentType), JobSearch.tier(tier),
                        JobSearch.cvRequired(cvRequired),
                        JobSearch.minHourly(minHourly), JobSearch.salaryUnit(unit), JobSearch.anyShift(shifts), nearBox)
                .filter(Objects::nonNull)
                .reduce(Specification::and)
                .orElseThrow();
    }

    /** Mặc định: tin tuyển gấp, rồi tin nổi bật, rồi tin thường; cùng loại thì tin mới trước. */
    private static Sort order(String sort) {
        return "deadline".equals(sort)
                ? Sort.by("deadline").ascending()
                : Sort.by(Sort.Order.desc("tier"), Sort.Order.desc("createdAt"));
    }

    /** Ảnh đính kèm tin (thứ tự từ 0). Tin đang hiển thị thì ai cũng xem được, tin chưa duyệt thì chỉ chủ tin và quản trị viên. */
    @GetMapping("/jobs/{id}/images/{index}")
    public org.springframework.http.ResponseEntity<org.springframework.core.io.Resource> image(
            @PathVariable Long id, @PathVariable int index, @AuthenticationPrincipal Jwt jwt) {
        JobImageService.Image img = images.load(id, index,
                jwt == null ? null : Long.valueOf(jwt.getSubject()), jwt == null ? null : jwt.getClaimAsString(JwtConstants.ROLE));
        return org.springframework.http.ResponseEntity.ok()
                .contentType(img.type())
                .header(org.springframework.http.HttpHeaders.CACHE_CONTROL, "public, max-age=3600")
                .body(img.content());
    }

    /**
     * UC03: chi tiết tin. Tin chưa duyệt / bị từ chối không xem công khai được. Tin bị gỡ vì vi phạm chỉ còn
     * chủ tin và quản trị viên mở được, để người khác không đọc được nội dung qua đường dẫn cũ.
     */
    @GetMapping("/jobs/{id}")
    @Transactional
    public JobDetail detail(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt, HttpServletRequest request) {
        Job job = jobs.findById(id)
                .filter(j -> j.isPublicPage() || j.isRemovedForViolation() && ownerOrAdmin(j, jwt))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy tin tuyển dụng."));
        boolean filled = applications.countByJob_IdAndStatus(job.getId(), ApplicationStatus.accepted) >= job.getSlots();
        JobDetail detail = JobDetail.from(job, filled);
        countView(job, jwt, request);
        return detail;
    }

    private static boolean ownerOrAdmin(Job job, Jwt jwt) {
        return jwt != null && ("admin".equals(jwt.getClaimAsString(JwtConstants.ROLE))
                || jwt.getSubject().equals(String.valueOf(job.getCompany().getUserId())));
    }

    /**
     * Tính một lượt xem cho tin đang hiển thị. Không tính khi người xem là chủ tin hoặc quản trị viên
     * (họ mở tin để kiểm tra, không phải ứng viên).
     */
    private void countView(Job job, Jwt jwt, HttpServletRequest request) {
        if (job.getStatus() != JobStatus.approved) {
            return;
        }
        String viewer;
        if (jwt != null) {
            String role = jwt.getClaimAsString(JwtConstants.ROLE);
            if ("admin".equals(role) || jwt.getSubject().equals(String.valueOf(job.getCompany().getUserId()))) {
                return;
            }
            viewer = "u" + jwt.getSubject();
            // Sinh viên xem tin: ghi lại để gợi ý việc làm biết sinh viên quan tâm ngành nào
            if ("student".equals(role)) {
                interactions.recordView(Long.valueOf(jwt.getSubject()), job.getId());
            }
        } else {
            // Khách: phân biệt theo địa chỉ IP. Yêu cầu đi qua Gateway nên IP thật nằm trong X-Forwarded-For
            String forwarded = request.getHeader("X-Forwarded-For");
            viewer = "ip" + (forwarded == null || forwarded.isBlank() ? request.getRemoteAddr() : forwarded.split(",")[0].trim());
        }
        views.record(job.getId(), viewer);
    }

    /** UC04: thông tin nhà tuyển dụng và các tin đang tuyển. */
    @GetMapping("/companies/{id}")
    @Transactional(readOnly = true)
    public CompanyPage company(@PathVariable Long id) {
        var company = companies.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy nhà tuyển dụng."));
        // Chỉ tin đang tuyển (còn hạn, chưa nhận đủ người)
        List<JobSummary> open = jobs.findAll(JobSearch.open(LocalDate.now()).and(JobSearch.company(id)),
                        Sort.by(Sort.Order.desc("tier"), Sort.Order.desc("createdAt"))).stream()
                .map(JobSummary::from)
                .toList();
        return new CompanyPage(CompanyInfo.from(company), open);
    }
}
