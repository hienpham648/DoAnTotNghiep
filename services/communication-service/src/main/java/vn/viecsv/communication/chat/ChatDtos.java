package vn.viecsv.communication.chat;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;

public final class ChatDtos {

    private ChatDtos() {
    }

    /**
     * Một dòng trong danh sách trò chuyện, nhìn từ phía người đang đăng nhập.
     * partnerCompanyId: id nhà tuyển dụng (để sinh viên mở trang công ty), null khi người xem là nhà tuyển dụng.
     */
    public record ConversationSummary(Long id, Long partnerId, String partnerName, String partnerDetail, Long partnerCompanyId,
                                      String topic, String lastMessage, boolean lastFromMe, Instant lastMessageAt,
                                      long unread, Instant createdAt) {
    }

    public record MessageView(Long id, boolean mine, String content, Instant sentAt) {
    }

    /** Mở (hoặc lấy lại) cuộc trò chuyện từ một đơn ứng tuyển. */
    public record OpenRequest(@NotNull(message = "Thiếu đơn ứng tuyển.") Long applicationId) {
    }

    public record SendRequest(
            @NotBlank(message = "Tin nhắn trống.") @Size(max = 2000, message = "Tin nhắn tối đa 2000 ký tự.")
            String content) {
    }

    public record UnreadCount(long count) {
    }
}
