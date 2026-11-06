package vn.viecsv.recruitment.post;

import java.util.Collection;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import vn.viecsv.recruitment.job.JobEnums.JobStatus;

public interface StudentPostRepository extends JpaRepository<StudentPost, Long>, JpaSpecificationExecutor<StudentPost> {

    List<StudentPost> findByStudent_UserIdOrderByCreatedAtDesc(Long studentId);

    List<StudentPost> findByStatusOrderByCreatedAtDesc(JobStatus status);

    Page<StudentPost> findByStatus(JobStatus status, Pageable pageable);

    long countByStudent_UserIdAndStatusIn(Long studentId, Collection<JobStatus> statuses);

    long countByStatus(JobStatus status);

    long countByCategory_Id(Integer categoryId);

    long countByCity(String city);

}
