package vn.viecsv.review.review;

import java.time.Instant;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;

/**
 * Điểm đánh giá của sinh viên, để recruitment-service hiện cạnh tên trong danh sách ứng viên
 * (hỏi qua REST nội bộ, xem InternalController). Chỉ tính các đánh giá đang hiển thị (xem ReviewVisibility).
 */
@Component
public class ReviewStats {

    /**
     * @param average điểm trung bình, làm tròn một chữ số thập phân; null khi chưa đủ 3 đánh giá
     * @param count   số lượt đánh giá đang hiển thị
     */
    public record Stat(Double average, long count) {
    }

    private final ReviewRepository reviews;
    private final ReviewVisibility visibility;

    public ReviewStats(ReviewRepository reviews, ReviewVisibility visibility) {
        this.reviews = reviews;
        this.visibility = visibility;
    }

    /** Sinh viên chưa có đánh giá nào đang hiển thị thì không có trong kết quả. */
    public Map<Long, Stat> ofStudents(Collection<Long> studentIds) {
        Map<Long, Stat> result = new HashMap<>();
        if (studentIds.isEmpty()) {
            return result;
        }
        List<Review> shown = visibility.visible(
                reviews.findByDirectionAndStudent_UserIdIn(Review.ReviewDirection.to_student, studentIds), Instant.now());
        shown.stream().collect(Collectors.groupingBy(r -> r.getStudent().getUserId())).forEach((id, list) ->
                result.put(id, new Stat(ReviewVisibility.average(list.stream().map(Review::getRating).toList()), list.size())));
        return result;
    }
}
