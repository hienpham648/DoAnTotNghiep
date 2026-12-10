package vn.viecsv.notification.event;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.nio.charset.StandardCharsets;
import java.util.UUID;
import org.apache.kafka.clients.consumer.ConsumerRecord;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.transaction.PlatformTransactionManager;
import tools.jackson.databind.json.JsonMapper;
import vn.viecsv.common.events.NotificationEvent;
import vn.viecsv.common.events.OutboxRelay;
import vn.viecsv.common.events.Topics;
import vn.viecsv.notification.mail.EmailSender;
import vn.viecsv.notification.notification.NotificationMailer;
import vn.viecsv.notification.notification.NotificationService;
import vn.viecsv.notification.user.UserRepository;

/** Sự kiện tới hai lần thì không tạo hai thông báo, không gửi hai email. */
class EventConsumerTest {

    private final UUID id = UUID.randomUUID();
    private final JsonMapper json = JsonMapper.builder().build();

    private NotificationService notifications;
    private NotificationMailer mailer;
    private ProcessedEvents processed;
    private EventConsumer consumer;

    @BeforeEach
    void setUp() {
        notifications = mock(NotificationService.class);
        mailer = mock(NotificationMailer.class);
        processed = mock(ProcessedEvents.class);
        consumer = new EventConsumer(json, mock(UserRepository.class), notifications, mailer, mock(EmailSender.class),
                processed, mock(PlatformTransactionManager.class));
    }

    private ConsumerRecord<String, String> record() {
        ConsumerRecord<String, String> record = new ConsumerRecord<>(Topics.NOTIFICATION_REQUESTED, 0, 0, "7",
                json.writeValueAsString(new NotificationEvent("AccountLocked", 7L, false, "account_locked",
                        "Tiêu đề", "Nội dung", null)));
        record.headers().add(OutboxRelay.EVENT_ID_HEADER, id.toString().getBytes(StandardCharsets.UTF_8));
        return record;
    }

    @Test
    void lanDauThiTaoThongBaoVaGuiEmail() {
        when(processed.mark(id)).thenReturn(true);

        consumer.onNotification(record());

        verify(notifications).notify(7L, "account_locked", "Tiêu đề", "Nội dung", null);
        verify(mailer).mail(anyLong(), anyString(), anyString(), anyString(), any(), any());
    }

    @Test
    void guiLaiThiBoQua() {
        when(processed.mark(id)).thenReturn(false);

        consumer.onNotification(record());

        verify(notifications, never()).notify(anyLong(), anyString(), anyString(), anyString(), any());
        verifyNoInteractions(mailer);
    }
}
