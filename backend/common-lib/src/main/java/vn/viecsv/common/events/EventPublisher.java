package vn.viecsv.common.events;

import java.util.UUID;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import tools.jackson.databind.json.JsonMapper;

/**
 * Phát sự kiện theo mẫu Transactional Outbox.
 *
 * Sự kiện không gửi thẳng lên Kafka mà được ghi vào bảng outbox_event trong database của dịch vụ, cùng transaction
 * với thay đổi dữ liệu: hoặc cả hai được ghi, hoặc không có gì. {@link OutboxRelay} đọc bảng này, gửi lên Kafka và
 * chỉ xóa dòng khi Kafka xác nhận đã nhận. Kafka ngừng hay dịch vụ sập giữa chừng thì sự kiện vẫn nằm trong bảng,
 * được gửi tiếp khi hoạt động lại.
 *
 * Gọi trong transaction được ghi (không phải readOnly).
 */
@Component
public class EventPublisher {

    private final JdbcTemplate jdbc;
    private final JsonMapper json;
    private final ObjectProvider<OutboxRelay> relay;

    public EventPublisher(JdbcTemplate jdbc, JsonMapper json, ObjectProvider<OutboxRelay> relay) {
        this.jdbc = jdbc;
        this.json = json;
        this.relay = relay;
    }

    /**
     * @param key sự kiện cùng key luôn tới bên nhận theo đúng thứ tự phát (ví dụ: mã người dùng)
     */
    public void publish(String topic, String key, Object event) {
        jdbc.update("insert into outbox_event (event_id, topic, event_key, payload) values (?, ?, ?, ?)",
                UUID.randomUUID(), topic, key, json.writeValueAsString(event));
        relay.ifAvailable(OutboxRelay::wakeAfterCommit);
    }
}
