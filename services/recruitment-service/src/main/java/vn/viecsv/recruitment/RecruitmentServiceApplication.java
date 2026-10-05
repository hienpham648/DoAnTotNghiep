package vn.viecsv.recruitment;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

/**
 * recruitment-service: tin tuyển dụng, tìm kiếm, ứng tuyển, việc đã lưu, tin tìm việc, chốt ứng viên,
 * gợi ý việc làm, kiểm duyệt, thống kê. Dữ liệu nằm trong schema "recruitment".
 */
@ConfigurationPropertiesScan
@SpringBootApplication(scanBasePackages = {"vn.viecsv.recruitment", "vn.viecsv.common"})
public class RecruitmentServiceApplication {

    public static void main(String[] args) {
        SpringApplication.run(RecruitmentServiceApplication.class, args);
    }
}
