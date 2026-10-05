package vn.viecsv.communication.chat;

import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ChatMessageRepository extends JpaRepository<ChatMessage, Long> {

    /** Tin mới hơn {@code afterId} (dùng khi web hỏi định kỳ có tin mới không). */
    List<ChatMessage> findTop200ByConversation_IdAndIdGreaterThanOrderByIdAsc(Long conversationId, long afterId);

    /** 200 tin gần nhất, mới nhất trước (lần mở đầu tiên). */
    List<ChatMessage> findTop200ByConversation_IdOrderByIdDesc(Long conversationId);

    /** Tin cuối cùng của mỗi cuộc trò chuyện, để hiện dòng xem trước trong danh sách. */
    @Query("""
            select m from ChatMessage m where m.id in (
              select max(m2.id) from ChatMessage m2 where m2.conversation.id in :ids group by m2.conversation.id)""")
    List<ChatMessage> findLastMessages(@Param("ids") Collection<Long> ids);

    /** Số tin chưa đọc của sinh viên, theo từng cuộc trò chuyện. */
    @Query("""
            select m.conversation.id, count(m) from ChatMessage m
            where m.conversation.student.userId = :uid and m.senderId <> :uid
              and m.id > m.conversation.studentLastReadId
            group by m.conversation.id""")
    List<Object[]> unreadForStudent(@Param("uid") Long uid);

    /** Số tin chưa đọc của nhà tuyển dụng, theo từng cuộc trò chuyện. */
    @Query("""
            select m.conversation.id, count(m) from ChatMessage m
            where m.conversation.company.userId = :uid and m.senderId <> :uid
              and m.id > m.conversation.companyLastReadId
            group by m.conversation.id""")
    List<Object[]> unreadForCompany(@Param("uid") Long uid);
}
