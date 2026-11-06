package vn.viecsv.common.events;

import java.time.Instant;

/**
 * Trạng thái hiện tại của một tài khoản (topic identity.user). Phát mỗi khi tài khoản được tạo,
 * đổi tên hiển thị, bị khóa / mở khóa, bị khóa / mở khóa tin nhắn. Bên nhận ghi đè bản sao của mình.
 *
 * @param name tên hiển thị: họ tên sinh viên, tên doanh nghiệp hoặc tên quản trị viên
 */
public record UserEvent(Long userId, String email, String role, String status, String name, String lockReason,
                        boolean chatLocked, String chatLockReason, Instant createdAt) {
}
