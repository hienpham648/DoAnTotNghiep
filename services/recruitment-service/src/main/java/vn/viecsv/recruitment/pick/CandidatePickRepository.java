package vn.viecsv.recruitment.pick;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CandidatePickRepository extends JpaRepository<CandidatePick, Long> {

    List<CandidatePick> findByStudent_UserIdOrderByCreatedAtDesc(Long studentId);

    List<CandidatePick> findByCompany_UserIdOrderByCreatedAtDesc(Long companyId);

    Optional<CandidatePick> findByCompany_UserIdAndStudent_UserId(Long companyId, Long studentId);
}
