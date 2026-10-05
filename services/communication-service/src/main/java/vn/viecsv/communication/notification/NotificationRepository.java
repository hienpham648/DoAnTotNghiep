package vn.viecsv.communication.notification;

import java.time.Instant;
import java.util.List;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface NotificationRepository extends JpaRepository<Notification, Long> {

    List<Notification> findByUserIdOrderByIdDesc(Long userId, Pageable page);

    long countByUserIdAndReadAtIsNull(Long userId);

    /** Đánh dấu đã xem mọi thông báo của người dùng (khi mở chuông). */
    @Modifying
    @Query("update Notification n set n.readAt = :now where n.userId = :uid and n.readAt is null")
    int markAllRead(@Param("uid") Long userId, @Param("now") Instant now);

    @Modifying
    @Query("update Notification n set n.readAt = :now where n.id = :id and n.userId = :uid and n.readAt is null")
    int markRead(@Param("id") Long id, @Param("uid") Long userId, @Param("now") Instant now);
}
