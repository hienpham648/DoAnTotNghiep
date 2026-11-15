package vn.viecsv.recruitment.internal;

import java.text.NumberFormat;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vn.viecsv.recruitment.job.CategoryRepository;
import vn.viecsv.recruitment.job.CityRepository;
import vn.viecsv.recruitment.job.Job;
import vn.viecsv.recruitment.job.JobEnums.EmploymentType;
import vn.viecsv.recruitment.job.JobEnums.JobShift;
import vn.viecsv.recruitment.job.JobEnums.JobStatus;
import vn.viecsv.recruitment.job.JobEnums.JobTier;
import vn.viecsv.recruitment.job.JobRepository;
import vn.viecsv.recruitment.job.JobSearch;
import vn.viecsv.recruitment.user.StudentProfile;
import vn.viecsv.recruitment.user.StudentProfileRepository;

/**
 * API nội bộ cho assistant-service (trợ lý AI) tra dữ liệu thật: danh mục, tin đang tuyển, hồ sơ sinh viên.
 * Chỉ trả về tin đang hiển thị công khai; hồ sơ sinh viên không kèm số điện thoại, email, ngày sinh
 * (không cần cho việc tư vấn nên không đưa cho AI).
 */
@RestController
@RequestMapping("/internal/assistant")
public class AssistantDataController {

    private static final int MAX_RESULTS = 6;

    private final JobRepository jobs;
    private final StudentProfileRepository students;
    private final CategoryRepository categories;
    private final CityRepository cities;

    public AssistantDataController(JobRepository jobs, StudentProfileRepository students,
                                   CategoryRepository categories, CityRepository cities) {
        this.jobs = jobs;
        this.students = students;
        this.categories = categories;
        this.cities = cities;
    }

    /** Danh mục ngành nghề, địa điểm và phí đăng tin, để trợ lý dùng đúng tên khi tìm. */
    public record Catalog(List<String> categories, List<String> cities, Map<String, Integer> prices) {
    }

    @GetMapping("/catalog")
    @Transactional(readOnly = true)
    public Catalog catalog() {
        Map<String, Integer> prices = new LinkedHashMap<>();
        for (JobTier t : JobTier.values()) {
            prices.put(t.name(), t.perDay());
        }
        return new Catalog(categories.findAllByOrderByNameAsc().stream().map(c -> c.getName()).toList(),
                cities.findAllByOrderBySortOrderAscNameAsc().stream().map(c -> c.getName()).toList(), prices);
    }

    /** Tìm tin đang tuyển; mọi tham số đều không bắt buộc. Giá trị không hợp lệ thì bỏ qua tiêu chí đó. */
    @GetMapping("/jobs")
    @Transactional(readOnly = true)
    public Map<String, Object> searchJobs(@RequestParam(required = false) String keyword,
                                          @RequestParam(required = false) String city,
                                          @RequestParam(required = false) String category,
                                          @RequestParam(required = false) String employmentType,
                                          @RequestParam(required = false) Integer minHourly,
                                          @RequestParam(required = false) String shift,
                                          @RequestParam(required = false) Boolean cvRequired) {
        Specification<Job> spec = JobSearch.open(LocalDate.now());
        spec = and(spec, JobSearch.keyword(blankToNull(keyword)));
        spec = and(spec, JobSearch.city(blankToNull(city)));
        spec = and(spec, JobSearch.category(blankToNull(category)));
        spec = and(spec, JobSearch.employmentType(parse(EmploymentType.class, employmentType)));
        spec = and(spec, JobSearch.minHourly(minHourly));
        JobShift s = parse(JobShift.class, shift);
        spec = and(spec, s == null ? null : JobSearch.anyShift(List.of(s)));
        spec = and(spec, JobSearch.cvRequired(cvRequired));

        // Cùng thứ tự với trang tìm việc: tuyển gấp, nổi bật, rồi tin thường; tin mới trước
        var page = jobs.findAll(spec, PageRequest.of(0, MAX_RESULTS,
                Sort.by(Sort.Order.desc("tier"), Sort.Order.desc("createdAt"))));
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("total", page.getTotalElements());
        out.put("jobs", page.getContent().stream().map(AssistantDataController::brief).toList());
        return out;
    }

