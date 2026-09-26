package vn.viecsv.backend.post;

import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import vn.viecsv.backend.job.JobEnums.JobStatus;

public interface StudentPostRepository extends JpaRepository<StudentPost, Long>, JpaSpecificationExecutor<StudentPost> {

    List<StudentPost> findByStudent_UserIdOrderByCreatedAtDesc(Long studentId);

    List<StudentPost> findByStatusOrderByCreatedAtDesc(JobStatus status);

    long countByStudent_UserIdAndStatusIn(Long studentId, Collection<JobStatus> statuses);

    long countByStatus(JobStatus status);

    /** File CV này còn được tin tìm việc nào dùng không (còn thì không được xóa file). */
    boolean existsByCvFileKey(String cvFileKey);
}
