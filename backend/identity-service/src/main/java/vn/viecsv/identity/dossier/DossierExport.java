package vn.viecsv.identity.dossier;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.Set;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;
import javax.imageio.ImageIO;
import org.apache.pdfbox.io.IOUtils;
import org.apache.pdfbox.io.RandomAccessReadBuffer;
import org.apache.pdfbox.multipdf.PDFMergerUtility;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.viecsv.common.ApiException;
import vn.viecsv.common.storage.FileStorage;
import vn.viecsv.identity.cvbuilder.CvPdf;
import vn.viecsv.identity.dossier.DossierDtos.Info;
import vn.viecsv.identity.dossier.ResumeDocument.Row;
import vn.viecsv.identity.user.StudentProfile;
import vn.viecsv.identity.user.StudentProfileRepository;
import vn.viecsv.identity.user.UserRepository;

/**
 * Xuất hồ sơ giấy tờ do sinh viên tự bấm, ba cách:
 * - pdf: một file PDF gộp, lý lịch ở trang đầu, mỗi giấy tờ một hoặc vài trang sau;
 * - zip: một file nén, mỗi giấy tờ một file riêng (ảnh giữ nguyên bản gốc);
 * - docx: chỉ sơ yếu lý lịch, dạng Word để tự sửa.
 * Sinh viên chọn các phần đưa vào: resume (sơ yếu lý lịch), cv, degrees (văn bằng), id (CCCD), health (giấy khám).
 * Chỉ đọc dữ liệu của chính sinh viên gọi, không lưu gì thêm.
 */
@Service
public class DossierExport {

    public static final Set<String> PARTS = Set.of("resume", "cv", "degrees", "id", "health");
    public static final Set<String> FORMATS = Set.of("pdf", "zip", "docx");

    /** File trả về: nội dung, loại và tên gợi ý. */
    public record Export(byte[] bytes, String contentType, String fileName) {
    }

    /** Một mảnh của hồ sơ: một file PDF hoặc một ảnh. */
    record Piece(String name, String title, byte[] bytes, String contentType) {
        boolean pdf() {
            return DossierFiles.PDF.equals(contentType);
        }
    }

    private final StudentProfileRepository profiles;
    private final UserRepository users;
    private final StudentDossierRepository dossiers;
    private final StudentDocumentRepository documents;
    private final FileStorage storage;
    private final CvPdf pdf;

    public DossierExport(StudentProfileRepository profiles, UserRepository users, StudentDossierRepository dossiers,
                         StudentDocumentRepository documents, FileStorage storage, CvPdf pdf) {
        this.profiles = profiles;
        this.users = users;
        this.dossiers = dossiers;
        this.documents = documents;
        this.storage = storage;
        this.pdf = pdf;
    }

    @Transactional(readOnly = true)
    public Export export(Long studentId, Set<String> parts, String format) {
        if (!FORMATS.contains(format)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Định dạng xuất không hợp lệ.");
        }
        if (parts == null || parts.isEmpty() || !PARTS.containsAll(parts)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Hãy chọn ít nhất một phần để xuất.");
        }
        StudentProfile p = profiles.findById(studentId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy hồ sơ sinh viên."));
        Info info = dossiers.findById(studentId).map(StudentDossier::toInfo)
                .orElse(new Info(null, null, null, null, null, null, null, null, null));
        List<StudentDocument> docs = documents.findByStudentIdOrderByIdAsc(studentId);
        String base = DossierFiles.slug(p.getFullName());

        if ("docx".equals(format)) {
            if (!parts.contains("resume")) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Word chỉ xuất được sơ yếu lý lịch.");
            }
            return new Export(resume(p, info, docs, parts).docx(),
                    "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "so-yeu-ly-lich-" + base + ".docx");
        }

        List<Piece> pieces = pieces(p, info, docs, parts);
        if (pieces.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Các phần bạn chọn chưa có nội dung. Hãy tải giấy tờ lên trước.");
        }
        return "zip".equals(format)
                ? new Export(zip(pieces), "application/zip", "ho-so-" + base + ".zip")
                : new Export(mergePdf(pieces), DossierFiles.PDF, "ho-so-" + base + ".pdf");
    }

    // ---------------------------------------------------------------- các mảnh của hồ sơ

    private List<Piece> pieces(StudentProfile p, Info info, List<StudentDocument> docs, Set<String> parts) {
        List<Piece> out = new ArrayList<>();
        if (parts.contains("resume")) {
            out.add(new Piece("so-yeu-ly-lich.pdf", null, pdf.render(resume(p, info, docs, parts).html()), DossierFiles.PDF));
        }
        if (parts.contains("cv")) {
            if (p.getCvKey() == null) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Bạn chưa có CV để kèm vào hồ sơ.");
            }
            out.add(new Piece("cv.pdf", null, read(p.getCvKey()), DossierFiles.PDF));
        }
        if (parts.contains("degrees")) {
            int n = 0;
            for (StudentDocument d : docs) {
                if (StudentDocument.DEGREE.equals(d.getKind())) {
                    n++;
                    out.add(new Piece("van-bang-" + n + "." + DossierFiles.extension(d.getContentType()),
                            "Văn bằng, chứng chỉ: " + d.getTitle(), read(d.getFileKey()), d.getContentType()));
                }
            }
        }
        if (parts.contains("id")) {
            add(out, docs, StudentDocument.ID_FRONT, "cccd-mat-truoc", "Căn cước công dân, mặt trước");
            add(out, docs, StudentDocument.ID_BACK, "cccd-mat-sau", "Căn cước công dân, mặt sau");
        }
        if (parts.contains("health")) {
            add(out, docs, StudentDocument.HEALTH, "giay-kham-suc-khoe", "Giấy khám sức khỏe");
        }
        return out;
    }

