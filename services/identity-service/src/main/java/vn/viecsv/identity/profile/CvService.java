package vn.viecsv.identity.profile;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.time.Instant;
import java.util.Arrays;
import java.util.UUID;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;
import vn.viecsv.common.ApiException;
import vn.viecsv.common.storage.FileStorage;
import vn.viecsv.identity.events.IdentityEvents;
import vn.viecsv.identity.user.StudentProfile;
import vn.viecsv.identity.user.StudentProfileRepository;
import vn.viecsv.identity.user.UserRepository;

/**
 * CV (PDF) của sinh viên: tải lên, thay, xóa, xem.
 *
 * Đây là CV "hiện tại" của sinh viên. Mỗi đơn ứng tuyển, mỗi tin tìm việc giữ một bản sao riêng của file
 * (do recruitment-service tạo lúc nộp), nên thay hay xóa CV ở đây không ảnh hưởng hồ sơ đã nộp.
 * File cũ thuộc thư mục cv/ mới bị xóa; file từ trước khi tách dịch vụ (các đơn cũ còn trỏ tới) được giữ lại.
 * Việc xóa file chỉ làm sau khi transaction lưu database thành công, để database không trỏ tới file đã mất.
 */
@Service
public class CvService {

    private static final long MAX_BYTES = 5L * 1024 * 1024;
    private static final byte[] PDF_SIGNATURE = "%PDF-".getBytes();
    /** Thư mục CV của identity-service trong kho lưu file; chỉ file ở đây mới được phép xóa. */
    private static final String PREFIX = "identity/cv/";

    private final StudentProfileRepository profiles;
    private final UserRepository users;
    private final FileStorage storage;
    private final IdentityEvents events;

    public CvService(StudentProfileRepository profiles, UserRepository users, FileStorage storage,
                     IdentityEvents events) {
        this.profiles = profiles;
        this.users = users;
        this.storage = storage;
        this.events = events;
    }

    @Transactional
    public void upload(Long studentId, MultipartFile file) {
        validatePdf(file);
        StudentProfile p = profile(studentId);
        String oldKey = p.getCvKey();
        String key = PREFIX + studentId + "/" + UUID.randomUUID() + ".pdf";
        try (InputStream in = file.getInputStream()) {
            storage.save(key, in);
        } catch (IOException e) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Không lưu được file CV, vui lòng thử lại.");
        }
        p.setCv(key, cleanFileName(file.getOriginalFilename()), Instant.now());
        users.findById(studentId).ifPresent(events::accountChanged);
        deleteAfterCommit(oldKey);
    }

    /**
     * Đặt file PDF tạo từ chức năng "Tạo CV trực tuyến" làm CV hiện tại, thay CV cũ (giống tải lên).
     * Từ đó ứng tuyển tự gửi kèm CV này.
     */
    @Transactional
    public void saveGenerated(Long studentId, byte[] pdf, String fileName) {
        StudentProfile p = profile(studentId);
        String oldKey = p.getCvKey();
        String key = PREFIX + studentId + "/" + UUID.randomUUID() + ".pdf";
        storage.save(key, new ByteArrayInputStream(pdf));
        p.setCv(key, cleanFileName(fileName), Instant.now());
        users.findById(studentId).ifPresent(events::accountChanged);
        deleteAfterCommit(oldKey);
    }

    @Transactional
    public void remove(Long studentId) {
        StudentProfile p = profile(studentId);
        String oldKey = p.getCvKey();
        p.clearCv();
        users.findById(studentId).ifPresent(events::accountChanged);
        deleteAfterCommit(oldKey);
    }

    @Transactional(readOnly = true)
    public Resource load(Long studentId) {
        String key = profile(studentId).getCvKey();
        if (key == null) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Bạn chưa tải CV lên.");
        }
        return storage.load(key);
    }

    // ----------------------------------------------------------------

    /** Chỉ nhận PDF thật: kiểm tra cả dung lượng, đuôi file và 5 byte đầu "%PDF-" (không tin phần mở rộng). */
    private static void validatePdf(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Vui lòng chọn file CV.");
        }
        if (file.getSize() > MAX_BYTES) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "File CV tối đa 5 MB.");
        }
        byte[] head = new byte[PDF_SIGNATURE.length];
        try (InputStream in = file.getInputStream()) {
            if (in.readNBytes(head, 0, head.length) != head.length || !Arrays.equals(head, PDF_SIGNATURE)) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Chỉ nhận file PDF. Hãy xuất CV ra định dạng PDF rồi tải lên.");
            }
        } catch (IOException e) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Không đọc được file CV.");
        }
    }

    /** Bỏ phần đường dẫn và ký tự lạ trong tên file gốc, giữ tiếng Việt, luôn kết thúc bằng .pdf. */
    private static String cleanFileName(String original) {
        String name = original == null ? "" : original.replace('\\', '/');
        name = name.substring(name.lastIndexOf('/') + 1).replaceAll("[\\p{Cntrl}\"<>|:*?]", "").trim();
        if (name.toLowerCase().endsWith(".pdf")) {
            name = name.substring(0, name.length() - 4);
        }
        if (name.isBlank()) {
            name = "CV";
        }
        if (name.length() > 100) {
            name = name.substring(0, 100);
        }
        return name + ".pdf";
    }

    private void deleteAfterCommit(String key) {
        if (key == null || !key.startsWith(PREFIX)) {
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                storage.delete(key);
            }
        });
    }

    private StudentProfile profile(Long studentId) {
        return profiles.findById(studentId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy hồ sơ sinh viên."));
    }
}
