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
 * Đánh giá mù hai chiều (giống Upwork, Airbnb): một đánh giá chỉ được công bố khi cả hai bên đã đánh giá nhau,
 * hoặc khi đã hết hạn đánh giá (14 ngày sau khi làm xong). Nhờ vậy không bên nào đọc đánh giá của bên kia rồi mới
 * viết để trả đũa.
 *
 * Ngoài ra đánh giá không được công bố khi: quản trị viên đã gỡ; sinh viên đang phản đối "đã làm xong" (đánh giá
 * của nhà tuyển dụng tạm giữ); quản trị viên xác định sinh viên chưa đi làm.
 */
@Component
public class ReviewVisibility {

    /** Đủ chừng này đánh giá mới tính điểm trung bình, để một đánh giá xấu không làm hỏng ngay hồ sơ người mới. */
    public static final int MIN_FOR_AVERAGE = 3;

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

    /** Đánh giá nhà tuyển dụng viết đang bị tạm giữ vì sinh viên cho biết chưa đi làm. */
    public static boolean held(Review r) {
        Work w = r.getWork();
        return r.getDirection() == ReviewDirection.to_student && w.isDisputePending();
    }

    /** Đánh giá đã được công bố (người bị đánh giá và người khác xem được). Không xét việc bị gỡ. */
    public static boolean published(Review r, Set<Long> bothSides, Instant now) {
        Work w = r.getWork();
        if (w.isNotWorked() || held(r)) {
            return false;
        }
        if (bothSides.contains(w.getId())) {
            return true;
        }
        Instant deadline = w.reviewDeadline();
        return deadline == null || !now.isBefore(deadline);
    }

    /** Các đánh giá đang hiển thị: đã công bố và chưa bị gỡ. */
    public List<Review> visible(List<Review> list, Instant now) {
        Set<Long> both = bothSides(list);
        return list.stream().filter(r -> !r.isHidden() && published(r, both, now)).toList();
    }

    /** Điểm trung bình, làm tròn một chữ số thập phân; null khi chưa đủ {@link #MIN_FOR_AVERAGE} đánh giá. */
    public static Double average(List<Integer> values) {
        List<Integer> present = values.stream().filter(v -> v != null).toList();
        if (present.size() < MIN_FOR_AVERAGE) {
            return null;
        }
        return Math.round(present.stream().mapToInt(Integer::intValue).average().orElse(0) * 10) / 10.0;
    }
}
