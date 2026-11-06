package vn.viecsv.recruitment.admin;

import java.time.LocalDate;
import java.time.ZoneId;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vn.viecsv.recruitment.admin.StatsService.Stats;
import vn.viecsv.recruitment.student.JobInteractions;
import org.springframework.transaction.annotation.Transactional;

/**
 * Thống kê, báo cáo hoạt động theo khoảng ngày (chỉ quản trị viên gọi được, xem SecurityConfig).
 */
@RestController
@RequestMapping("/api/admin/stats")
public class StatsController {

    private final StatsService service;
    private final JobInteractions interactions;

    public StatsController(StatsService service, JobInteractions interactions) {
        this.service = service;
        this.interactions = interactions;
    }

    /** Chất lượng gợi ý việc làm: số tin đã gợi ý, số lần sinh viên bấm vào, số lần ứng tuyển sau khi bấm. */
    @GetMapping("/recommendations")
    @Transactional(readOnly = true)
    public JobInteractions.Metrics recommendations() {
        return interactions.metrics();
    }

    /** from, to dạng yyyy-MM-dd, tính cả hai đầu. Bỏ trống thì lấy 30 ngày gần nhất. */
    @GetMapping
    public Stats stats(@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                       @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        LocalDate end = to != null ? to : LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh"));
        LocalDate start = from != null ? from : end.minusDays(29);
        return service.stats(start, end);
    }
}
