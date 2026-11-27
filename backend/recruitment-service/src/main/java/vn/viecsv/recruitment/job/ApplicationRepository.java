package vn.viecsv.recruitment.job;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import vn.viecsv.recruitment.job.JobEnums.ApplicationStatus;

public interface ApplicationRepository extends JpaRepository<Application, Long> {

    /** Đơn theo trạng thái của một nhà tuyển dụng / một sinh viên, cho trang Đánh giá (đơn đã được nhận). */
    List<Application> findByJob_Company_UserIdAndStatusOrderByReviewedAtDesc(Long companyId, ApplicationStatus status);

    List<Application> findByStudent_UserIdAndStatusOrderByReviewedAtDesc(Long studentId, ApplicationStatus status);

    List<Application> findByStudent_UserIdOrderByCreatedAtDesc(Long studentId);

    boolean existsByJob_IdAndStudent_UserIdAndStatus(Long jobId, Long studentId, ApplicationStatus status);

    /** Nhà tuyển dụng đang nhận sinh viên này: có đơn ở trạng thái đó và công việc chưa hoàn thành. */
    boolean existsByJob_Company_UserIdAndStudent_UserIdAndStatusAndCompletedAtIsNull(Long companyId, Long studentId,
                                                                                   ApplicationStatus status);

    List<Application> findByJob_IdAndStatusNotOrderByCreatedAtAsc(Long jobId, ApplicationStatus excluded);

    boolean existsByJob_IdAndStudent_UserIdAndStatusNot(Long jobId, Long studentId, ApplicationStatus excluded);

    long countByJob_IdAndStatus(Long jobId, ApplicationStatus status);

    long countByStatusNot(ApplicationStatus excluded);


    long countByJob_Company_UserIdAndStatus(Long companyId, ApplicationStatus status);

    List<Application> findTop5ByJob_Company_UserIdAndStatusNotOrderByCreatedAtDesc(Long companyId,
                                                                                   ApplicationStatus excluded);

    /** Số đơn theo từng tin và trạng thái, cho danh sách tin của nhà tuyển dụng. */
    @Query("""
            select a.job.id, a.status, count(a) from Application a
            where a.job.company.userId = :companyId group by a.job.id, a.status""")
    List<Object[]> countByJobAndStatus(@Param("companyId") Long companyId);

    /** Các đơn của một sinh viên đã được nhà tuyển dụng xem, mới xem trước (trang "Nhà tuyển dụng xem hồ sơ"). */
    List<Application> findByStudent_UserIdAndViewedAtIsNotNullOrderByViewedAtDesc(Long studentId);

    /** Số đơn (chưa hủy) theo ngành nghề, cho thống kê của quản trị viên. */
    @Query("""
            select a.job.category.name, count(a) from Application a
            where a.status <> :excluded group by a.job.category.name order by count(a) desc""")
    List<Object[]> countByCategory(@Param("excluded") ApplicationStatus excluded);
}
