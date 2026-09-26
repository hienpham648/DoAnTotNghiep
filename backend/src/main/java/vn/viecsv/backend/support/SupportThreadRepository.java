package vn.viecsv.backend.support;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SupportThreadRepository extends JpaRepository<SupportThread, Long> {

    Optional<SupportThread> findByUser_Id(Long userId);
}
