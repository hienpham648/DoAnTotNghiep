package vn.viecsv.identity.dossier;

import java.time.Instant;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.viecsv.common.ApiException;
import vn.viecsv.common.storage.FileStorage;
import vn.viecsv.identity.dossier.DossierDtos.DocView;
import vn.viecsv.identity.dossier.DossierDtos.ShareView;
import vn.viecsv.identity.dossier.DossierDtos.SharedDossier;
import vn.viecsv.identity.dossier.DossierDtos.SharedInfo;
import vn.viecsv.identity.events.Notifications;
import vn.viecsv.identity.user.CompanyRepository;
import vn.viecsv.identity.user.StudentProfile;
import vn.viecsv.identity.user.StudentProfileRepository;
import vn.viecsv.identity.user.UserRepository;

/**
 * Chia sẻ hồ sơ giấy tờ cho nhà tuyển dụng.
 *
 * - Chỉ nhà tuyển dụng đang nhận sinh viên vào làm (đơn được nhận, công việc chưa hoàn thành) mới gửi yêu cầu và xem
 *   được, để tin lừa đảo không gom được giấy tờ của người mới ứng tuyển.
 * - Sinh viên chọn phần cho xem hoặc từ chối. Quyền xem hết hạn sau 7 ngày, thu hồi được bất cứ lúc nào.
 * - Đang cho xem: phần đã xin mà chưa cho (ví dụ lúc đó chưa tải lên) thì sinh viên cho xem thêm được, thời hạn tính
 *   lại 7 ngày. Nhà tuyển dụng xin thêm phần chưa xin được. Từ chối phần thêm không làm mất quyền đang có.
 * - Nhà tuyển dụng chỉ đọc đúng những phần được cho phép. Quản trị viên không có đường xem.
 * - Không gửi file đính kèm vào tin nhắn: file đã gửi đi thì không thu hồi được.
 */
@Service
public class DossierShareService {

    private final DossierShareRepository shares;
    private final StudentDossierRepository dossiers;
    private final StudentDocumentRepository documents;
    private final StudentProfileRepository students;
    private final CompanyRepository companies;
    private final UserRepository users;
    private final HiringClient hiring;
    private final Notifications notifications;
    private final FileStorage storage;

    public DossierShareService(DossierShareRepository shares, StudentDossierRepository dossiers,
                               StudentDocumentRepository documents, StudentProfileRepository students,
                               CompanyRepository companies, UserRepository users, HiringClient hiring,
                               Notifications notifications, FileStorage storage) {
        this.shares = shares;
        this.dossiers = dossiers;
        this.documents = documents;
        this.students = students;
        this.companies = companies;
        this.users = users;
        this.hiring = hiring;
        this.notifications = notifications;
        this.storage = storage;
    }

    // ---------------------------------------------------------------- nhà tuyển dụng

    @Transactional(readOnly = true)
    public ShareView forEmployer(Long companyId, Long studentId) {
        DossierShare s = shares.findByStudentIdAndCompanyId(studentId, companyId).orElse(null);
        boolean hired = hiring.isHired(companyId, studentId);
        String status = s == null ? "none" : s.effectiveStatus(Instant.now());
        // Hết được nhận (công việc đã xong) thì quyền đang có cũng không còn dùng được
        if (!hired && ("requested".equals(status) || "granted".equals(status))) {
            status = "expired";
        }
        // Đang xem được thì chỉ còn gửi yêu cầu cho những phần chưa từng xin
        boolean canRequest = hired && !"requested".equals(status)
                && (!"granted".equals(status) || s.requested().size() < DossierShare.PARTS.size());
        return view(s, status, canRequest, List.of());
    }

    @Transactional
    public ShareView request(Long companyId, Long studentId, List<String> parts) {
        Set<String> chosen = clean(parts);
        requireHired(companyId, studentId);
        student(studentId);
        DossierShare s = shares.findByStudentIdAndCompanyId(studentId, companyId)
                .orElseGet(() -> new DossierShare(studentId, companyId));
        Instant now = Instant.now();
        String status = s.getRequestedAt() == null ? "none" : s.effectiveStatus(now);
        if ("requested".equals(status)) {
            throw new ApiException(HttpStatus.CONFLICT, "Bạn đã gửi yêu cầu, đang chờ sinh viên trả lời.", "SHARE_PENDING");
        }
        boolean more = "granted".equals(status);
        if (more) {
            Set<String> extra = new LinkedHashSet<>(chosen);
            extra.removeAll(s.granted());
            if (extra.isEmpty()) {
                throw new ApiException(HttpStatus.CONFLICT, "Bạn đang được xem các phần này rồi.", "SHARE_ACTIVE");
            }
            if (s.requested().containsAll(extra)) {
                throw new ApiException(HttpStatus.CONFLICT, "Bạn đã yêu cầu các phần này, đang chờ sinh viên cho xem thêm.",
                        "SHARE_PENDING");
            }
            s.requestMore(extra, now);
        } else {
            s.request(chosen, now);
        }
        shares.save(s);
        notifications.notify("DossierRequested", studentId, "dossier_requested",
                more ? "Nhà tuyển dụng muốn xem thêm giấy tờ" : "Nhà tuyển dụng muốn xem hồ sơ giấy tờ",
                companyName(companyId) + (more ? " đề nghị xem thêm giấy tờ của bạn." : " đề nghị xem giấy tờ của bạn.")
                        + " Mở cuộc trò chuyện với họ để đồng ý hoặc từ chối.",
                "/student/messages");
        return view(s, more ? "granted" : "requested", false, List.of());
    }

