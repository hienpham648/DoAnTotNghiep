package vn.viecsv.recruitment.job;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SavedJobRepository extends JpaRepository<SavedJob, SavedJob.Key> {

    List<SavedJob> findByIdStudentIdOrderByCreatedAtDesc(Long studentId);
}
