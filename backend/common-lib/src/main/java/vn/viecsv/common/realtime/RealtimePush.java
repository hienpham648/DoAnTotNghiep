package vn.viecsv.common.realtime;

import java.nio.charset.StandardCharsets;
import java.util.Collection;
import java.util.List;
import java.util.regex.Pattern;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/**
 * Đẩy "tín hiệu" xuống trình duyệt của một hay nhiều người dùng qua WebSocket.
 *
 * <p>Tín hiệu chỉ là tên các kênh có dữ liệu mới, ví dụ {@code {"channels":["chat:12","unread:messages"]}}.
 * Web nhận tín hiệu rồi gọi lại API REST như bình thường để lấy dữ liệu. Làm vậy giữ nguyên mọi quy tắc phân quyền
 * và đánh dấu đã đọc của các API đã có (WebSocket không cần lặp lại), và không bao giờ lộ nội dung tin nhắn trên kênh này.
 *
 * <p>Đẩy tín hiệu chỉ là cách báo cho nhanh: lỗi (người nhận đang offline, kết nối đứt) được bỏ qua, không làm hỏng
 * việc đang xử lý. Web vẫn có hỏi định kỳ để bù những tín hiệu bị lỡ.
 * Nếu đang trong giao dịch cơ sở dữ liệu thì chờ giao dịch ghi xong mới đẩy, để web gọi lại API là thấy ngay dữ liệu mới.
 *
 * <p>Cố ý không đánh dấu @Component: nhiều dịch vụ quét cả gói vn.viecsv.common nhưng không bật WebSocket, nên chỉ
 * {@link RealtimeConfigurer} (lớp cấu hình của dịch vụ có bật WebSocket) mới tạo bean này.
 */
public class RealtimePush {

    /** Đích web đăng ký nhận. Spring gắn theo từng người dùng nên mỗi người chỉ nhận tín hiệu của mình. */
    public static final String USER_QUEUE = "/user/queue/events";
    private static final String QUEUE = "/queue/events";
    // Tên kênh là chuỗi do máy chủ đặt, nhưng vẫn chỉ nhận ký tự an toàn vì ghép thẳng vào JSON
    private static final Pattern SAFE = Pattern.compile("[A-Za-z0-9:_.-]{1,64}");
    private static final Logger log = LoggerFactory.getLogger(RealtimePush.class);

    private final SimpMessagingTemplate template;

    public RealtimePush(SimpMessagingTemplate template) {
        this.template = template;
    }

    /** Báo cho một người dùng (mã người dùng) các kênh vừa có dữ liệu mới. */
    public void push(Long userId, String... channels) {
        push(userId == null ? List.of() : List.of(userId), channels);
    }

    /** Báo cho nhiều người dùng. */
    public void push(Collection<Long> userIds, String... channels) {
        if (userIds.isEmpty() || channels.length == 0) {
            return;
        }
        String json = toJson(channels);
        List<Long> targets = userIds.stream().filter(id -> id != null).distinct().toList();
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    send(targets, json);
                }
            });
        } else {
            send(targets, json);
        }
    }

    private void send(List<Long> userIds, String json) {
        for (Long id : userIds) {
            try {
                template.convertAndSendToUser(String.valueOf(id), QUEUE, json.getBytes(StandardCharsets.UTF_8));
            } catch (RuntimeException e) {
                log.warn("Không đẩy được tín hiệu tới người dùng {}: {}", id, e.getMessage());
            }
        }
    }

    /** Ghép JSON {"channels":[...]}. Không công khai: chỉ lớp này và kiểm thử cùng gói dùng. */
    static String toJson(String... channels) {
        StringBuilder sb = new StringBuilder("{\"channels\":[");
        for (int i = 0; i < channels.length; i++) {
            if (!SAFE.matcher(channels[i]).matches()) {
                throw new IllegalArgumentException("Tên kênh không hợp lệ: " + channels[i]);
            }
            if (i > 0) {
                sb.append(',');
            }
            sb.append('"').append(channels[i]).append('"');
        }
        return sb.append("]}").toString();
    }
}
