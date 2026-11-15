package vn.viecsv.review.internal;

import java.util.List;
import java.util.Map;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vn.viecsv.review.review.ReviewStats;

/**
 * API nội bộ cho recruitment-service gọi trực tiếp (không đi qua API Gateway):
 * điểm đánh giá của nhiều sinh viên, để hiện cạnh tên trong danh sách ứng viên.
 */
@RestController
@RequestMapping("/internal/reviews")
public class InternalController {

    private final ReviewStats stats;
    private final vn.viecsv.review.work.WorkRepository works;

    public InternalController(ReviewStats stats, vn.viecsv.review.work.WorkRepository works) {
        this.stats = stats;
        this.works = works;
    }

    /** Số lần làm việc chưa xong (hai bên chưa cùng xác nhận) của một người: chặn việc xóa tài khoản. */
    @GetMapping("/open-works/{userId}")
    @Transactional(readOnly = true)
    public int openWorks(@PathVariable Long userId, @RequestParam String role) {
        java.time.Instant now = java.time.Instant.now();
        var list = "employer".equals(role) ? works.findByCompany_UserIdOrderBySinceDesc(userId)
                : works.findByStudent_UserIdOrderBySinceDesc(userId);
        return (int) list.stream().filter(w -> !w.isNotWorked() && !w.isDone(now)).count();
    }

    /** Sinh viên chưa có đánh giá nào thì không có trong kết quả. */
    @GetMapping("/student-stats")
    @Transactional(readOnly = true)
    public Map<Long, ReviewStats.Stat> studentStats(@RequestParam List<Long> ids) {
        return stats.ofStudents(ids);
    }
}
