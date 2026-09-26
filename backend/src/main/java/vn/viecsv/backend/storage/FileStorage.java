package vn.viecsv.backend.storage;

import java.io.InputStream;
import org.springframework.core.io.Resource;

/**
 * Kho lưu file (CV, sau này có thể thêm logo, ảnh đại diện).
 * Mỗi file có một "khóa" (key) dạng đường dẫn, ví dụ cv/12/1f0c...pdf; database chỉ lưu khóa này.
 * Bản hiện tại lưu vào thư mục trên máy chủ (LocalFileStorage); muốn chuyển sang S3 / Cloudinary
 * thì viết một lớp khác cài đặt interface này, phần còn lại của backend không phải sửa.
 */
public interface FileStorage {

    void save(String key, InputStream content);

    Resource load(String key);

    void delete(String key);
}
