package vn.viecsv.review.internal;

import java.util.List;
import java.util.Map;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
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

    public InternalController(ReviewStats stats) {
        this.stats = stats;
    }

    /** Sinh viên chưa có đánh giá nào thì không có trong kết quả. */
    @GetMapping("/student-stats")
    @Transactional(readOnly = true)
    public Map<Long, ReviewStats.Stat> studentStats(@RequestParam List<Long> ids) {
        return stats.ofStudents(ids);
    }
}
