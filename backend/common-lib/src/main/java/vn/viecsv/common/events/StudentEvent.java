package vn.viecsv.common.events;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/**
 * Toàn bộ hồ sơ hiện tại của một sinh viên (topic identity.student). Phát mỗi khi hồ sơ hoặc CV thay đổi.
 * Bên nhận ghi đè bản sao của mình (nhận trùng không gây sai).
 *
 * @param cvKey      khóa file CV trong kho lưu trữ dùng chung (null nếu chưa có CV)
 * @param searchable nhà tuyển dụng tìm thấy hồ sơ ở mục Tìm ứng viên: sinh viên bật và tài khoản đang hoạt động
 *                   (null ở sự kiện phát trước ngày 27/10/2026, coi như không)
 */
public record StudentEvent(Long userId, String email, String fullName, String phone, LocalDate dateOfBirth,
                           String school, String major, String city, Integer studyYear, String bio,
                           String cvKey, String cvFileName, Instant cvUploadedAt,
                           List<String> skills, List<Slot> availability, Boolean searchable,
                           String profileKind, Integer graduationYear) {

    /** Một ca rảnh: day 1 = Thứ Hai ... 7 = Chủ nhật; shift: morning, afternoon, evening, night. */
    public record Slot(int day, String shift) {
    }
}
