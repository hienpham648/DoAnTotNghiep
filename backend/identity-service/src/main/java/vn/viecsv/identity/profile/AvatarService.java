package vn.viecsv.identity.profile;

import java.io.IOException;
import java.io.InputStream;
import java.util.UUID;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;
import vn.viecsv.common.ApiException;
import vn.viecsv.common.storage.FileStorage;
import vn.viecsv.identity.user.User;
import vn.viecsv.identity.user.UserRepository;
import vn.viecsv.identity.user.UserRole;

/**
 * Ảnh đại diện của sinh viên và nhà tuyển dụng: tải lên, thay, xóa, xem.
 *
 * Ai chưa tải ảnh thì dùng hình có sẵn được gán ngẫu nhiên lúc đăng ký, sinh viên và nhà tuyển dụng mỗi bên
 * một bộ hình riêng (xem {@link DefaultAvatars}). Ảnh đại diện hiện công khai
 * (trên thẻ việc làm, trang công ty, khung chat...) nên API xem ảnh không cần đăng nhập.
 * File cũ chỉ bị xóa sau khi transaction lưu database thành công, để database không trỏ tới file đã mất.
 */
@Service
public class AvatarService {

    private static final long MAX_BYTES = 2L * 1024 * 1024;
    private static final String PREFIX = "identity/avatar/";

    /** Một ảnh để trả về cho trình duyệt: nội dung, kiểu file, và là ảnh người dùng tải lên hay hình mặc định. */
    public record Image(Resource content, MediaType type, boolean custom, String version) {
    }

    private final UserRepository users;
    private final FileStorage storage;
    private final DefaultAvatars defaults;

    public AvatarService(UserRepository users, FileStorage storage, DefaultAvatars defaults) {
        this.defaults = defaults;
        this.users = users;
        this.storage = storage;
    }

    @Transactional
    public void upload(Long userId, MultipartFile file) {
        String type = imageType(file);
        User user = user(userId);
        String oldKey = user.getAvatarKey();
        String key = PREFIX + userId + "/" + UUID.randomUUID() + "." + type.substring(type.indexOf('/') + 1);
        try (InputStream in = file.getInputStream()) {
            storage.save(key, in);
        } catch (IOException e) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Không lưu được ảnh, vui lòng thử lại.");
        }
        user.setAvatar(key, type);
        deleteAfterCommit(oldKey);
    }

    /** Xóa ảnh đã tải lên, quay về hình mặc định. */
    @Transactional
    public void remove(Long userId) {
        User user = user(userId);
        String oldKey = user.getAvatarKey();
        user.clearAvatar();
        deleteAfterCommit(oldKey);
    }

    @Transactional(readOnly = true)
    public boolean hasCustom(Long userId) {
        return user(userId).getAvatarKey() != null;
    }

    /** Ảnh đại diện của một người dùng; chưa tải ảnh (hoặc file bị mất) thì trả hình mặc định theo vai trò. */
    @Transactional(readOnly = true)
    public Image load(Long userId) {
        User user = users.findById(userId)
                .filter(u -> u.getRole() != UserRole.admin)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy ảnh đại diện."));
        if (user.getAvatarKey() != null) {
            Resource file = storage.load(user.getAvatarKey());
            if (file != null && file.exists()) {
                return new Image(file, MediaType.parseMediaType(user.getAvatarType()), true, user.getAvatarKey());
            }
        }
        // Chưa tải ảnh: hình có sẵn đã gán ngẫu nhiên lúc đăng ký, lấy trong bộ hình của vai trò đó
        Resource assigned = defaults.image(user.getRole(), user.getDefaultAvatar());
        if (assigned != null) {
            return new Image(assigned, MediaType.IMAGE_JPEG, false, "d" + user.getDefaultAvatar());
        }
        // Không có hình được gán (tài khoản cũ, hoặc bộ hình trống): hình mặc định chung theo vai trò
        String name = user.getRole() == UserRole.employer ? "employer" : "student";
        return new Image(new ClassPathResource("avatars/" + name + ".png"), MediaType.IMAGE_PNG, false, "d-" + name);
    }

    // ----------------------------------------------------------------

    /**
     * Chỉ nhận ảnh JPEG, PNG, WebP tối đa 2 MB. Kiểu ảnh xác định bằng các byte đầu của file,
     * không tin phần mở rộng hay kiểu do trình duyệt gửi lên.
     */
    private static String imageType(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Vui lòng chọn một ảnh.");
        }
        if (file.getSize() > MAX_BYTES) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Ảnh đại diện tối đa 2 MB.");
        }
        byte[] head = new byte[12];
        int read;
        try (InputStream in = file.getInputStream()) {
            read = in.readNBytes(head, 0, head.length);
        } catch (IOException e) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Không đọc được file ảnh.");
        }
        if (read >= 3 && (head[0] & 0xFF) == 0xFF && (head[1] & 0xFF) == 0xD8 && (head[2] & 0xFF) == 0xFF) {
            return "image/jpeg";
        }
        if (read >= 8 && (head[0] & 0xFF) == 0x89 && head[1] == 'P' && head[2] == 'N' && head[3] == 'G') {
            return "image/png";
        }
        if (read >= 12 && head[0] == 'R' && head[1] == 'I' && head[2] == 'F' && head[3] == 'F'
                && head[8] == 'W' && head[9] == 'E' && head[10] == 'B' && head[11] == 'P') {
            return "image/webp";
        }
        throw new ApiException(HttpStatus.BAD_REQUEST, "Chỉ nhận ảnh JPG, PNG hoặc WebP.");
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

    private User user(Long userId) {
        return users.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy tài khoản."));
    }
}
