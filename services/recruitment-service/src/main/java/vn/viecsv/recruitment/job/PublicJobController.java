package vn.viecsv.recruitment.job;

import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;
import java.util.stream.Stream;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vn.viecsv.common.ApiException;
import vn.viecsv.recruitment.job.JobDtos.CategoryInfo;
import vn.viecsv.recruitment.job.JobDtos.CompanyInfo;
import vn.viecsv.recruitment.job.JobDtos.CompanyPage;
import vn.viecsv.recruitment.job.JobDtos.JobDetail;
import vn.viecsv.recruitment.job.JobDtos.JobSummary;
import vn.viecsv.recruitment.job.JobEnums.ApplicationStatus;
import vn.viecsv.recruitment.job.JobEnums.EmploymentType;
import vn.viecsv.recruitment.job.JobEnums.JobShift;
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

    public PublicJobController(JobRepository jobs, CategoryRepository categories, CompanyRepository companies,
                               ApplicationRepository applications, CityRepository cities) {
        this.applications = applications;
        this.cities = cities;
        this.jobs = jobs;
        this.categories = categories;
        this.companies = companies;
    }

    @GetMapping("/categories")
    @Transactional(readOnly = true)
    public List<CategoryInfo> categories() {
        return categories.findAllByOrderByNameAsc().stream().map(CategoryInfo::from).toList();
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
                                   @RequestParam(required = false) Integer minHourly,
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

        // Ghép các điều kiện có giá trị; điều kiện nào trống (null) thì bỏ qua
        Specification<Job> spec = Stream.of(
                        JobSearch.open(LocalDate.now()), JobSearch.keyword(q), JobSearch.city(city),
                        JobSearch.category(category), JobSearch.employmentType(employmentType), JobSearch.tier(tier),
                        JobSearch.minHourly(minHourly), JobSearch.anyShift(shifts),
                        near ? JobSearch.nearBox(lat, lng, radius) : null)
                .filter(Objects::nonNull)
                .reduce(Specification::and)
                .orElseThrow();
        // Mặc định: tin tuyển gấp, rồi tin nổi bật, rồi tin thường; cùng loại thì tin mới trước
        Sort order = "deadline".equals(sort)
                ? Sort.by("deadline").ascending()
                : Sort.by(Sort.Order.desc("tier"), Sort.Order.desc("createdAt"));
        List<Job> found = jobs.findAll(spec, order);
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

    /** UC03: chi tiết tin. Tin chưa duyệt / bị từ chối không xem công khai được. */
    @GetMapping("/jobs/{id}")
    @Transactional(readOnly = true)
    public JobDetail detail(@PathVariable Long id) {
        Job job = jobs.findById(id)
                .filter(j -> j.getStatus() == JobStatus.approved || j.getStatus() == JobStatus.closed)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy tin tuyển dụng."));
        boolean filled = applications.countByJob_IdAndStatus(job.getId(), ApplicationStatus.accepted) >= job.getSlots();
        return JobDetail.from(job, filled);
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
