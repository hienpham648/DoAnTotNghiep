package vn.viecsv.recruitment.job;

import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import vn.viecsv.common.storage.FileStorage;

/**
 * Tạo "bản chụp" CV lúc sinh viên ứng tuyển hoặc đăng tin tìm việc: sao chép file CV hiện tại của sinh viên
 * (do identity-service quản lý) thành một file riêng của recruitment-service.
 * Sau đó sinh viên thay hay xóa CV thì hồ sơ đã nộp vẫn giữ đúng file lúc nộp.
 */
@Component
public class CvSnapshots {

    private static final Logger log = LoggerFactory.getLogger(CvSnapshots.class);

    private final FileStorage storage;

    public CvSnapshots(FileStorage storage) {
        this.storage = storage;
    }

    /**
     * @param sourceKey khóa file CV hiện tại của sinh viên (null nếu chưa có CV)
     * @param folder    "applications" hoặc "posts"
     * @return khóa bản chụp, hoặc null nếu sinh viên không có CV hay không đọc được file gốc
     */
    public String take(String sourceKey, String folder) {
        if (sourceKey == null) {
            return null;
        }
        String key = "recruitment/" + folder + "/" + UUID.randomUUID() + ".pdf";
        try {
            storage.copy(sourceKey, key);
            return key;
        } catch (RuntimeException e) {
            // File gốc vừa bị sinh viên thay / xóa mà bản sao hồ sơ chưa kịp cập nhật: nộp không kèm CV
            log.warn("Không sao chép được CV {}: {}", sourceKey, e.getMessage());
            return null;
        }
    }

    /** Xóa bản chụp không còn dùng (đơn đã rút). Lỗi chỉ ghi log, không chặn thao tác của người dùng. */
    public void discard(String key) {
        if (key == null) {
            return;
        }
        try {
            storage.delete(key);
        } catch (RuntimeException e) {
            log.warn("Không xóa được bản chụp CV {}: {}", key, e.getMessage());
        }
    }
}
