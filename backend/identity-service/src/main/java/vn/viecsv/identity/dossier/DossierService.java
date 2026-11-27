package vn.viecsv.identity.dossier;

import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;
import vn.viecsv.common.ApiException;
import vn.viecsv.common.storage.FileStorage;
import vn.viecsv.identity.dossier.DossierDtos.DocView;
import vn.viecsv.identity.dossier.DossierDtos.DossierView;
import vn.viecsv.identity.dossier.DossierDtos.Info;
import vn.viecsv.identity.user.StudentProfileRepository;

/**
 * Hồ sơ giấy tờ của sinh viên: lý lịch bổ sung, văn bằng (nhiều), CCCD hai mặt, giấy khám sức khỏe.
 *
 * Chỉ chính sinh viên đọc, ghi được: mọi truy vấn ở đây đều gắn với mã sinh viên lấy từ token. Nhà tuyển dụng chỉ
 * xem được qua quyền do sinh viên cấp (DossierShareService), quản trị viên không có đường xem.
 * File lưu trong kho riêng tư (S3, không có đường dẫn công khai).
 * Xóa file chỉ làm sau khi transaction lưu database thành công, để database không trỏ tới file đã mất.
 */
@Service
public class DossierService {

    /** Thư mục giấy tờ trong kho file; chỉ file ở đây mới được phép xóa. */
    static final String PREFIX = "identity/dossier/";

    /** Một file để trả về trình duyệt. */
    public record Loaded(Resource content, String contentType, String fileName) {
    }

    private final StudentProfileRepository profiles;
    private final StudentDossierRepository dossiers;
    private final StudentDocumentRepository documents;
    private final FileStorage storage;
    private final DossierShareRepository shares;

    public DossierService(StudentProfileRepository profiles, StudentDossierRepository dossiers,
                          StudentDocumentRepository documents, FileStorage storage, DossierShareRepository shares) {
        this.shares = shares;
        this.profiles = profiles;
        this.dossiers = dossiers;
        this.documents = documents;
        this.storage = storage;
    }

    @Transactional(readOnly = true)
    public DossierView view(Long studentId) {
        var profile = profile(studentId);
        Info info = dossiers.findById(studentId).map(StudentDossier::toInfo)
                .orElse(new Info(null, null, null, null, null, null, null, null, null));
        List<DocView> docs = documents.findByStudentIdOrderByIdAsc(studentId).stream().map(DocView::of).toList();
        return new DossierView(info, docs, profile.getCvKey() != null);
    }

    @Transactional
    public DossierView saveInfo(Long studentId, Info info) {
        profile(studentId);
        StudentDossier d = dossiers.findById(studentId).orElseGet(() -> new StudentDossier(studentId));
        d.update(info);
        dossiers.save(d);
        return view(studentId);
    }

