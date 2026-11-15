package vn.viecsv.recruitment.candidate;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public final class CandidateDtos {

    private CandidateDtos() {
    }

    /**
     * Một sinh viên trong danh sách Tìm ứng viên (chưa có số điện thoại, email: mở hồ sơ chi tiết mới thấy).
     *
     * @param shifts   ca sinh viên muốn làm (chọn ở "Tùy chỉnh gợi ý" của sinh viên)
     * @param score    mức phù hợp 0–100 với tin đang chọn (null khi không chọn tin)
     * @param applied  sinh viên đã ứng tuyển tin đang chọn
     * @param viewedAt lần gần nhất nhà tuyển dụng này mở hồ sơ chi tiết (null là chưa mở)
     */
    public record Card(Long studentId, String fullName, String school, String major, Integer studyYear, String city,
                       List<String> skills, List<String> shifts, boolean hasCv, Double rating, long reviewCount,
                       Integer score, List<String> reasons, boolean applied, Instant viewedAt,
                       boolean schoolVerified, String profileKind, Integer graduationYear) {
    }

    /**
     * @param ai        mức phù hợp đang được Gemini so theo nghĩa (false: so bằng bảng từ khóa hoặc không chọn tin)
     * @param viewsLeft số hồ sơ mới còn được mở hôm nay
     * @param passUntil hạn của gói mở khóa xem không giới hạn (null là không có gói còn hạn)
     */
    public record SearchResult(List<Card> items, long total, boolean ai, int viewsLeft, Instant passUntil) {
    }

    /** Hồ sơ chi tiết: đủ thông tin như trang Ứng viên, kèm các lời mời nhà tuyển dụng này đã gửi. */
    public record Detail(Long studentId, String fullName, String email, String phone, String school, String major,
                         Integer studyYear, String city, LocalDate dateOfBirth, String bio, List<String> skills,
                         List<String> shifts, String cvFileName, Double rating, long reviewCount,
                         List<Invite> invites, List<Long> appliedJobIds, int viewsLeft, Instant passUntil,
                         boolean schoolVerified, String profileKind, Integer graduationYear) {
    }

    public record Invite(Long jobId, String jobTitle, Instant invitedAt) {
    }

    public record InviteRequest(Long jobId) {
    }
}
