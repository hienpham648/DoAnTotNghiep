package vn.viecsv.review.work;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface WorkRepository extends JpaRepository<Work, Long> {

    Optional<Work> findByKindAndSourceId(String kind, Long sourceId);

    List<Work> findByCompany_UserIdOrderBySinceDesc(Long companyId);

    List<Work> findByStudent_UserIdOrderBySinceDesc(Long studentId);
}
