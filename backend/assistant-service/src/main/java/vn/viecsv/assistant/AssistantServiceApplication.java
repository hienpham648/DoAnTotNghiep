package vn.viecsv.assistant;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

/**
 * assistant-service: trợ lý AI cho sinh viên và nhà tuyển dụng (gọi Gemini của Google).
 * Không có database riêng: tra tin tuyển dụng, hồ sơ qua REST nội bộ của recruitment-service;
 * Redis giữ số câu đã hỏi trong ngày và cuộc trò chuyện đang dở.
 * Chỉ quét phần bảo mật và xử lý lỗi của common-lib (không dùng Kafka, database).
 */
@ConfigurationPropertiesScan
@SpringBootApplication(scanBasePackages = {"vn.viecsv.assistant", "vn.viecsv.common.security", "vn.viecsv.common.web"})
public class AssistantServiceApplication {

    public static void main(String[] args) {
        SpringApplication.run(AssistantServiceApplication.class, args);
    }
}
