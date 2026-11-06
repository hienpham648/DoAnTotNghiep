package vn.viecsv.discovery;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.netflix.eureka.server.EnableEurekaServer;

/**
 * Eureka: danh bạ dịch vụ. Mỗi dịch vụ khi khởi động tự đăng ký tên và địa chỉ vào đây;
 * API Gateway tra ở đây để biết gửi yêu cầu tới bản nào còn sống.
 * Trang theo dõi: http://localhost:8761
 */
@SpringBootApplication
@EnableEurekaServer
public class DiscoveryServerApplication {

    public static void main(String[] args) {
        SpringApplication.run(DiscoveryServerApplication.class, args);
    }
}
