package vn.viecsv.recruitment.review;

import java.util.Collection;
import java.util.HashMap;
import java.util.Map;
import org.springframework.stereotype.Component;

/**
 * Điểm đánh giá của sinh viên, để hiện cạnh tên trong danh sách ứng viên và ứng viên đã chốt.
 * Tách riêng khỏi ReviewService để các dịch vụ khác (EmployerService, PickService) dùng được mà không phụ thuộc vòng.
 */
@Component
public class ReviewStats {

    /**
     * @param average điểm trung bình, làm tròn một chữ số thập phân
     * @param count   số lượt đánh giá còn hiển thị
     */
    public record Stat(double average, long count) {
    }

    private final ReviewRepository reviews;

    public ReviewStats(ReviewRepository reviews) {
        this.reviews = reviews;
    }

    /** Sinh viên chưa có đánh giá nào thì không có trong kết quả. */
    public Map<Long, Stat> ofStudents(Collection<Long> studentIds) {
        Map<Long, Stat> result = new HashMap<>();
        if (studentIds.isEmpty()) {
            return result;
        }
        for (Object[] row : reviews.stats(Review.ReviewDirection.to_student, studentIds)) {
            result.put((Long) row[0], new Stat(round((Double) row[1]), (Long) row[2]));
        }
        return result;
    }

    static double round(double average) {
        return Math.round(average * 10) / 10.0;
    }
}
