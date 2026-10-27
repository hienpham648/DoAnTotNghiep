package vn.viecsv.review.review;

import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import vn.viecsv.review.review.Review.ReviewDirection;

public interface ReviewRepository extends JpaRepository<Review, Long> {

    /** Đánh giá liên quan tới một sinh viên theo một chiều: sinh viên nhận (to_student) hoặc sinh viên viết (to_employer). */
    List<Review> findByStudent_UserIdAndDirectionOrderByCreatedAtDesc(Long studentId, ReviewDirection direction);

    /** Đánh giá liên quan tới một doanh nghiệp theo một chiều: doanh nghiệp viết (to_student) hoặc nhận (to_employer). */
    List<Review> findByCompany_UserIdAndDirectionOrderByCreatedAtDesc(Long companyId, ReviewDirection direction);

    /** Đánh giá về nhiều sinh viên cùng lúc, để tính điểm hiện trong danh sách ứng viên. */
    List<Review> findByDirectionAndStudent_UserIdIn(ReviewDirection direction, Collection<Long> studentIds);

    /** Mọi đánh giá của các lần làm việc này, để biết lần nào cả hai bên đã đánh giá. */
    List<Review> findByWork_IdIn(Collection<Long> workIds);

    List<Review> findByWork_Id(Long workId);

    boolean existsByDirectionAndWork_Id(ReviewDirection direction, Long workId);

    /** Đánh giá bị báo cáo, quản trị viên chưa xử lý. */
    List<Review> findByReportedAtIsNotNullAndHiddenFalseAndReportKeptAtIsNullOrderByReportedAtDesc();

    /** Đánh giá bị báo cáo và đã bị gỡ. */
    List<Review> findByReportedAtIsNotNullAndHiddenTrueOrderByReportedAtDesc();

    /** Đánh giá bị báo cáo nhưng quản trị viên giữ lại. */
    List<Review> findByReportedAtIsNotNullAndHiddenFalseAndReportKeptAtIsNotNullOrderByReportedAtDesc();
}
