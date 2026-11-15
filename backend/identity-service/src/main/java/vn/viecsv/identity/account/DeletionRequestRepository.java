package vn.viecsv.identity.account;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DeletionRequestRepository extends JpaRepository<DeletionRequest, Long> {

    Optional<DeletionRequest> findFirstByUserIdOrderByCreatedAtDesc(Long userId);

    List<DeletionRequest> findByStatusOrderByCreatedAtDesc(String status);

    List<DeletionRequest> findByStatusInOrderByCreatedAtDesc(List<String> statuses);
}
