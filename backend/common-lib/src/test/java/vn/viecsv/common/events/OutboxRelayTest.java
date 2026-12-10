package vn.viecsv.common.events;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;

import org.apache.kafka.clients.producer.ProducerRecord;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.transaction.PlatformTransactionManager;

/** Sự kiện trong outbox chỉ được xóa khi Kafka đã nhận, và không gửi vượt thứ tự. */
@SuppressWarnings("unchecked")
class OutboxRelayTest {

    private JdbcTemplate jdbc;
    private KafkaTemplate<String, String> kafka;
    private OutboxRelay relay;

    @BeforeEach
    void setUp() {
        jdbc = mock(JdbcTemplate.class);
        kafka = mock(KafkaTemplate.class);
        relay = new OutboxRelay(jdbc, kafka, mock(PlatformTransactionManager.class));
        when(jdbc.queryForObject(contains("advisory"), eq(Boolean.class))).thenReturn(true);
        when(jdbc.query(anyString(), any(RowMapper.class))).thenReturn(List.of(row(1), row(2), row(3)));
    }

    private static OutboxRelay.Row row(long id) {
        return new OutboxRelay.Row(id, UUID.randomUUID(), Topics.PAYMENT_PAID, "k", "{}");
    }

    @Test
    void kafkaNhanDuThiXoaHet() {
        when(kafka.send(any(ProducerRecord.class))).thenReturn(CompletableFuture.completedFuture(null));

        relay.drain();

        verify(kafka, times(3)).send(any(ProducerRecord.class));
        verify(jdbc).update(contains("delete"), eq(1L));
        verify(jdbc).update(contains("delete"), eq(2L));
        verify(jdbc).update(contains("delete"), eq(3L));
    }

    @Test
    void kafkaLoiGiuaChungThiGiuLaiVaKhongGuiVuotThuTu() {
        when(kafka.send(any(ProducerRecord.class))).thenReturn(
                CompletableFuture.completedFuture(null),
                CompletableFuture.failedFuture(new IllegalStateException("Kafka ngừng")));

        relay.drain();

        verify(kafka, times(2)).send(any(ProducerRecord.class));
        verify(jdbc).update(contains("delete"), eq(1L));
        verify(jdbc, never()).update(contains("delete"), eq(2L));
        verify(jdbc, never()).update(contains("delete"), eq(3L));
    }

    @Test
    void banKhacDangGuiThiDungNgoai() {
        when(jdbc.queryForObject(contains("advisory"), eq(Boolean.class))).thenReturn(false);

        relay.drain();

        verify(kafka, never()).send(any(ProducerRecord.class));
    }
}
