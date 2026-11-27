package vn.viecsv.review;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * review-service: nhà tuyển dụng và sinh viên đánh giá nhau sau khi làm việc (hai chiều), người bị đánh giá báo cáo
 * đánh giá sai sự thật kèm ảnh minh chứng, quản trị viên xử lý báo cáo.
 * Lần làm việc mới do recruitment-service báo qua sự kiện recruitment.work. Dữ liệu nằm trong schema "review";
 * ảnh minh chứng nằm trong kho lưu file dùng chung.
 */
@EnableScheduling
@SpringBootApplication(scanBasePackages = {"vn.viecsv.review", "vn.viecsv.common"})
public class ReviewServiceApplication {

    public static void main(String[] args) {
        SpringApplication.run(ReviewServiceApplication.class, args);
    }
}
