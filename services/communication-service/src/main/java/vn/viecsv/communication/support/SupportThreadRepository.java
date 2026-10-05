package vn.viecsv.communication.support;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SupportThreadRepository extends JpaRepository<SupportThread, Long> {

    Optional<SupportThread> findByUser_Id(Long userId);
}
