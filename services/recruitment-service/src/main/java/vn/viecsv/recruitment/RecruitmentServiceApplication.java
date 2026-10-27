package vn.viecsv.recruitment;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * recruitment-service: tin tuyển dụng, tìm kiếm, ứng tuyển, trạng thái hồ sơ, việc đã lưu,
 * gợi ý việc làm, kiểm duyệt, thống kê. Dữ liệu nằm trong schema "recruitment".
 * Chạy ngầm mỗi phút: tính vector Gemini cho tin mới / vừa sửa để gợi ý việc làm (JobEmbeddings).
 */
@EnableScheduling
@ConfigurationPropertiesScan
@SpringBootApplication(scanBasePackages = {"vn.viecsv.recruitment", "vn.viecsv.common"})
public class RecruitmentServiceApplication {

    public static void main(String[] args) {
        SpringApplication.run(RecruitmentServiceApplication.class, args);
    }
}
