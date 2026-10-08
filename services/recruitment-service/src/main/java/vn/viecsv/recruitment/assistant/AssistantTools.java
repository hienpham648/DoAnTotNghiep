package vn.viecsv.recruitment.assistant;

import java.text.NumberFormat;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.JsonNode;
import vn.viecsv.recruitment.assistant.AiClient.Tool;
import vn.viecsv.recruitment.job.Job;
import vn.viecsv.recruitment.job.JobEnums.EmploymentType;
import vn.viecsv.recruitment.job.JobEnums.JobShift;
import vn.viecsv.recruitment.job.JobEnums.JobStatus;
import vn.viecsv.recruitment.job.JobRepository;
import vn.viecsv.recruitment.job.JobSearch;
import vn.viecsv.recruitment.user.StudentProfile;
import vn.viecsv.recruitment.user.StudentProfileRepository;

/**
 * Các công cụ trợ lý AI được dùng để tra dữ liệu thật của hệ thống, nhờ vậy nó không bịa ra việc làm.
 * Công cụ chỉ đọc dữ liệu; chỉ trả về tin đang hiển thị công khai và hồ sơ của chính người đang hỏi.
 */
@Component
public class AssistantTools {

    private static final int MAX_RESULTS = 6;

    private final JobRepository jobs;
    private final StudentProfileRepository students;

    public AssistantTools(JobRepository jobs, StudentProfileRepository students) {
        this.jobs = jobs;
        this.students = students;
    }

    /** Danh sách công cụ theo vai trò: sinh viên có thêm công cụ xem hồ sơ của mình. */
    public List<Tool> forRole(boolean student) {
        List<Tool> tools = new ArrayList<>();
        tools.add(new Tool("search_jobs",
                "Tìm tin tuyển dụng đang tuyển trên ViệcSV. Mọi tham số đều không bắt buộc; bỏ trống thì lấy tin mới nhất. "
                        + "Trả về tối đa " + MAX_RESULTS + " tin kèm tổng số tin khớp.",
                schema(Map.of(
                        "keyword", prop("string", "Từ khóa trong tên công việc hoặc tên công ty, ví dụ \"phục vụ\""),
                        "city", prop("string", "Tên thành phố, đúng như trong danh sách địa điểm"),
                        "category", prop("string", "Tên ngành nghề, đúng như trong danh sách ngành nghề"),
                        "employment_type", enumProp("part_time: bán thời gian; seasonal: thời vụ", "part_time", "seasonal"),
                        "min_hourly_salary", prop("integer", "Lương theo giờ tối thiểu (đồng); chỉ so với tin trả lương theo giờ"),
                        "shift", enumProp("Ca làm: morning sáng, afternoon chiều, evening tối, night đêm",
                                "morning", "afternoon", "evening", "night"),
                        "cv_required", prop("boolean", "false: chỉ lấy tin không cần CV; true: chỉ lấy tin yêu cầu CV")))));
        tools.add(new Tool("get_job_detail",
                "Xem mô tả, yêu cầu, quyền lợi của một tin tuyển dụng đang tuyển, theo mã tin lấy từ search_jobs.",
                schema(Map.of("job_id", prop("integer", "Mã tin tuyển dụng")), "job_id")));
        if (student) {
            tools.add(new Tool("get_my_profile",
                    "Xem hồ sơ của sinh viên đang trò chuyện: trường, ngành học, năm học, thành phố, kỹ năng, đã có CV chưa, "
                            + "còn thiếu thông tin nào để ứng tuyển. Dùng khi cần gợi ý việc phù hợp hoặc góp ý hồ sơ.",
                    schema(Map.of())));
        }
        return tools;
    }

    @Transactional(readOnly = true)
    public Object run(Long userId, boolean student, String name, JsonNode args) {
        return switch (name) {
            case "search_jobs" -> searchJobs(args);
            case "get_job_detail" -> jobDetail(args.path("job_id").asLong(0));
            case "get_my_profile" -> student ? myProfile(userId) : Map.of("error", "Chỉ sinh viên có hồ sơ cá nhân.");
            default -> Map.of("error", "Không có công cụ này.");
        };
    }

    private Map<String, Object> searchJobs(JsonNode a) {
        Specification<Job> spec = JobSearch.open(LocalDate.now());
        spec = and(spec, JobSearch.keyword(text(a, "keyword")));
        spec = and(spec, JobSearch.city(text(a, "city")));
        spec = and(spec, JobSearch.category(text(a, "category")));
        spec = and(spec, JobSearch.employmentType(parse(EmploymentType.class, text(a, "employment_type"))));
        spec = and(spec, JobSearch.minHourly(a.hasNonNull("min_hourly_salary") ? a.path("min_hourly_salary").asInt(0) : null));
        JobShift shift = parse(JobShift.class, text(a, "shift"));
        spec = and(spec, shift == null ? null : JobSearch.anyShift(List.of(shift)));
        spec = and(spec, JobSearch.cvRequired(a.hasNonNull("cv_required") ? a.path("cv_required").asBoolean() : null));

        // Cùng thứ tự với trang tìm việc: tuyển gấp, nổi bật, rồi tin thường; tin mới trước
        var page = jobs.findAll(spec, PageRequest.of(0, MAX_RESULTS,
                Sort.by(Sort.Order.desc("tier"), Sort.Order.desc("createdAt"))));
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("total", page.getTotalElements());
        out.put("jobs", page.getContent().stream().map(AssistantTools::brief).toList());
        return out;
    }

    private Map<String, Object> jobDetail(long id) {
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

    private Map<String, Object> myProfile(Long userId) {
        StudentProfile p = students.findById(userId).orElse(null);
        if (p == null) {
            return Map.of("error", "Chưa có hồ sơ.");
        }
        // Không đưa số điện thoại, email, ngày sinh cho AI: không cần cho việc tư vấn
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
        out.put("employment_type", j.getEmploymentType() == EmploymentType.seasonal ? "thời vụ" : "bán thời gian");
        out.put("shifts", j.getShifts().stream().sorted().map(AssistantTools::shiftName).toList());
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

    private static String text(JsonNode a, String field) {
        String s = a.path(field).asString("");
        return s.isBlank() ? null : s.trim();
    }

    /** AI gửi giá trị ngoài danh sách thì coi như không lọc theo tiêu chí đó. */
    private static <E extends Enum<E>> E parse(Class<E> type, String value) {
        if (value == null) {
            return null;
        }
        try {
            return Enum.valueOf(type, value);
        } catch (IllegalArgumentException e) {
            return null;
        }
    }

    private static Map<String, Object> schema(Map<String, Object> properties, String... required) {
        Map<String, Object> s = new LinkedHashMap<>();
        s.put("type", "object");
        s.put("properties", properties);
        if (required.length > 0) {
            s.put("required", List.of(required));
        }
        return s;
    }

    private static Map<String, Object> prop(String type, String description) {
        return Map.of("type", type, "description", description);
    }

    private static Map<String, Object> enumProp(String description, String... values) {
        return Map.of("type", "string", "description", description, "enum", List.of(values));
    }
}
