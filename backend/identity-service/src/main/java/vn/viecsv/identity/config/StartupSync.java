package vn.viecsv.identity.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import vn.viecsv.common.security.LockedAccounts;
import vn.viecsv.identity.events.IdentityEvents;
import vn.viecsv.identity.user.UserRepository;
import vn.viecsv.identity.user.UserStatus;

/**
 * Chạy một lần khi identity-service khởi động, để các nơi giữ bản sao dữ liệu của nó khớp với database:
 * - Redis: ghi lại danh sách tài khoản đang bị khóa (phòng khi Redis mất dữ liệu).
 * - Kafka: phát lại trạng thái hiện tại của mọi tài khoản và hồ sơ, để recruitment-service và
 *   các dịch vụ khác (chat, notification, review, moderation) bù các thay đổi bị lỡ. Bên nhận chỉ ghi đè nên phát lại không gây sai.
 *
 * Số tài khoản lớn thì nên thay bằng cách đồng bộ theo lô; với quy mô đồ án, phát lại toàn bộ là đủ.
 */
@Component
public class StartupSync implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(StartupSync.class);

    private final UserRepository users;
    private final LockedAccounts lockedAccounts;
    private final IdentityEvents events;

    public StartupSync(UserRepository users, LockedAccounts lockedAccounts, IdentityEvents events) {
        this.users = users;
        this.lockedAccounts = lockedAccounts;
        this.events = events;
    }

    @Override
    @Transactional // ghi sự kiện vào outbox nên không được readOnly
    public void run(ApplicationArguments args) {
        var all = users.findAll();
        try {
            all.forEach(u -> {
                if (u.getStatus() == UserStatus.locked) {
                    lockedAccounts.lock(u.getId());
                } else {
                    lockedAccounts.unlock(u.getId());
                }
            });
        } catch (RuntimeException e) {
            log.warn("Không ghi được danh sách tài khoản bị khóa vào Redis: {}", e.getMessage());
        }
        all.forEach(events::accountChanged);
        log.info("Đã đồng bộ {} tài khoản sang Redis và Kafka.", all.size());
    }
}
