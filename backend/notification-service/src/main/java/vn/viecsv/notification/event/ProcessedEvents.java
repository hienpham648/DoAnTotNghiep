package vn.viecsv.notification.event;

import java.nio.charset.StandardCharsets;
import java.util.UUID;

import org.apache.kafka.clients.consumer.ConsumerRecord;
import org.apache.kafka.common.header.Header;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import vn.viecsv.common.events.OutboxRelay;

/**
 * Nhớ những sự kiện đã xử lý (bảng processed_event), để sự kiện bị gửi lại không tạo hai thông báo, gửi hai email.
 * Chỉ dịch vụ này cần: các bên nhận khác ghi đè hoặc tự kiểm tra nên nhận trùng không sai.
 */
@Component
public class ProcessedEvents {

    private final JdbcTemplate jdbc;

    public ProcessedEvents(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** Mã sự kiện ở header; sự kiện phát từ trước khi có outbox thì không có mã. */
    static UUID idOf(ConsumerRecord<?, ?> record) {
        Header header = record.headers().lastHeader(OutboxRelay.EVENT_ID_HEADER);
        return header == null ? null : UUID.fromString(new String(header.value(), StandardCharsets.UTF_8));
    }

    boolean seen(UUID id) {
        return id != null && Boolean.TRUE.equals(jdbc.queryForObject(
                "select exists(select 1 from processed_event where event_id = ?)", Boolean.class, id));
    }

    /**
     * Ghi nhận sự kiện. Gọi trong cùng transaction với việc xử lý thì việc lỗi (rollback) cũng bỏ luôn ghi nhận.
     *
     * @return false nếu sự kiện này đã được ghi nhận trước đó
     */
    boolean mark(UUID id) {
        return id == null
                || jdbc.update("insert into processed_event (event_id) values (?) on conflict do nothing", id) == 1;
    }

    /** Sự kiện gửi lại chỉ xảy ra trong thời gian ngắn, giữ 30 ngày là dư. */
    @EventListener(ApplicationReadyEvent.class)
    @Transactional
    public void forgetOld() {
        jdbc.update("delete from processed_event where processed_at < now() - interval '30 days'");
    }
}
