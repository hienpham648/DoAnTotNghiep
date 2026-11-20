package vn.viecsv.common.storage;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.PathResource;
import org.springframework.core.io.Resource;

/**
 * Lưu file vào thư mục trên máy chủ (mặc định backend/uploads, đổi bằng app.storage.dir).
 * Dùng khi phát triển trên máy; app.storage.type=s3 thì dùng {@link S3FileStorage}. Việc chọn nằm ở {@link StorageConfig}.
 */
public class LocalFileStorage implements FileStorage {

    private final Path root;

    public LocalFileStorage(@Value("${app.storage.dir:./uploads}") String dir) {
        this.root = Path.of(dir).toAbsolutePath().normalize();
    }

    @Override
    public void save(String key, InputStream content) {
        Path target = resolve(key);
        try {
            Files.createDirectories(target.getParent());
            Files.copy(content, target, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException e) {
            throw new UncheckedIOException("Không lưu được file " + key, e);
        }
    }

    @Override
    public Resource load(String key) {
        return new PathResource(resolve(key));
    }

    @Override
    public void delete(String key) {
        try {
            Files.deleteIfExists(resolve(key));
        } catch (IOException e) {
            throw new UncheckedIOException("Không xóa được file " + key, e);
        }
    }

    /** Chặn khóa trỏ ra ngoài thư mục lưu trữ (ví dụ "../../etc/passwd"). */
    private Path resolve(String key) {
        Path p = root.resolve(key).normalize();
        if (!p.startsWith(root)) {
            throw new IllegalArgumentException("Khóa file không hợp lệ: " + key);
        }
        return p;
    }
}
