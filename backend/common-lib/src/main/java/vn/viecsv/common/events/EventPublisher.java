package vn.viecsv.common.events;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import tools.jackson.databind.json.JsonMapper;

/**
 * Phát sự kiện lên Kafka (nội dung dạng JSON).
 *
 * Đang trong transaction thì chỉ phát SAU KHI transaction ghi database thành công: thao tác bị hủy (rollback)
 * thì không có sự kiện nào được phát. Kafka tạm ngừng thì thao tác của người dùng vẫn thành công,
 * sự kiện được thử gửi lại trong 2 phút rồi ghi lỗi vào log.
 */
@Component
public class EventPublisher {

    private static final Logger log = LoggerFactory.getLogger(EventPublisher.class);

    private final KafkaTemplate<String, String> kafka;
    private final JsonMapper json;

    public EventPublisher(KafkaTemplate<String, String> kafka, JsonMapper json) {
        this.kafka = kafka;
        this.json = json;
    }

    /**
     * @param key sự kiện cùng key luôn tới bên nhận theo đúng thứ tự phát (ví dụ: mã người dùng)
     */
    public void publish(String topic, String key, Object event) {
        String payload = json.writeValueAsString(event);
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    send(topic, key, payload);
                }
            });
        } else {
            send(topic, key, payload);
        }
    }

    private void send(String topic, String key, String payload) {
        try {
            kafka.send(topic, key, payload).whenComplete((result, ex) -> {
                if (ex != null) {
                    log.error("Không gửi được sự kiện lên topic {} (key {}): {}", topic, key, ex.getMessage());
                }
            });
        } catch (RuntimeException e) {
            log.error("Không gửi được sự kiện lên topic {} (key {}): {}", topic, key, e.getMessage());
        }
    }
}