    /** Những gì nhà tuyển dụng đang được xem. Lần xem đầu được ghi lại để sinh viên biết. */
    @Transactional
    public SharedDossier content(Long companyId, Long studentId) {
        DossierShare s = activeShare(companyId, studentId);
        StudentProfile p = student(studentId);
        List<String> parts = s.granted();
        StudentDossier d = dossiers.findById(studentId).orElse(null);
        DossierDtos.Info info = d == null ? null : d.toInfo();
        boolean resume = parts.contains("resume");
        String idNumber = parts.contains("id") && info != null ? info.idNumber() : null;
        LocalDate exam = parts.contains("health") && info != null ? info.healthExamDate() : null;
        String email = users.findById(studentId).map(u -> u.getEmail()).orElse(null);
        SharedInfo shared = new SharedInfo(
                resume ? p.getDateOfBirth() : null, resume ? p.getPhone() : null, resume ? email : null,
                resume && info != null ? info.gender() : null, resume && info != null ? info.ethnicity() : null,
                resume && info != null ? info.hometown() : null, resume && info != null ? info.currentAddress() : null,
                resume && info != null ? info.permanentAddress() : null,
                resume && info != null ? info.emergencyName() : null,
                resume && info != null ? info.emergencyPhone() : null, idNumber, exam);
        List<DocView> docs = documents.findByStudentIdOrderByIdAsc(studentId).stream()
                .filter(x -> parts.contains(partOf(x.getKind())))
                // Xếp theo phần (văn bằng, CCCD, giấy khám), CCCD thì mặt trước đứng trước
                .sorted(Comparator.<StudentDocument>comparingInt(x -> DossierShare.PARTS.indexOf(partOf(x.getKind())))
                        .thenComparing(x -> "id_back".equals(x.getKind())))
                .map(DocView::of).toList();
        s.viewed(Instant.now());
        return new SharedDossier(p.getFullName(), parts, shared, docs, s.getExpiresAt());
    }

    /** Một file giấy tờ nằm trong phần được cho xem. */
    @Transactional
    public DossierService.Loaded file(Long companyId, Long studentId, Long documentId) {
        DossierShare s = activeShare(companyId, studentId);
        StudentDocument d = documents.findByIdAndStudentId(documentId, studentId)
                .filter(x -> s.granted().contains(partOf(x.getKind())))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy giấy tờ."));
        s.viewed(Instant.now());
        return new DossierService.Loaded(storage.load(d.getFileKey()), d.getContentType(), d.getFileName());
    }

    // ---------------------------------------------------------------- sinh viên

    @Transactional(readOnly = true)
    public ShareView forStudent(Long studentId, Long companyId) {
        DossierShare s = shares.findByStudentIdAndCompanyId(studentId, companyId).orElse(null);
        String status = s == null ? "none" : s.effectiveStatus(Instant.now());
        return view(s, status, false, available(studentId));
    }

