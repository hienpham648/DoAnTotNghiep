package vn.viecsv.recruitment.pick;

import jakarta.validation.constraints.NotNull;
import java.time.Instant;

public final class PickDtos {

    private PickDtos() {
    }

    public record PickRequest(@NotNull(message = "Thiếu tin tìm việc.") Long postId) {
    }

    /** conversationId: cuộc trò chuyện với sinh viên này (null khi dịch vụ nhắn tin tạm thời không trả lời). */
    public record PickView(Long id, Long studentId, String studentName, String school, String major, Long postId, String postTitle,
                           boolean postOpen, Instant pickedAt, Long conversationId,
                           Double rating, long reviewCount) {
    }

    /**
     * Nhà tuyển dụng đã chốt sinh viên của tin này chưa (để hiện nút "Chốt ứng viên" hay "Nhắn tin"),
     * và doanh nghiệp đã được xác minh chưa (chưa xác minh thì chưa được chốt).
     */
    public record PickStatus(boolean picked, Long conversationId, boolean companyVerified) {
    }
}
