package vn.viecsv.communication.support;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;

public final class SupportDtos {

    private SupportDtos() {
    }

    /**
     * mine: tin của phía người đang xem (người dùng: tin mình gửi; quản trị viên: tin phía quản trị gửi).
     * senderName: tên quản trị viên đã trả lời (null với tin của người dùng).
     */
    public record MessageView(Long id, boolean mine, boolean fromAdmin, String senderName, String content,
                              Instant sentAt) {
    }

    public record SendRequest(
            @NotBlank(message = "Tin nhắn trống.") @Size(max = 2000, message = "Tin nhắn tối đa 2000 ký tự.")
            String content) {
    }

    /** Một dòng trong hộp thư hỗ trợ của quản trị viên. */
    public record ThreadSummary(Long id, Long userId, String userName, String email, String role, boolean locked,
                                String lockReason, boolean chatLocked, String chatLockReason,
                                String lastMessage, boolean lastFromAdmin, Instant lastMessageAt,
                                long unread, Instant createdAt) {
    }
}
