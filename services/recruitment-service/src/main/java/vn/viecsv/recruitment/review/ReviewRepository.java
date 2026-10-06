package vn.viecsv.recruitment.review;

import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import vn.viecsv.recruitment.review.Review.ReviewDirection;

public interface ReviewRepository extends JpaRepository<Review, Long> {

    /** Đánh giá liên quan tới một sinh viên theo một chiều: sinh viên nhận (to_student) hoặc sinh viên viết (to_employer). */
    List<Review> findByStudent_UserIdAndDirectionOrderByCreatedAtDesc(Long studentId, ReviewDirection direction);

    /** Đánh giá liên quan tới một doanh nghiệp theo một chiều: doanh nghiệp viết (to_student) hoặc nhận (to_employer). */
    List<Review> findByCompany_UserIdAndDirectionOrderByCreatedAtDesc(Long companyId, ReviewDirection direction);

    boolean existsByDirectionAndApplication_Id(ReviewDirection direction, Long applicationId);

    boolean existsByDirectionAndPick_Id(ReviewDirection direction, Long pickId);

    /** Đánh giá bị báo cáo, quản trị viên chưa xử lý. */
    List<Review> findByReportedAtIsNotNullAndHiddenFalseAndReportKeptAtIsNullOrderByReportedAtDesc();

    /** Đánh giá bị báo cáo và đã bị gỡ. */
    List<Review> findByReportedAtIsNotNullAndHiddenTrueOrderByReportedAtDesc();

    /** Đánh giá bị báo cáo nhưng quản trị viên giữ lại. */
    List<Review> findByReportedAtIsNotNullAndHiddenFalseAndReportKeptAtIsNotNullOrderByReportedAtDesc();

    /**
     * Điểm trung bình và số lượt đánh giá (còn hiển thị) của nhiều sinh viên, lấy bằng một câu truy vấn.
     * Chiều đánh giá truyền bằng tham số: viết thẳng hằng enum trong câu JPQL thì Hibernate ép sai tên kiểu ENUM.
     */
    @Query("""
            select r.student.userId, avg(r.rating), count(r) from Review r
            where r.direction = :direction and r.hidden = false
              and r.student.userId in :studentIds
            group by r.student.userId""")
    List<Object[]> stats(@Param("direction") ReviewDirection direction, @Param("studentIds") Collection<Long> studentIds);
}
