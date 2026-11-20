package vn.viecsv.common.storage;

import java.io.FileNotFoundException;
import java.io.IOException;
import java.io.InputStream;
import org.springframework.core.io.AbstractResource;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.HeadObjectRequest;
import software.amazon.awssdk.services.s3.model.HeadObjectResponse;
import software.amazon.awssdk.services.s3.model.NoSuchKeyException;
import software.amazon.awssdk.services.s3.model.S3Exception;

/**
 * Một file trên S3 dưới dạng {@link org.springframework.core.io.Resource}, để các lớp đang trả file về trình duyệt
 * (ResponseEntity&lt;Resource&gt;) dùng được như file trên đĩa.
 *
 * <p>Làm biếng: tạo đối tượng này chưa gọi S3. Hỏi thông tin (tồn tại, kích thước) thì gọi HEAD một lần và nhớ kết quả;
 * chỉ khi đọc nội dung mới gọi GET.
 */
final class S3Resource extends AbstractResource {

    private final S3Client s3;
    private final String bucket;
    private final String key;
    private HeadObjectResponse head;
    private boolean headLoaded;

    S3Resource(S3Client s3, String bucket, String key) {
        this.s3 = s3;
        this.bucket = bucket;
        this.key = key;
    }

    /** HEAD một lần; null nếu file không có. */
    private synchronized HeadObjectResponse head() {
        if (!headLoaded) {
            try {
                head = s3.headObject(HeadObjectRequest.builder().bucket(bucket).key(key).build());
            } catch (NoSuchKeyException e) {
                head = null;
            } catch (S3Exception e) {
                // HEAD không có nội dung trả về nên S3 báo "không tìm thấy" bằng mã 404 chứ không phải NoSuchKey
                if (e.statusCode() != 404) {
                    throw e;
                }
                head = null;
            }
            headLoaded = true;
        }
        return head;
    }

    @Override
    public boolean exists() {
        return head() != null;
    }

    @Override
    public long contentLength() throws IOException {
        HeadObjectResponse h = head();
        if (h == null) {
            throw new FileNotFoundException(getDescription() + " không tồn tại");
        }
        return h.contentLength();
    }

    @Override
    public long lastModified() throws IOException {
        HeadObjectResponse h = head();
        if (h == null) {
            throw new FileNotFoundException(getDescription() + " không tồn tại");
        }
        return h.lastModified().toEpochMilli();
    }

    @Override
    public String getFilename() {
        return key.substring(key.lastIndexOf('/') + 1);
    }

    @Override
    public InputStream getInputStream() throws IOException {
        try {
            return s3.getObject(GetObjectRequest.builder().bucket(bucket).key(key).build());
        } catch (NoSuchKeyException e) {
            throw new FileNotFoundException(getDescription() + " không tồn tại");
        }
    }

    @Override
    public String getDescription() {
        return "S3 [" + bucket + "/" + key + "]";
    }
}
