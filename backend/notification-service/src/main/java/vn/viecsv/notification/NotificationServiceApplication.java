package vn.viecsv.notification;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

/**
 * notification-service: thông báo ở cái chuông, email thông báo khi có việc quan trọng, email mã OTP.
 * Không dịch vụ nào ghi thẳng vào đây: mọi dịch vụ phát sự kiện notification.requested / email.requested lên Kafka.
 * Dữ liệu nằm trong schema "notification".
 * Thông báo mới được báo xuống web ngay qua WebSocket (config.RealtimeConfig, đường kết nối /ws/notifications).
 */
// Không quét gói lưu file của common-lib: dịch vụ này không lưu file
@SpringBootApplication(scanBasePackages = {"vn.viecsv.notification", "vn.viecsv.common.events", "vn.viecsv.common.security",
        "vn.viecsv.common.web"})
@ConfigurationPropertiesScan
public class NotificationServiceApplication {

    public static void main(String[] args) {
        SpringApplication.run(NotificationServiceApplication.class, args);
    }
}