    private void add(List<Piece> out, List<StudentDocument> docs, String kind, String name, String title) {
        docs.stream().filter(d -> kind.equals(d.getKind())).findFirst().ifPresent(d ->
                out.add(new Piece(name + "." + DossierFiles.extension(d.getContentType()), title, read(d.getFileKey()),
                        d.getContentType())));
    }

    private byte[] read(String key) {
        try (var in = storage.load(key).getInputStream()) {
            return in.readAllBytes();
        } catch (IOException | RuntimeException e) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Không đọc được một file trong hồ sơ, vui lòng thử lại.");
        }
    }

    // ---------------------------------------------------------------- sơ yếu lý lịch

    private ResumeDocument resume(StudentProfile p, Info info, List<StudentDocument> docs, Set<String> parts) {
        String email = users.findById(p.getUserId()).map(u -> u.getEmail()).orElse(null);
        ResumeDocument r = new ResumeDocument(p.getCity(), LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh")));
        DateTimeFormatter fmt = DateTimeFormatter.ofPattern("dd/MM/yyyy");
        String address = info.currentAddress() == null ? p.getCity()
                : (p.getCity() == null || info.currentAddress().contains(p.getCity()) ? info.currentAddress()
                : info.currentAddress() + ", " + p.getCity());
        r.add("I. THÔNG TIN CÁ NHÂN", List.of(
                new Row("Họ và tên", p.getFullName()),
                new Row("Ngày sinh", p.getDateOfBirth() == null ? null : p.getDateOfBirth().format(fmt)),
                new Row("Giới tính", genderLabel(info.gender())),
                new Row("Dân tộc", info.ethnicity()),
                new Row("Số CCCD", parts.contains("id") ? info.idNumber() : null),
                new Row("Số điện thoại", p.getPhone()),
                new Row("Email", email),
                new Row("Quê quán", info.hometown()),
                new Row("Nơi thường trú", info.permanentAddress()),
                new Row("Nơi ở hiện tại", address)));
        String time = p.getStudyYear() != null ? "Sinh viên năm " + p.getStudyYear()
                : p.getGraduationYear() != null ? "Tốt nghiệp năm " + p.getGraduationYear() : null;
        r.add("II. HỌC VẤN", List.of(new Row("Trường", p.getSchool()), new Row("Ngành học", p.getMajor()),
                new Row("Thời gian", time)));
        if (parts.contains("degrees")) {
            List<Row> rows = new ArrayList<>();
            for (StudentDocument d : docs) {
                if (StudentDocument.DEGREE.equals(d.getKind())) {
                    List<String> detail = new ArrayList<>();
                    if (d.getIssuer() != null) detail.add("Nơi cấp: " + d.getIssuer());
                    if (d.getIssuedYear() != null) detail.add("Năm cấp: " + d.getIssuedYear());
                    rows.add(new Row(d.getTitle(), detail.isEmpty() ? "Có bản sao đính kèm" : String.join(", ", detail)));
                }
            }
            r.add("III. VĂN BẰNG, CHỨNG CHỈ", rows);
        }
        r.add("IV. KỸ NĂNG", List.of(new Row("Kỹ năng", String.join(", ", p.getSkills().stream()
                .map(vn.viecsv.identity.user.Skill::getName).toList()))));
        r.add("V. GIỚI THIỆU BẢN THÂN", List.of(new Row(null, p.getBio())));
        r.add("VI. NGƯỜI LIÊN HỆ KHI CẦN", List.of(new Row("Họ và tên", info.emergencyName()),
                new Row("Số điện thoại", info.emergencyPhone())));
        if (parts.contains("health")) {
            r.add("VII. SỨC KHỎE", List.of(new Row("Ngày khám sức khỏe",
                    info.healthExamDate() == null ? null : info.healthExamDate().format(fmt))));
        }
        return r;
    }

    private static String genderLabel(String g) {
        return g == null ? null : switch (g) {
            case "male" -> "Nam";
            case "female" -> "Nữ";
            case "other" -> "Khác";
            default -> null;
        };
    }

    // ---------------------------------------------------------------- PDF gộp, file nén

    byte[] mergePdf(List<Piece> pieces) {
        List<byte[]> pdfs = new ArrayList<>();
        for (Piece piece : pieces) {
            pdfs.add(piece.pdf() ? piece.bytes() : pdf.render(imagePage(piece)));
        }
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            PDFMergerUtility merger = new PDFMergerUtility();
            merger.setDestinationStream(out);
            for (byte[] one : pdfs) {
                merger.addSource(new RandomAccessReadBuffer(one));
            }
            merger.mergeDocuments(IOUtils.createMemoryOnlyStreamCache());
            return out.toByteArray();
        } catch (IOException | RuntimeException e) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "Không ghép được file PDF. Có thể một file PDF bạn tải lên bị lỗi, hãy thử tải lại file đó hoặc xuất dạng file nén.");
        }
    }

    /** Một trang A4 chứa tiêu đề và ảnh giấy tờ, ảnh được co vừa trang. */
    private static String imagePage(Piece piece) {
        byte[] jpeg = ImageFix.normalize(piece.bytes());
        double w = 1;
        double h = 1;
        try {
            var img = ImageIO.read(new ByteArrayInputStream(jpeg));
            if (img != null) {
                w = img.getWidth();
                h = img.getHeight();
            }
        } catch (IOException ignored) {
            // Không đọc được kích thước thì để ảnh vuông, vẫn hiện được
        }
        // Khung chứa ảnh trong trang A4 sau lề: 182 x 240 mm
        double scale = Math.min(182.0 / w, 240.0 / h);
        String type = jpeg == piece.bytes() ? piece.contentType() : DossierFiles.JPEG;
        return "<html xmlns=\"http://www.w3.org/1999/xhtml\"><head><meta charset=\"UTF-8\"/><style>"
                + "@page{size:A4;margin:14mm}body{font-family:'Be Vietnam Pro',sans-serif;font-size:10pt}"
                + "h3{margin:0 0 6pt;font-size:11pt}</style></head><body><h3>" + ResumeDocument.esc(piece.title()) + "</h3>"
                + "<img src=\"data:" + type + ";base64," + Base64.getEncoder().encodeToString(jpeg) + "\" style=\"width:"
                + String.format(java.util.Locale.ROOT, "%.1f", w * scale) + "mm;height:"
                + String.format(java.util.Locale.ROOT, "%.1f", h * scale) + "mm\"/></body></html>";
    }

    private static byte[] zip(List<Piece> pieces) {
        try (ByteArrayOutputStream out = new ByteArrayOutputStream(); ZipOutputStream zip = new ZipOutputStream(out)) {
            int n = 0;
            for (Piece piece : pieces) {
                n++;
                zip.putNextEntry(new ZipEntry(String.format("%02d-%s", n, piece.name())));
                zip.write(piece.bytes());
                zip.closeEntry();
            }
            zip.finish();
            return out.toByteArray();
        } catch (IOException e) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Không tạo được file nén, vui lòng thử lại.");
        }
    }
}
