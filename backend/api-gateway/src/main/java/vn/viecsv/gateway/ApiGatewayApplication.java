package vn.viecsv.gateway;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * API Gateway: cổng vào duy nhất của hệ thống (cổng 8080). Web và app chỉ gọi vào đây.
 * Việc của Gateway: định tuyến tới đúng dịch vụ, kiểm tra JWT và vai trò, giới hạn số yêu cầu,
 * chia tải giữa các bản của một dịch vụ, ngắt mạch khi dịch vụ phía sau gặp sự cố.
 */
@SpringBootApplication
public class ApiGatewayApplication {

    public static void main(String[] args) {
        SpringApplication.run(ApiGatewayApplication.class, args);
    }
}
