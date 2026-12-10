package vn.viecsv.common.events;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;

import jakarta.annotation.PreDestroy;
import org.apache.kafka.clients.producer.ProducerRecord;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Chuyển sự kiện từ bảng outbox_event lên Kafka (xem {@link EventPublisher}). Chạy ở dịch vụ nào có phát sự kiện
 * (app.outbox.enabled=true).
 *
 * - Gửi ngay sau khi transaction ghi sự kiện thành công, và quét lại mỗi vài giây để gửi những gì còn sót.
 * - Gửi theo thứ tự ghi; một sự kiện chưa gửi được thì dừng ở đó, các sự kiện sau chờ.
 * - Chỉ xóa dòng khi Kafka đã xác nhận. Sập giữa lúc gửi và xóa thì sự kiện được gửi lại, nên bên nhận phải chịu
 *   được nhận trùng (mỗi sự kiện có mã riêng ở header event-id).
 * - Nhiều bản của cùng dịch vụ thì mỗi lúc chỉ một bản gửi (khóa của PostgreSQL).
 */
@Component
@ConditionalOnProperty(name = "app.outbox.enabled", havingValue = "true")
public class OutboxRelay {

    /** Header Kafka mang mã sự kiện, để bên nhận nhận ra sự kiện gửi lại. */
    public static final String EVENT_ID_HEADER = "event-id";

    private static final Logger log = LoggerFactory.getLogger(OutboxRelay.class);
    private static final int BATCH = 100;

    record Row(long id, UUID eventId, String topic, String key, String payload) {
    }

    private final JdbcTemplate jdbc;
    private final KafkaTemplate<String, String> kafka;
    private final TransactionTemplate tx;
    private final ScheduledExecutorService worker = Executors.newSingleThreadScheduledExecutor(
            Thread.ofPlatform().name("outbox-relay").daemon().factory());
    private final AtomicBoolean queued = new AtomicBoolean();
    /** Chỉ ghi log lúc bắt đầu lỗi và lúc hết lỗi, không lặp lại mỗi vài giây. */
    private boolean failing;

    public OutboxRelay(JdbcTemplate jdbc, KafkaTemplate<String, String> kafka,
                       PlatformTransactionManager transactions) {
        this.jdbc = jdbc;
        this.kafka = kafka;
        this.tx = new TransactionTemplate(transactions);
    }

    @EventListener(ApplicationReadyEvent.class)
    public void start() {
        worker.scheduleWithFixedDelay(this::drain, 2, 3, TimeUnit.SECONDS);
    }

    @PreDestroy
    public void stop() {
        worker.shutdown();
    }

    /** Gửi ngay khi transaction hiện tại ghi xong, không bắt người dùng chờ Kafka. */
    void wakeAfterCommit() {
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            wake();
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                wake();
            }
        });
    }

    private void wake() {
        if (!worker.isShutdown() && queued.compareAndSet(false, true)) {
            worker.execute(() -> {
                queued.set(false);
                drain();
            });
        }
    }

    /** Gửi hết những sự kiện đang chờ. Mọi lỗi chỉ ghi log, lượt sau thử lại. */
    void drain() {
        try {
            while (Boolean.TRUE.equals(tx.execute(status -> sendBatch()))) {
                // còn sự kiện thì gửi tiếp
            }
        } catch (RuntimeException e) {
            fail("không đọc được bảng outbox_event: " + e.getMessage());
        }
    }

    /** @return true nếu có thể còn sự kiện đang chờ */
    private boolean sendBatch() {
        Boolean mine = jdbc.queryForObject("select pg_try_advisory_xact_lock(hashtext('outbox_relay'))", Boolean.class);
        if (!Boolean.TRUE.equals(mine)) {
            return false;
        }
        List<Row> rows = jdbc.query(
                "select id, event_id, topic, event_key, payload from outbox_event order by id limit " + BATCH,
                (rs, i) -> new Row(rs.getLong("id"), rs.getObject("event_id", UUID.class), rs.getString("topic"),
                        rs.getString("event_key"), rs.getString("payload")));
        for (Row row : rows) {
            ProducerRecord<String, String> record = new ProducerRecord<>(row.topic(), row.key(), row.payload());
            record.headers().add(EVENT_ID_HEADER, row.eventId().toString().getBytes(StandardCharsets.UTF_8));
            try {
                kafka.send(record).get(10, TimeUnit.SECONDS);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                return false;
            } catch (Exception e) {
                // Dừng ở đây để giữ thứ tự. Những dòng đã gửi trước đó vẫn được xóa
                fail("chưa gửi được lên topic " + row.topic() + ": " + e.getMessage());
                return false;
            }
            jdbc.update("delete from outbox_event where id = ?", row.id());
            if (failing) {
                failing = false;
                log.info("Đã gửi lại được sự kiện lên Kafka");
            }
        }
        return rows.size() == BATCH;
    }

    private void fail(String reason) {
        if (!failing) {
            failing = true;
            log.warn("Sự kiện đang chờ trong outbox, sẽ tự gửi lại: {}", reason);
        }
    }
}
