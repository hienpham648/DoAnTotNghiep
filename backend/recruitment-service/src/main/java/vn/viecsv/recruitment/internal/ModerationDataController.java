package vn.viecsv.recruitment.internal;

import java.time.Instant;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vn.viecsv.common.ApiException;
import vn.viecsv.recruitment.category.CategoryService;
import vn.viecsv.recruitment.category.CityService;
import vn.viecsv.recruitment.job.Job;
import vn.viecsv.recruitment.job.JobEnums.JobStatus;
import vn.viecsv.recruitment.job.JobRepository;
import vn.viecsv.recruitment.notification.NotificationService;

/**
 * API nội bộ cho moderation-service (không đi qua API Gateway):
 * - tra thông tin tin tuyển dụng bị báo xấu, gỡ tin khi quản trị viên xác nhận vi phạm;
 * - kiểm tra / thêm ngành nghề, địa điểm khi quản trị viên tiếp nhận góp ý của nhà tuyển dụng.
 * Tin tuyển dụng và danh mục thuộc recruitment-service nên mọi thay đổi trên chúng đều làm ở đây.
 */
@RestController
@RequestMapping("/internal/moderation")
public class ModerationDataController {

    /** Thông tin tin tuyển dụng mà trang Báo xấu cần. status: pending, approved, rejected...; rejectReason: lý do gỡ / từ chối. */
    public record JobRef(Long id, String title, Long companyId, String companyName, String status, String rejectReason) {
        static JobRef from(Job j) {
            return new JobRef(j.getId(), j.getTitle(), j.getCompany().getUserId(), j.getCompany().getCompanyName(),
                    j.getStatus().name(), j.getRejectReason());
        }
    }

    /**
     * @param direct true: quản trị viên tự gỡ một tin đang hiển thị (tin phải đang hiển thị);
     *               false: gỡ vì báo xấu (tin đang hiển thị hoặc đang chờ duyệt thì gỡ, tin khác giữ nguyên)
     */
    public record RemoveRequest(Long adminId, String reason, boolean direct) {
    }

    public record CatalogRequest(String kind, String name) {
    }

    public record CatalogName(String name) {
    }

    private final JobRepository jobs;
    private final NotificationService notifications;
    private final CategoryService categories;
    private final CityService cities;

    public ModerationDataController(JobRepository jobs, NotificationService notifications,
                                    CategoryService categories, CityService cities) {
        this.jobs = jobs;
        this.notifications = notifications;
        this.categories = categories;
        this.cities = cities;
    }

    @GetMapping("/jobs/{id}")
    @Transactional(readOnly = true)
    public JobRef job(@PathVariable Long id) {
        return jobs.findById(id).map(JobRef::from)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy tin tuyển dụng."));
    }

    /** Nhiều tin một lần (trang Báo xấu của quản trị viên). Tin không còn thì không có trong kết quả. */
    @GetMapping("/jobs")
    @Transactional(readOnly = true)
    public List<JobRef> jobs(@RequestParam List<Long> ids) {
        return jobs.findAllById(ids).stream().map(JobRef::from).toList();
    }

    /**
     * Gỡ tin vi phạm: tin bị đóng hẳn (không sửa, không gửi duyệt lại), phí đã thanh toán không hoàn lại;
     * nhà tuyển dụng được báo lý do.
     * Trả về tin sau khi gỡ (hoặc giữ nguyên nếu không gỡ).
     */
    @PostMapping("/jobs/{id}/remove")
    @Transactional
    public JobRef remove(@PathVariable Long id, @RequestBody RemoveRequest req) {
        Job job = jobs.findByIdForUpdate(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy tin tuyển dụng."));
        Instant now = Instant.now();
        if (req.direct()) {
            if (job.getStatus() != JobStatus.approved) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Chỉ gỡ được tin đang hiển thị.");
            }
            removeForViolation(job, req, now);
        } else if (job.getStatus() == JobStatus.approved || job.getStatus() == JobStatus.pending) {
            removeForViolation(job, req, now);
        }
        return JobRef.from(job);
    }

    private void removeForViolation(Job job, RemoveRequest req, Instant now) {
        boolean paid = job.isPaidFor();
        job.removeForViolation(req.adminId(), req.reason(), now);
        notifications.notify(job.getCompany().getUserId(), "job_removed", "Tin tuyển dụng đã bị gỡ do vi phạm",
                "\"" + job.getTitle() + "\" đã bị đóng do vi phạm điều khoản." + (req.reason() == null ? "" : " Lý do: " + req.reason())
                        + (paid ? " Phí đăng tin đã thanh toán không được hoàn lại." : ""), "/employer/jobs");
    }

    /** kind: category (ngành nghề) hoặc city (địa điểm). So tên không phân biệt hoa thường. */
    @GetMapping("/catalog/exists")
    @Transactional(readOnly = true)
    public boolean exists(@RequestParam String kind, @RequestParam String name) {
        return "category".equals(kind) ? categories.exists(name) : cities.exists(name);
    }

    /** Thêm ngành nghề / địa điểm vào danh mục; đã có thì báo lỗi 409. */
    @PostMapping("/catalog")
    public CatalogName add(@RequestBody CatalogRequest req) {
        return new CatalogName("category".equals(req.kind()) ? categories.create(req.name()).name()
                : cities.create(req.name()).name());
    }
}
