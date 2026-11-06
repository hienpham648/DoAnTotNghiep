package vn.viecsv.identity.cvbuilder;

import java.io.IOException;
import java.io.InputStream;
import java.time.Instant;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.viecsv.identity.cvbuilder.CvContent.Item;
import vn.viecsv.identity.profile.AvatarService;
import vn.viecsv.identity.profile.CvService;
import vn.viecsv.identity.profile.ProfileDtos.ProfileResponse;
import vn.viecsv.identity.profile.StudentProfileService;

/**
 * Tạo CV trực tuyến: sinh viên soạn CV trên web (điền sẵn từ hồ sơ), chọn một trong ba mẫu, xem trước, rồi xuất PDF
 * để tải về hoặc đặt làm CV hiện tại (ứng tuyển tự gửi kèm, như CV tải lên). Nội dung lưu thành bản nháp để sửa tiếp.
 */
@Service
public class CvBuilderService {

    /**
     * @param content    nội dung CV
     * @param savedAt    lúc lưu bản nháp; null là chưa lưu lần nào (nội dung đang điền sẵn từ hồ sơ)
     */
    public record Draft(CvContent content, Instant savedAt) {
    }

    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    private final CvDrafts drafts;
    private final CvPdf pdf;
    private final StudentProfileService profiles;
    private final CvService cvService;
    private final AvatarService avatars;

    public CvBuilderService(CvDrafts drafts, CvPdf pdf, StudentProfileService profiles, CvService cvService,
                            AvatarService avatars) {
        this.drafts = drafts;
        this.pdf = pdf;
        this.profiles = profiles;
        this.cvService = cvService;
        this.avatars = avatars;
    }

    /** Bản nháp đã lưu; chưa có thì điền sẵn từ hồ sơ (họ tên, liên hệ, trường, ngành, kỹ năng, giới thiệu). */
    @Transactional(readOnly = true)
    public Draft draft(Long studentId) {
        CvDrafts.Stored stored = drafts.find(studentId);
        if (stored != null) {
            return new Draft(stored.content().clean(), stored.savedAt());
        }
        return new Draft(fromProfile(profiles.profile(studentId)), null);
    }

    @Transactional
    public Draft save(Long studentId, CvContent content) {
        CvContent clean = content.clean();
        return new Draft(clean, drafts.save(studentId, clean));
    }

    /** HTML xem trước (không lưu). */
    @Transactional(readOnly = true)
    public String preview(Long studentId, CvContent content) {
        CvContent clean = content.clean();
        return CvTemplates.render(clean, photo(studentId, clean), true);
    }

    /** File PDF để tải về; đồng thời lưu bản nháp. */
    @Transactional
    public byte[] pdf(Long studentId, CvContent content) {
        CvContent clean = content.clean();
        drafts.save(studentId, clean);
        return pdf.render(CvTemplates.render(clean, photo(studentId, clean), false));
    }

    /** Lưu bản nháp, tạo PDF và đặt làm CV hiện tại của sinh viên (thay CV cũ). */
    @Transactional
    public ProfileResponse use(Long studentId, CvContent content) {
        CvContent clean = content.clean();
        drafts.save(studentId, clean);
        byte[] file = pdf.render(CvTemplates.render(clean, photo(studentId, clean), false));
        cvService.saveGenerated(studentId, file, fileName(clean));
        return profiles.profile(studentId);
    }

    /** Tên file: "CV - Họ và tên.pdf". */
    public static String fileName(CvContent cv) {
        return "CV - " + (cv.fullName() == null ? "ViecSV" : cv.fullName()) + ".pdf";
    }

    // ----------------------------------------------------------------

    private static CvContent fromProfile(ProfileResponse p) {
        List<Item> education = new ArrayList<>();
        if (p.school() != null || p.major() != null) {
            education.add(new Item(p.school(), p.major() == null ? null : "Ngành " + p.major(),
                    p.studyYear() == null ? null : "Sinh viên năm " + p.studyYear(), null));
        }
        return new CvContent("classic", p.fullName(), null, p.phone(), p.email(), p.city(),
                p.dateOfBirth() == null ? null : DATE.format(p.dateOfBirth()), p.bio(),
                education, List.of(), List.of(), List.of(), p.skills()).clean();
    }

    /**
     * Ảnh đại diện dạng data URI cho mẫu có ảnh. Chỉ nhận JPEG, PNG (thư viện PDF không đọc được WebP);
     * ảnh khác thì mẫu hiện chữ cái đầu của tên.
     */
    private String photo(Long studentId, CvContent cv) {
        if (!"photo".equals(cv.template())) {
            return null;
        }
        try {
            AvatarService.Image img = avatars.load(studentId);
            MediaType type = img.type();
            if (!MediaType.IMAGE_JPEG.isCompatibleWith(type) && !MediaType.IMAGE_PNG.isCompatibleWith(type)) {
                return null;
            }
            try (InputStream in = img.content().getInputStream()) {
                return "data:" + type.getType() + "/" + type.getSubtype() + ";base64,"
                        + Base64.getEncoder().encodeToString(in.readAllBytes());
            }
        } catch (IOException | RuntimeException e) {
            return null;
        }
    }
}
