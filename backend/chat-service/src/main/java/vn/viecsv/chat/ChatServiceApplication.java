package vn.viecsv.chat;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

/**
 * chat-service: nhắn tin giữa sinh viên và nhà tuyển dụng, hộp thư giải trình của tài khoản bị khóa
 * với quản trị viên. Dữ liệu nằm trong schema "chat".
 * Tin mới được báo xuống web ngay qua WebSocket (gói config.RealtimeConfig, đường kết nối /ws/chat).
 */
// Không quét gói lưu file của common-lib: dịch vụ này không lưu file
@SpringBootApplication(scanBasePackages = {"vn.viecsv.chat", "vn.viecsv.common.events", "vn.viecsv.common.security",
        "vn.viecsv.common.web"})
@ConfigurationPropertiesScan
public class ChatServiceApplication {

    public static void main(String[] args) {
        SpringApplication.run(ChatServiceApplication.class, args);
    }
}
