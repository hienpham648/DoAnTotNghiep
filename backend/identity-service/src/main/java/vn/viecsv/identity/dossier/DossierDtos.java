package vn.viecsv.identity.dossier;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import vn.viecsv.identity.profile.ValidPhone;

/**
 * Dữ liệu vào, ra của hồ sơ giấy tờ sinh viên (xem StudentDossier, StudentDocument).
 */
public final class DossierDtos {

    private DossierDtos() {
    }

    /** Lý lịch bổ sung. Ô nào cũng không bắt buộc. */
    public record Info(
            @Pattern(regexp = "^$|^(male|female)$", message = "Giới tính không hợp lệ.")
            String gender,
            @Size(max = 50, message = "Dân tộc tối đa 50 ký tự.")
            String ethnicity,
            @Size(max = 200, message = "Quê quán tối đa 200 ký tự.")
            String hometown,
            @Size(max = 250, message = "Nơi ở hiện tại tối đa 250 ký tự.")
            String currentAddress,
            @Size(max = 250, message = "Nơi thường trú tối đa 250 ký tự.")
            String permanentAddress,
            @Pattern(regexp = "^$|^\\d{9}$|^\\d{12}$", message = "Số CCCD gồm 12 chữ số (CMND cũ gồm 9 chữ số).")
            String idNumber,
            @Size(max = 100, message = "Tên người liên hệ tối đa 100 ký tự.")
            String emergencyName,
            @Size(max = 20, message = "Số điện thoại người liên hệ tối đa 20 ký tự.")
            @ValidPhone
            String emergencyPhone,
            @PastOrPresent(message = "Ngày khám sức khỏe không được ở tương lai.")
            LocalDate healthExamDate) {
    }

    public record DocView(Long id, String kind, String title, String issuer, Integer issuedYear, String fileName,
                          String contentType, int sizeBytes, Instant createdAt) {
        static DocView of(StudentDocument d) {
            return new DocView(d.getId(), d.getKind(), d.getTitle(), d.getIssuer(), d.getIssuedYear(), d.getFileName(),
                    d.getContentType(), d.getSizeBytes(), d.getCreatedAt());
        }
    }

    /** Các phần giấy tờ chọn để yêu cầu hoặc đồng ý cho xem: resume, degrees, id, health. */
    public record PartsRequest(List<String> parts) {
    }

    /**
     * Quyền xem giấy tờ giữa một sinh viên và một nhà tuyển dụng.
     *
     * @param status     none, requested, granted, declined, revoked hoặc expired
     * @param available  phần sinh viên đang có nội dung (chỉ trả cho chính sinh viên)
     * @param viewedAt   lần đầu nhà tuyển dụng mở xem
     * @param canRequest nhà tuyển dụng gửi yêu cầu mới được (đang nhận sinh viên và chưa có yêu cầu, quyền nào đang mở)
     */
    public record ShareView(String status, List<String> requested, List<String> granted, List<String> available,
                            Instant expiresAt, Instant viewedAt, boolean canRequest) {
    }

    /** Thông tin nhà tuyển dụng được xem; ô thuộc phần không được cho phép thì null. */
    public record SharedInfo(LocalDate dateOfBirth, String phone, String email, String gender, String ethnicity,
                             String hometown, String currentAddress, String permanentAddress, String emergencyName,
                             String emergencyPhone, String idNumber, LocalDate healthExamDate) {
    }

    public record SharedDossier(String studentName, List<String> parts, SharedInfo info, List<DocView> documents,
                                Instant expiresAt) {
    }

    /** Toàn bộ hồ sơ giấy tờ của sinh viên đang đăng nhập. hasCv: đã có CV để kèm khi xuất. */
    public record DossierView(Info info, List<DocView> documents, boolean hasCv) {
    }
}
