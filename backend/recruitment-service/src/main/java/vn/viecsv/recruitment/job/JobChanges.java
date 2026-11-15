package vn.viecsv.recruitment.job;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import org.springframework.stereotype.Component;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

/**
 * Cho quản trị viên biết nhà tuyển dụng đã sửa những mục nào của một tin.
 *
 * Khi nhà tuyển dụng sửa một tin mà quản trị viên đã xem (đã duyệt hoặc từ chối), nội dung trước khi sửa được
 * chụp lại thành JSON và lưu trong cột jobs.previous_version. Lúc kiểm duyệt lại, bản chụp đó được so với nội dung
 * hiện tại để ra danh sách mục đã đổi. Quản trị viên duyệt hoặc từ chối xong thì bản chụp được xóa.
 * Sửa nhiều lần trước khi được duyệt lại thì vẫn so với bản quản trị viên đã xem, không phải bản sửa gần nhất.
 */
@Component
public class JobChanges {

    /** Một mục đã đổi. field: tên mục (title, salaryMin, shifts...); web đổi thành nhãn tiếng Việt. */
    public record Change(String field, String before, String after) {
    }

    private static final TypeReference<LinkedHashMap<String, String>> MAP = new TypeReference<>() {
    };

    private final JsonMapper json;

    public JobChanges(JsonMapper json) {
        this.json = json;
    }

    /** Chụp nội dung hiện tại của tin thành JSON. */
    public String snapshot(Job job) {
        return json.writeValueAsString(fields(job));
    }

    /** Các mục khác nhau giữa bản đã chụp và nội dung hiện tại; rỗng khi tin chưa từng được sửa sau khi xem. */
    public List<Change> since(Job job) {
        if (job.getPreviousVersion() == null) {
            return List.of();
        }
        Map<String, String> before = json.readValue(job.getPreviousVersion(), MAP);
        List<Change> changes = new ArrayList<>();
        fields(job).forEach((field, now) -> {
            // Bản chụp cũ chưa có mục mới thì coi như trống
            String old = before.getOrDefault(field, "");
            if (!Objects.equals(old, now)) {
                changes.add(new Change(field, old, now));
            }
        });
        return changes;
    }

    /** Mọi mục nhà tuyển dụng sửa được, theo thứ tự hiện trên form. Giá trị trống ghi là chuỗi rỗng. */
    private static Map<String, String> fields(Job j) {
        Map<String, String> m = new LinkedHashMap<>();
        m.put("title", j.getTitle());
        m.put("category", j.getCategory().getName());
        m.put("employmentType", j.getEmploymentType().name());
        m.put("cvRequired", String.valueOf(j.isCvRequired()));
        m.put("slots", String.valueOf(j.getSlots()));
        m.put("city", j.getCity());
        m.put("address", j.getAddress());
        m.put("location", j.getLatitude() == null ? "" : j.getLatitude() + ", " + j.getLongitude());
        m.put("salaryMin", String.valueOf(j.getSalaryMin()));
        m.put("salaryMax", String.valueOf(j.getSalaryMax()));
        m.put("salaryUnit", j.getSalaryUnit().name());
        m.put("shifts", String.join(",", j.getShifts().stream().sorted().map(Enum::name).toList()));
        m.put("deadline", j.getDeadline().toString());
        m.put("tier", j.getTier().name());
        m.put("description", j.getDescription());
        m.put("requirements", j.getRequirements() == null ? "" : j.getRequirements());
        m.put("benefits", j.getBenefits() == null ? "" : j.getBenefits());
        m.put("targetMajors", j.getTargetMajors() == null ? "" : j.getTargetMajors());
        m.put("hoursPerShift", j.getHoursPerShift() == null ? "" : String.valueOf(j.getHoursPerShift()));
        m.put("daysPerWeek", j.getDaysMin() == null ? "" : j.getDaysMin() + "-" + j.getDaysMax());
        return m;
    }
}