    /**
     * Thêm một giấy tờ. CCCD (hai mặt) và giấy khám sức khỏe mỗi loại chỉ một file: tải lại thì thay file cũ.
     * Văn bằng thì thêm mới, tối đa 10, bắt buộc có tên.
     */
    @Transactional
    public DocView add(Long studentId, String kind, String title, String issuer, Integer issuedYear, MultipartFile file) {
        profile(studentId);
        if (!DossierFiles.isKind(kind)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Loại giấy tờ không hợp lệ.");
        }
        boolean degree = StudentDocument.DEGREE.equals(kind);
        String cleanTitle = clip(title, 150);
        if (degree) {
            if (cleanTitle == null) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Vui lòng nhập tên văn bằng hoặc chứng chỉ.");
            }
            if (issuedYear != null && (issuedYear < 1950 || issuedYear > 2100)) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Năm cấp không hợp lệ.");
            }
            if (documents.countByStudentIdAndKind(studentId, kind) >= DossierFiles.MAX_DEGREES) {
                throw new ApiException(HttpStatus.BAD_REQUEST,
                        "Tối đa " + DossierFiles.MAX_DEGREES + " văn bằng, chứng chỉ. Hãy xóa bớt trước khi thêm.");
            }
        }
        String type = sniff(file, kind);
        String key = PREFIX + studentId + "/" + UUID.randomUUID() + "." + DossierFiles.extension(type);
        try (InputStream in = file.getInputStream()) {
            storage.save(key, in);
        } catch (IOException e) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Không lưu được file, vui lòng thử lại.");
        }
        if (!degree) {
            documents.findByStudentIdAndKind(studentId, kind).ifPresent(old -> {
                documents.delete(old);
                documents.flush();
                deleteAfterCommit(old.getFileKey());
            });
        }
        StudentDocument saved = documents.save(new StudentDocument(studentId, kind, degree ? cleanTitle : null,
                degree ? clip(issuer, 150) : null, degree ? issuedYear : null, key,
                DossierFiles.cleanName(file.getOriginalFilename()), type, (int) file.getSize()));
        return DocView.of(saved);
    }

    @Transactional
    public void remove(Long studentId, Long documentId) {
        StudentDocument d = documents.findByIdAndStudentId(documentId, studentId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy giấy tờ."));
        documents.delete(d);
        deleteAfterCommit(d.getFileKey());
    }

    @Transactional(readOnly = true)
    public Loaded load(Long studentId, Long documentId) {
        StudentDocument d = documents.findByIdAndStudentId(documentId, studentId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy giấy tờ."));
        return new Loaded(storage.load(d.getFileKey()), d.getContentType(), d.getFileName());
    }

    /** Xóa tài khoản (cả hai vai trò): bỏ mọi quyền xem giấy tờ liên quan tới người này. */
    @Transactional
    public void forgetShares(Long userId) {
        shares.deleteByUser(userId);
    }

    /**
     * Xóa tài khoản: xóa mọi dòng giấy tờ và lý lịch bổ sung. Trả về các khóa file để người gọi xóa sau khi
     * transaction thành công (xem AccountDeletionService).
     */
    @Transactional
    public List<String> wipe(Long studentId) {
        List<StudentDocument> docs = documents.findByStudentIdOrderByIdAsc(studentId);
        List<String> keys = new ArrayList<>(docs.stream().map(StudentDocument::getFileKey).toList());
        documents.deleteAll(docs);
        dossiers.findById(studentId).ifPresent(dossiers::delete);
        return keys;
    }

    // ----------------------------------------------------------------

    /** Kiểm tra dung lượng và loại file (JPG, PNG; thêm PDF với văn bằng và giấy khám). Trả về loại file. */
    private static String sniff(MultipartFile file, String kind) {
        if (file == null || file.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Vui lòng chọn file.");
        }
        if (file.getSize() > DossierFiles.MAX_BYTES) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Mỗi file tối đa 5 MB.");
        }
        byte[] head = new byte[8];
        int read;
        try (InputStream in = file.getInputStream()) {
            read = in.readNBytes(head, 0, head.length);
        } catch (IOException e) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Không đọc được file.");
        }
        String type = DossierFiles.sniff(head, read);
        boolean pdfOk = DossierFiles.allowsPdf(kind);
        if (type == null || (DossierFiles.PDF.equals(type) && !pdfOk)) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    pdfOk ? "Chỉ nhận ảnh JPG, PNG hoặc file PDF." : "Chỉ nhận ảnh JPG hoặc PNG.");
        }
        return type;
    }

    private static String clip(String s, int max) {
        if (s == null || s.isBlank()) {
            return null;
        }
        String t = s.trim();
        return t.length() > max ? t.substring(0, max) : t;
    }

    private void deleteAfterCommit(String key) {
        if (key == null || !key.startsWith(PREFIX)) {
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                try {
                    storage.delete(key);
                } catch (RuntimeException ignored) {
                    // File không còn thì thôi, dữ liệu trong database đã đúng
                }
            }
        });
    }

    private vn.viecsv.identity.user.StudentProfile profile(Long studentId) {
        return profiles.findById(studentId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy hồ sơ sinh viên."));
    }
}
