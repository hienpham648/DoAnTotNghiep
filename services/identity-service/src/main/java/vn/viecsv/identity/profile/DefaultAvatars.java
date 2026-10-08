package vn.viecsv.identity.profile;

import java.io.IOException;
import java.util.concurrent.ThreadLocalRandom;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.Resource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;
import org.springframework.stereotype.Component;
import vn.viecsv.identity.user.UserRole;

/**
 * Hai bộ hình đại diện có sẵn, mỗi vai trò một thư mục riêng trong resources/avatars:
 * - sinh viên:      sinhvien/randomavatarsv1.jpg, randomavatarsv2.jpg, ...
 * - nhà tuyển dụng: nhatuyendung/randomavatarntd1.jpg, randomavatarntd2.jpg, ...
 *
 * Mỗi tài khoản khi đăng ký được gán ngẫu nhiên một hình trong bộ của vai trò mình (số thứ tự lưu ở
 * users.default_avatar), dùng cho tới khi người đó tự tải ảnh lên. Thêm hình: bỏ file đánh số tiếp theo vào thư mục.
 */
@Component
public class DefaultAvatars {

    private static final Logger log = LoggerFactory.getLogger(DefaultAvatars.class);
    private static final String STUDENT = "avatars/sinhvien/randomavatarsv";
    private static final String EMPLOYER = "avatars/nhatuyendung/randomavatarntd";

    private final int students;
    private final int employers;

    public DefaultAvatars() {
        this.students = count(STUDENT);
        this.employers = count(EMPLOYER);
        log.info("Hình đại diện có sẵn: {} hình cho sinh viên, {} hình cho nhà tuyển dụng", students, employers);
    }

    /** Chọn ngẫu nhiên một hình cho tài khoản mới; null nếu vai trò đó không có bộ hình (dùng hình mặc định chung). */
    public Integer pick(UserRole role) {
        int n = role == UserRole.student ? students : role == UserRole.employer ? employers : 0;
        return n == 0 ? null : ThreadLocalRandom.current().nextInt(1, n + 1);
    }

    /** File của hình số n trong bộ của vai trò; null nếu không có hình đó. */
    public Resource image(UserRole role, Integer n) {
        if (n == null || n < 1 || (role != UserRole.student && role != UserRole.employer)) {
            return null;
        }
        Resource r = new ClassPathResource((role == UserRole.student ? STUDENT : EMPLOYER) + n + ".jpg");
        return r.exists() ? r : null;
    }

    private static int count(String prefix) {
        try {
            return new PathMatchingResourcePatternResolver().getResources("classpath:" + prefix + "*.jpg").length;
        } catch (IOException e) {
            log.warn("Không đọc được bộ hình đại diện {}: {}", prefix, e.getMessage());
            return 0;
        }
    }
}
