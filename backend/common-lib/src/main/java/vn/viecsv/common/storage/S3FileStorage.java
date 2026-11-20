package vn.viecsv.common.storage;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.net.URI;
import org.springframework.beans.factory.DisposableBean;
import org.springframework.core.io.Resource;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.S3ClientBuilder;
import software.amazon.awssdk.services.s3.model.CopyObjectRequest;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;

/**
 * Lưu file (CV, ảnh đại diện, ảnh minh chứng) trên Amazon S3, dùng khi {@code app.storage.type=s3} (xem {@link StorageConfig}).
 *
 * <p>Vì sao S3 thay cho thư mục trên máy chủ: file nằm ngoài máy chủ nên xóa hay thay máy không mất file,
 * S3 tự lưu bản sao ở nhiều nơi, và nhiều bản dịch vụ dùng chung một kho.
 *
 * <p>Bucket để riêng tư (chặn mọi truy cập công khai): file không có địa chỉ công khai nào, trình duyệt chỉ lấy được
 * qua API của hệ thống, nơi đã kiểm tra quyền (ví dụ CV chỉ nhà tuyển dụng của tin đó xem được).
 * Quyền truy cập S3 lấy từ vai trò IAM gắn vào máy chủ EC2 nên không có khóa bí mật nào trong cấu hình.
 *
 * <p>Khóa file giữ nguyên như bản lưu trên máy (ví dụ {@code identity/cv/12/abc.pdf}); trong bucket, mọi khóa
 * có thêm tiền tố {@code app.storage.s3.prefix} (mặc định {@code uploads/}) để bucket còn chứa được thứ khác như bản sao lưu.
 */
public class S3FileStorage implements FileStorage, DisposableBean {

    /** File lớn hơn mức này không nạp vào bộ nhớ để gửi lên (mọi API tải lên đã giới hạn thấp hơn nhiều, tối đa 5 MB). */
    private static final long MAX_BYTES = 20L * 1024 * 1024;

    private final S3Client s3;
    private final String bucket;
    private final String prefix;

    public S3FileStorage(String bucket, String region, String prefix, String endpoint) {
        this(client(region, endpoint), bucket, prefix);
    }

    /**
     * S3Client dùng vai trò IAM của máy chủ (chuỗi lấy quyền mặc định của AWS). Có đặt {@code endpoint} thì nối tới kho
     * tương thích S3 khác (ví dụ MinIO khi thử trên máy), lúc đó quyền lấy từ biến AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY.
     */
    private static S3Client client(String region, String endpoint) {
        S3ClientBuilder b = S3Client.builder().region(Region.of(region));
        if (endpoint != null && !endpoint.isBlank()) {
            b.endpointOverride(URI.create(endpoint.trim())).forcePathStyle(true);
        }
        return b.build();
    }

    /** Dùng cho kiểm thử (truyền S3Client giả) và khi cần tự dựng S3Client. */
    S3FileStorage(S3Client s3, String bucket, String prefix) {
        if (bucket == null || bucket.isBlank()) {
            throw new IllegalStateException("app.storage.type=s3 nhưng thiếu app.storage.s3.bucket (biến S3_BUCKET).");
        }
        this.s3 = s3;
        this.bucket = bucket.trim();
        this.prefix = normalizePrefix(prefix);
    }

    @Override
    public void save(String key, InputStream content) {
        byte[] bytes;
        try {
            bytes = content.readNBytes((int) MAX_BYTES + 1);
        } catch (IOException e) {
            throw new UncheckedIOException("Không đọc được nội dung file " + key, e);
        }
        if (bytes.length > MAX_BYTES) {
            throw new IllegalArgumentException("File quá lớn để lưu: " + key);
        }
        s3.putObject(PutObjectRequest.builder().bucket(bucket).key(objectKey(key)).build(), RequestBody.fromBytes(bytes));
    }

    @Override
    public Resource load(String key) {
        return new S3Resource(s3, bucket, objectKey(key));
    }

    @Override
    public void delete(String key) {
        // Xóa khóa không tồn tại thì S3 vẫn báo thành công, giống LocalFileStorage (deleteIfExists)
        s3.deleteObject(DeleteObjectRequest.builder().bucket(bucket).key(objectKey(key)).build());
    }

    /** Sao chép ngay trong S3, không tải file về rồi tải lên lại. */
    @Override
    public void copy(String fromKey, String toKey) {
        s3.copyObject(CopyObjectRequest.builder()
                .sourceBucket(bucket).sourceKey(objectKey(fromKey))
                .destinationBucket(bucket).destinationKey(objectKey(toKey)).build());
    }

    @Override
    public void destroy() {
        s3.close();
    }

    /** Khóa trong bucket = tiền tố + khóa file. Chặn khóa trỏ ra ngoài tiền tố (ví dụ "../backups/x"). */
    String objectKey(String key) {
        if (key == null || key.isBlank() || key.startsWith("/") || key.contains("\\")
                || java.util.Arrays.asList(key.split("/", -1)).contains("..")) {
            throw new IllegalArgumentException("Khóa file không hợp lệ: " + key);
        }
        return prefix + key;
    }

    private static String normalizePrefix(String prefix) {
        if (prefix == null || prefix.isBlank()) {
            return "";
        }
        String p = prefix.trim().replaceAll("/+", "/").replaceAll("^/", "");
        return p.endsWith("/") ? p : p + "/";
    }
}
