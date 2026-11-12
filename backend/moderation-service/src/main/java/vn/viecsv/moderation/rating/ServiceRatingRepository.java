package vn.viecsv.moderation.rating;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ServiceRatingRepository extends JpaRepository<ServiceRating, Long> {

    boolean existsByUserIdAndServiceAndRefKey(Long userId, String service, String refKey);

    List<ServiceRating> findByUserIdOrderByCreatedAtDesc(Long userId);

    List<ServiceRating> findTop300ByOrderByCreatedAtDesc();

    List<ServiceRating> findTop300ByServiceOrderByCreatedAtDesc(String service);

    List<ServiceRating> findAll();
}
