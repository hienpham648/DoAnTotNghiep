package vn.viecsv.common.storage;

import java.util.Locale;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Chọn nơi lưu file cho các dịch vụ có lưu file (identity, recruitment, review, moderation) theo {@code app.storage.type}:
 * <ul>
 *   <li>{@code local} (mặc định): thư mục trên máy ({@link LocalFileStorage}), dùng khi phát triển;</li>
 *   <li>{@code s3}: Amazon S3 ({@link S3FileStorage}), dùng khi triển khai thật.</li>
 * </ul>
 * Giá trị khác thì báo lỗi ngay lúc khởi động, không âm thầm chọn nhầm một trong hai.
 */
@Configuration
public class StorageConfig {

    @Bean
    public FileStorage fileStorage(@Value("${app.storage.type:local}") String type,
                                   @Value("${app.storage.dir:./uploads}") String dir,
                                   @Value("${app.storage.s3.bucket:}") String bucket,
                                   @Value("${app.storage.s3.region:ap-southeast-2}") String region,
                                   @Value("${app.storage.s3.prefix:uploads/}") String prefix,
                                   @Value("${app.storage.s3.endpoint:}") String endpoint) {
        return switch (type.trim().toLowerCase(Locale.ROOT)) {
            case "local" -> new LocalFileStorage(dir);
            case "s3" -> new S3FileStorage(bucket, region, prefix, endpoint);
            default -> throw new IllegalStateException("app.storage.type phải là local hoặc s3, nhận được: " + type);
        };
    }
}
