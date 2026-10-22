package vn.viecsv.moderation.feedback;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import vn.viecsv.moderation.feedback.Feedback.FeedbackStatus;

public interface FeedbackRepository extends JpaRepository<Feedback, Long> {

    List<Feedback> findByCompany_UserIdOrderByCreatedAtDesc(Long companyId);

    List<Feedback> findByStatusOrderByCreatedAtDesc(FeedbackStatus status);

    long countByCompany_UserIdAndStatus(Long companyId, FeedbackStatus status);
}
