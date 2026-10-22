package vn.viecsv.review;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * review-service: đánh giá hai chiều sau khi làm việc, báo cáo đánh giá kèm ảnh minh chứng, quản trị viên xử lý báo cáo.
 * Lần làm việc mới do recruitment-service báo qua sự kiện recruitment.work. Dữ liệu nằm trong schema "review";
 * ảnh minh chứng nằm trong kho lưu file dùng chung.
 */
@SpringBootApplication(scanBasePackages = {"vn.viecsv.review", "vn.viecsv.common"})
public class ReviewServiceApplication {

    public static void main(String[] args) {
        SpringApplication.run(ReviewServiceApplication.class, args);
    }
}
