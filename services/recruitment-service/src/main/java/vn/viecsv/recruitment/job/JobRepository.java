package vn.viecsv.recruitment.job;

import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import vn.viecsv.recruitment.job.JobEnums.JobStatus;

public interface JobRepository extends JpaRepository<Job, Long>, JpaSpecificationExecutor<Job> {

    List<Job> findByCompany_UserIdOrderByCreatedAtDesc(Long companyId);

    List<Job> findByStatusOrderByCreatedAtDesc(JobStatus status);

    Page<Job> findByStatus(JobStatus status, Pageable pageable);

    long countByStatus(JobStatus status);

    long countByCategory_Id(Integer categoryId);

    /** Tăng lượt xem ngay trong database (không đọc lên rồi ghi lại), nên nhiều người xem cùng lúc không mất lượt nào. */
    @Modifying
    @Query("update Job j set j.viewCount = j.viewCount + 1 where j.id = :id")
    void incrementViews(@Param("id") Long id);

    long countByCity(String city);

    long countByCompany_UserIdAndStatus(Long companyId, JobStatus status);

    /** Tài khoản đã dùng lượt đăng tin miễn phí chưa. */
    boolean existsByCompany_UserIdAndFreePostTrue(Long companyId);

    /** Khóa dòng tin khi duyệt ứng viên, để hai lần bấm "Nhận" cùng lúc không vượt số lượng cần tuyển. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select j from Job j where j.id = :id")
    Optional<Job> findByIdForUpdate(@Param("id") Long id);
}
