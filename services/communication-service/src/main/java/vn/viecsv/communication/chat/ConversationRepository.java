package vn.viecsv.communication.chat;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ConversationRepository extends JpaRepository<Conversation, Long> {

    Optional<Conversation> findByStudent_UserIdAndCompany_UserId(Long studentId, Long companyId);

    List<Conversation> findByStudent_UserId(Long studentId);

    List<Conversation> findByCompany_UserId(Long companyId);
}
