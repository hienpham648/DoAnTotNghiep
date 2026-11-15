package vn.viecsv.review.review;

import java.time.Instant;
import java.util.Collection;
import java.util.EnumSet;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;
import vn.viecsv.review.review.Review.ReviewDirection;
import vn.viecsv.review.work.Work;

/**
 * Đánh giá hai chiều: nhà tuyển dụng đánh giá sinh viên (to_student) và sinh viên đánh giá nhà tuyển dụng (to_employer).
 * Đánh giá ẩn tới khi cả hai bên cùng đánh giá, hoặc hết hạn đánh giá (khi đó hiện của bên đã viết), để không ai
 * đọc đánh giá của bên kia rồi mới viết.
 *
 * Đánh giá bị quản trị viên gỡ thì không hiển thị (xét riêng ở visible()).
 */
@Component
public class ReviewVisibility {

    private final ReviewRepository reviews;

    public ReviewVisibility(ReviewRepository reviews) {
        this.reviews = reviews;
    }

    /** Mã các lần làm việc (trong số các đánh giá đưa vào) mà cả hai bên đều đã đánh giá. */
    public Set<Long> bothSides(Collection<Review> list) {
        Set<Long> workIds = list.stream().map(r -> r.getWork().getId()).collect(Collectors.toSet());
        if (workIds.isEmpty()) {
            return Set.of();
        }
        Map<Long, Set<ReviewDirection>> sides = new HashMap<>();
        for (Review r : reviews.findByWork_IdIn(workIds)) {
            sides.computeIfAbsent(r.getWork().getId(), k -> EnumSet.noneOf(ReviewDirection.class)).add(r.getDirection());
        }
        return sides.entrySet().stream().filter(e -> e.getValue().size() == 2).map(Map.Entry::getKey)
                .collect(Collectors.toSet());
    }

    /** Đánh giá đã được công bố (người bị đánh giá và người khác xem được). Không xét việc bị gỡ. */
    public static boolean published(Review r, Set<Long> bothSides, Instant now) {
        Work w = r.getWork();
        if (w.isNotWorked()) {
            return false;
        }
        Instant deadline = w.reviewDeadline();
        return bothSides.contains(w.getId()) || (deadline != null && !now.isBefore(deadline));
    }

    /** Các đánh giá đang hiển thị: đã công bố và chưa bị gỡ. */
    public List<Review> visible(List<Review> list, Instant now) {
        Set<Long> both = bothSides(list);
        return list.stream().filter(r -> !r.isHidden() && published(r, both, now)).toList();
    }

    /** Điểm trung bình, làm tròn một chữ số thập phân; null khi chưa có điểm nào. */
    public static Double average(List<Integer> values) {
        List<Integer> present = values.stream().filter(v -> v != null).toList();
        if (present.isEmpty()) {
            return null;
        }
        return Math.round(present.stream().mapToInt(Integer::intValue).average().orElse(0) * 10) / 10.0;
    }
}
