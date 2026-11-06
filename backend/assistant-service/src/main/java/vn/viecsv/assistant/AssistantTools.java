package vn.viecsv.assistant;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import vn.viecsv.assistant.AiClient.Tool;

/**
 * Các công cụ trợ lý AI được dùng để tra dữ liệu thật của hệ thống, nhờ vậy nó không bịa ra việc làm.
 * Công cụ chỉ đọc dữ liệu (lấy từ recruitment-service qua REST nội bộ); chỉ trả về tin đang hiển thị công khai
 * và hồ sơ của chính người đang hỏi.
 */
@Component
public class AssistantTools {

    private static final int MAX_RESULTS = 6;

    private final RecruitmentClient recruitment;

    public AssistantTools(RecruitmentClient recruitment) {
        this.recruitment = recruitment;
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

    public Object run(Long userId, boolean student, String name, JsonNode args) {
        return switch (name) {
            case "search_jobs" -> searchJobs(args);
            case "get_job_detail" -> recruitment.jobDetail(args.path("job_id").asLong(0));
            case "get_my_profile" -> student ? recruitment.studentProfile(userId) : Map.of("error", "Chỉ sinh viên có hồ sơ cá nhân.");
            default -> Map.of("error", "Không có công cụ này.");
        };
    }

    /** Đổi tham số AI gửi sang tham số của API tìm tin; giá trị sai thì recruitment-service bỏ qua tiêu chí đó. */
    private Map<String, Object> searchJobs(JsonNode a) {
        Map<String, Object> q = new LinkedHashMap<>();
        q.put("keyword", text(a, "keyword"));
        q.put("city", text(a, "city"));
        q.put("category", text(a, "category"));
        q.put("employmentType", text(a, "employment_type"));
        q.put("minHourly", a.hasNonNull("min_hourly_salary") ? a.path("min_hourly_salary").asInt(0) : null);
        q.put("shift", text(a, "shift"));
        q.put("cvRequired", a.hasNonNull("cv_required") ? a.path("cv_required").asBoolean() : null);
        return recruitment.searchJobs(q);
    }

    private static String text(JsonNode a, String field) {
        String s = a.path(field).asString("");
        return s.isBlank() ? null : s.trim();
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
