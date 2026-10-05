package vn.viecsv.communication;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

/**
 * communication-service: nhắn tin giữa sinh viên và nhà tuyển dụng, hộp thư hỗ trợ với quản trị viên,
 * thông báo, gửi email. Dữ liệu nằm trong schema "communication".
 */
@SpringBootApplication(scanBasePackages = {"vn.viecsv.communication", "vn.viecsv.common"})
@ConfigurationPropertiesScan
public class CommunicationServiceApplication {

    public static void main(String[] args) {
        SpringApplication.run(CommunicationServiceApplication.class, args);
    }
}