    @Transactional
    public ShareView grant(Long studentId, Long companyId, List<String> parts) {
        DossierShare s = waiting(studentId, companyId);
        boolean more = "granted".equals(s.effectiveStatus(Instant.now()));
        Set<String> chosen = clean(parts);
        if (!(more ? s.pending() : s.requested()).containsAll(chosen)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Chỉ chia sẻ được những phần nhà tuyển dụng đã yêu cầu.");
        }
        if (!available(studentId).containsAll(chosen)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Có phần bạn chưa có nội dung. Hãy thêm ở mục Hồ sơ giấy tờ trước.");
        }
        if (!hiring.isHired(companyId, studentId)) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "Chỉ chia sẻ được khi bạn đang được nhà tuyển dụng này nhận vào làm.", "NOT_HIRED");
        }
        if (more) {
            s.grantMore(chosen, Instant.now());
        } else {
            s.grant(chosen, Instant.now());
        }
        notifyCompany(companyId, studentId, "dossier_granted",
                more ? "Sinh viên đã cho xem thêm giấy tờ" : "Sinh viên đã đồng ý cho xem hồ sơ giấy tờ",
                " đã đồng ý. Quyền xem hết hạn sau 7 ngày.");
        return view(s, "granted", false, available(studentId));
    }

    @Transactional
    public ShareView decline(Long studentId, Long companyId) {
        DossierShare s = waiting(studentId, companyId);
        if ("granted".equals(s.effectiveStatus(Instant.now()))) {
            s.declineMore(Instant.now());
            notifyCompany(companyId, studentId, "dossier_declined", "Sinh viên không chia sẻ thêm giấy tờ",
                    " chỉ chia sẻ các phần bạn đang xem được.");
            return view(s, "granted", false, available(studentId));
        }
        s.decline(Instant.now());
        notifyCompany(companyId, studentId, "dossier_declined", "Sinh viên chưa đồng ý cho xem hồ sơ giấy tờ",
                " đã từ chối yêu cầu xem giấy tờ.");
        return view(s, "declined", false, available(studentId));
    }

    @Transactional
    public ShareView revoke(Long studentId, Long companyId) {
        Instant now = Instant.now();
        DossierShare s = shares.findByStudentIdAndCompanyId(studentId, companyId)
                .filter(x -> "granted".equals(x.effectiveStatus(now)))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không có quyền xem nào đang mở để thu hồi."));
        s.revoke(now);
        notifyCompany(companyId, studentId, "dossier_revoked", "Sinh viên đã thu hồi quyền xem giấy tờ",
                " đã thu hồi quyền xem hồ sơ giấy tờ.");
        return view(s, "revoked", false, available(studentId));
    }

    // ----------------------------------------------------------------

    /** Loại giấy tờ thuộc phần nào. */
    static String partOf(String kind) {
        return switch (kind) {
            case StudentDocument.DEGREE -> "degrees";
            case "id_front", "id_back" -> "id";
            case "health" -> "health";
            default -> "";
        };
    }

    /** Danh sách phần hợp lệ, không rỗng. */
    static Set<String> clean(List<String> parts) {
        Set<String> chosen = new LinkedHashSet<>(parts == null ? List.of() : parts);
        if (chosen.isEmpty() || !DossierShare.PARTS.containsAll(chosen)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Hãy chọn ít nhất một loại giấy tờ.");
        }
        return chosen;
    }

    /** Phần sinh viên đang có nội dung. Sơ yếu lý lịch lúc nào cũng có (lấy từ hồ sơ). */
    private List<String> available(Long studentId) {
        Set<String> has = new LinkedHashSet<>();
        has.add("resume");
        documents.findByStudentIdOrderByIdAsc(studentId).forEach(d -> has.add(partOf(d.getKind())));
        dossiers.findById(studentId).map(StudentDossier::toInfo).ifPresent(i -> {
            if (i.idNumber() != null) {
                has.add("id");
            }
            if (i.healthExamDate() != null) {
                has.add("health");
            }
        });
        return DossierShare.PARTS.stream().filter(has::contains).toList();
    }

    private DossierShare activeShare(Long companyId, Long studentId) {
        Instant now = Instant.now();
        DossierShare s = shares.findByStudentIdAndCompanyId(studentId, companyId)
                .filter(x -> "granted".equals(x.effectiveStatus(now)))
                .orElseThrow(() -> new ApiException(HttpStatus.FORBIDDEN,
                        "Bạn chưa được phép xem giấy tờ của sinh viên này, hoặc quyền xem đã hết hạn.", "SHARE_NOT_ACTIVE"));
        requireHired(companyId, studentId);
        return s;
    }

    /** Lần chia sẻ đang chờ sinh viên trả lời: yêu cầu mới, hoặc đang cho xem mà còn phần được xin thêm. */
    private DossierShare waiting(Long studentId, Long companyId) {
        return shares.findByStudentIdAndCompanyId(studentId, companyId)
                .filter(x -> {
                    String status = x.effectiveStatus(Instant.now());
                    return "requested".equals(status) || "granted".equals(status) && !x.pending().isEmpty();
                })
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không có yêu cầu nào đang chờ bạn trả lời."));
    }

    private void requireHired(Long companyId, Long studentId) {
        if (!hiring.isHired(companyId, studentId)) {
            throw new ApiException(HttpStatus.FORBIDDEN,
                    "Chỉ xem được giấy tờ của sinh viên bạn đang nhận vào làm.", "NOT_HIRED");
        }
    }

    private StudentProfile student(Long studentId) {
        return students.findById(studentId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy hồ sơ sinh viên."));
    }

    private String companyName(Long companyId) {
        return companies.findById(companyId).map(c -> c.getCompanyName()).orElse("Nhà tuyển dụng");
    }

    private void notifyCompany(Long companyId, Long studentId, String type, String title, String after) {
        String name = students.findById(studentId).map(StudentProfile::getFullName).orElse("Sinh viên");
        notifications.notify("DossierShare", companyId, type, title, name + after, "/employer/messages");
    }

    private static ShareView view(DossierShare s, String status, boolean canRequest, List<String> available) {
        if (s == null) {
            return new ShareView(status, List.of(), List.of(), available, null, null, canRequest);
        }
        return new ShareView(status, s.requested(), s.granted(), available, s.getExpiresAt(), s.getViewedAt(), canRequest);
    }
}
