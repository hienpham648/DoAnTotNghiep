package vn.viecsv.common.events;

import java.util.Map;
import java.util.stream.Stream;

import org.apache.kafka.clients.admin.NewTopic;
import org.apache.kafka.common.TopicPartition;
import org.apache.kafka.common.config.TopicConfig;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.NestedExceptionUtils;
import org.springframework.kafka.config.TopicBuilder;
import org.springframework.kafka.core.KafkaAdmin;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.kafka.listener.DeadLetterPublishingRecoverer;
import org.springframework.kafka.listener.DefaultErrorHandler;
import org.springframework.util.backoff.ExponentialBackOff;
import org.springframework.web.client.HttpClientErrorException;
import tools.jackson.core.JacksonException;

/**
 * Xử lý khi bên nhận lỗi (ví dụ database của nó đang trục trặc):
 * - Thử lại giãn dần: 1, 3, 9, 27, 60, 60 giây (khoảng gần 3 phút), đủ để database khởi động lại.
 * - Vẫn lỗi thì cất vào hàng đợi lỗi (topic "tên-topic.dlt"), giữ mãi, phát lại bằng deploy/phat_lai_su_kien_loi.sh.
 *   Không bỏ mất sự kiện nào. Ghi vào hàng đợi lỗi cũng không được thì Kafka giao lại sự kiện.
 * - Sự kiện sai định dạng, địa chỉ email sai thì thử lại cũng vô ích nên cất vào hàng đợi lỗi ngay.
 */
@Configuration
public class KafkaErrorConfig {

    private static final Logger log = LoggerFactory.getLogger(KafkaErrorConfig.class);
    private static final long RETRIES = 6;

    @Bean
    DefaultErrorHandler kafkaErrorHandler(KafkaTemplate<String, String> kafka) {
        // Phân vùng âm: để Kafka tự chọn phân vùng của topic lỗi
        DeadLetterPublishingRecoverer toDeadLetter = new DeadLetterPublishingRecoverer(kafka,
                (record, e) -> {
                    // Không ghi nội dung sự kiện ra log (có thể chứa email, mã OTP)
                    log.error("Cất sự kiện của topic {} (offset {}) vào hàng đợi lỗi {}: {}", record.topic(),
                            record.offset(), Topics.deadLetter(record.topic()),
                            NestedExceptionUtils.getMostSpecificCause(e).getClass().getSimpleName());
                    return new TopicPartition(Topics.deadLetter(record.topic()), -1);
                });
        ExponentialBackOff backOff = new ExponentialBackOff(1_000, 3);
        backOff.setMaxInterval(60_000);
        backOff.setMaxAttempts(RETRIES);
        DefaultErrorHandler handler = new DefaultErrorHandler(toDeadLetter, backOff);
        handler.addNotRetryableExceptions(JacksonException.class, HttpClientErrorException.BadRequest.class);
        return handler;
    }

    /** Tạo sẵn các topic lỗi với thời gian giữ vô hạn (mặc định Kafka xóa sau 7 ngày). */
    @Bean
    KafkaAdmin.NewTopics deadLetterTopics() {
        return new KafkaAdmin.NewTopics(Stream.of(Topics.IDENTITY_USER, Topics.IDENTITY_STUDENT,
                        Topics.IDENTITY_COMPANY, Topics.NOTIFICATION_REQUESTED, Topics.RECRUITMENT_CITY,
                        Topics.EMAIL_REQUESTED, Topics.PAYMENT_PAID, Topics.RECRUITMENT_WORK, Topics.REVIEW_WORK_DONE)
                .map(topic -> TopicBuilder.name(Topics.deadLetter(topic))
                        .partitions(1)
                        .replicas(1)
                        .configs(Map.of(TopicConfig.RETENTION_MS_CONFIG, "-1"))
                        .build())
                .toArray(NewTopic[]::new));
    }
}