    @GetMapping("/jobs/{id}")
    @Transactional(readOnly = true)
    public Map<String, Object> jobDetail(@PathVariable long id) {
        Job j = jobs.findById(id).filter(x -> x.getStatus() == JobStatus.approved).orElse(null);
        if (j == null) {
            return Map.of("error", "Không có tin đang tuyển nào mang mã này.");
        }
        Map<String, Object> out = brief(j);
        out.put("description", j.getDescription());
        out.put("requirements", j.getRequirements());
        out.put("benefits", j.getBenefits());
        out.put("slots", j.getSlots());
        return out;
    }

    @GetMapping("/students/{id}")
    @Transactional(readOnly = true)
    public Map<String, Object> studentProfile(@PathVariable Long id) {
        StudentProfile p = students.findById(id).orElse(null);
        if (p == null) {
            return Map.of("error", "Chưa có hồ sơ.");
        }
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("school", p.getSchool());
        out.put("major", p.getMajor());
        out.put("study_year", p.getStudyYear());
        out.put("city", p.getCity());
        out.put("bio", p.getBio());
        out.put("skills", p.getSkills().stream().map(s -> s.getName()).sorted().toList());
        out.put("has_cv", p.getCvKey() != null);
        out.put("missing_for_applying", p.missingForApplying());
        return out;
    }

    private static Map<String, Object> brief(Job j) {
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("id", j.getId());
        out.put("link", "/jobs/" + j.getId());
        out.put("title", j.getTitle());
        out.put("company", j.getCompany().getCompanyName());
        out.put("category", j.getCategory().getName());
        out.put("city", j.getCity());
        out.put("address", j.getAddress());
        out.put("salary", salary(j));
        if (j.getDaysMin() != null) {
            out.put("days_per_week", j.getDaysMin().equals(j.getDaysMax()) ? j.getDaysMin() + " buổi"
                    : j.getDaysMin() + " đến " + j.getDaysMax() + " buổi");
        }
        if (j.getHoursPerShift() != null) {
            out.put("hours_per_shift", j.getHoursPerShift());
        }
        int[] week = j.weeklyIncome();
        if (week != null) {
            out.put("weekly_income_estimate_vnd", week[0] + " - " + week[1]);
        }
        out.put("employment_type", j.getEmploymentType() == EmploymentType.seasonal ? "thời vụ" : "bán thời gian");
        out.put("shifts", j.getShifts().stream().sorted().map(AssistantDataController::shiftName).toList());
        out.put("cv_required", j.isCvRequired());
        out.put("deadline", j.getDeadline().toString());
        return out;
    }

    private static String salary(Job j) {
        NumberFormat f = NumberFormat.getIntegerInstance(Locale.of("vi", "VN"));
        String unit = switch (j.getSalaryUnit()) {
            case hour -> "giờ";
            case shift -> "ca";
            case month -> "tháng";
        };
        String range = j.getSalaryMin() == j.getSalaryMax()
                ? f.format(j.getSalaryMin()) : f.format(j.getSalaryMin()) + " - " + f.format(j.getSalaryMax());
        return range + " đ/" + unit;
    }

    private static String shiftName(JobShift s) {
        return switch (s) {
            case morning -> "sáng";
            case afternoon -> "chiều";
            case evening -> "tối";
            case night -> "đêm";
        };
    }

    private static Specification<Job> and(Specification<Job> spec, Specification<Job> more) {
        return more == null ? spec : spec.and(more);
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }

    private static <E extends Enum<E>> E parse(Class<E> type, String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        try {
            return Enum.valueOf(type, value.trim());
        } catch (IllegalArgumentException e) {
            return null;
        }
    }
}
