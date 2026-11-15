package vn.viecsv.moderation;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * moderation-service: sinh viên báo xấu tin tuyển dụng, nhà tuyển dụng gửi góp ý (đề xuất ngành nghề, địa điểm),
 * quản trị viên xử lý. Tin tuyển dụng và danh mục thuộc recruitment-service: gỡ tin, thêm danh mục làm qua
 * REST nội bộ của recruitment-service. Dữ liệu nằm trong schema "moderation".
 */
// Không quét gói lưu file của common-lib: dịch vụ này không lưu file
@SpringBootApplication(scanBasePackages = {"vn.viecsv.moderation", "vn.viecsv.common.events", "vn.viecsv.common.security",
        "vn.viecsv.common.web", "vn.viecsv.common.storage"})
public class ModerationServiceApplication {

    public static void main(String[] args) {
        SpringApplication.run(ModerationServiceApplication.class, args);
    }
}
