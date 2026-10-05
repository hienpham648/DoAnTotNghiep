package vn.viecsv.communication.support;

import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface SupportMessageRepository extends JpaRepository<SupportMessage, Long> {

    /** Tin mới hơn {@code afterId} (web hỏi định kỳ). */
    List<SupportMessage> findTop200ByThread_IdAndIdGreaterThanOrderByIdAsc(Long threadId, long afterId);

    /** 200 tin gần nhất, mới nhất trước (lần mở đầu tiên). */
    List<SupportMessage> findTop200ByThread_IdOrderByIdDesc(Long threadId);

    /** Tin cuối của mỗi cuộc, để hiện dòng xem trước. */
    @Query("""
            select m from SupportMessage m where m.id in (
              select max(m2.id) from SupportMessage m2 where m2.thread.id in :ids group by m2.thread.id)""")
    List<SupportMessage> findLastMessages(@Param("ids") Collection<Long> ids);

    /** Số tin quản trị viên gửi mà người dùng chưa đọc. */
    @Query("""
            select count(m) from SupportMessage m
            where m.thread.user.id = :uid and m.fromAdmin = true and m.id > m.thread.userLastReadId""")
    long unreadForUser(@Param("uid") Long uid);

    /** Số tin người dùng gửi mà phía quản trị chưa đọc, theo từng cuộc. */
    @Query("""
            select m.thread.id, count(m) from SupportMessage m
            where m.fromAdmin = false and m.id > m.thread.adminLastReadId
            group by m.thread.id""")
    List<Object[]> unreadForAdmin();
}
