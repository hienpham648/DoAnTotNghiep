package vn.viecsv.backend.job;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import vn.viecsv.backend.job.JobEnums.ApplicationStatus;

public interface ApplicationRepository extends JpaRepository<Application, Long> {

    List<Application> findByStudent_UserIdOrderByCreatedAtDesc(Long studentId);

    List<Application> findByJob_IdAndStatusNotOrderByCreatedAtAsc(Long jobId, ApplicationStatus excluded);

    boolean existsByJob_IdAndStudent_UserIdAndStatusNot(Long jobId, Long studentId, ApplicationStatus excluded);

    long countByJob_IdAndStatus(Long jobId, ApplicationStatus status);

    long countByStatusNot(ApplicationStatus excluded);

    /** File CV này còn được đơn ứng tuyển nào dùng không (còn thì không được xóa file). */
    boolean existsByCvFileKey(String cvFileKey);

    long countByJob_Company_UserIdAndStatus(Long companyId, ApplicationStatus status);

    List<Application> findTop5ByJob_Company_UserIdAndStatusNotOrderByCreatedAtDesc(Long companyId,
                                                                                   ApplicationStatus excluded);

    /** Số đơn theo từng tin và trạng thái, cho danh sách tin của nhà tuyển dụng. */
    @Query("""
            select a.job.id, a.status, count(a) from Application a
            where a.job.company.userId = :companyId group by a.job.id, a.status""")
    List<Object[]> countByJobAndStatus(@Param("companyId") Long companyId);

    /** Số đơn (chưa hủy) theo ngành nghề, cho thống kê của quản trị viên. */
    @Query("""
            select a.job.category.name, count(a) from Application a
            where a.status <> :excluded group by a.job.category.name order by count(a) desc""")
    List<Object[]> countByCategory(@Param("excluded") ApplicationStatus excluded);
}
