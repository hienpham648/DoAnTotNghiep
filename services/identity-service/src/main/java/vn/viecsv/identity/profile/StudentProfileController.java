package vn.viecsv.identity.profile;

import jakarta.validation.Valid;
import org.springframework.core.io.Resource;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import vn.viecsv.common.storage.FileDownload;
import vn.viecsv.identity.profile.ProfileDtos.ProfileResponse;
import vn.viecsv.identity.profile.ProfileDtos.ProfileUpdateRequest;
import vn.viecsv.identity.profile.ProfileDtos.SearchableRequest;

/**
 * Hồ sơ và CV của sinh viên (chỉ tài khoản vai trò student gọi được, xem SecurityConfig).
 * Các API khác của sinh viên (ứng tuyển, việc đã lưu, gợi ý...) nằm ở recruitment-service.
 */
@RestController
@RequestMapping("/api/student")
public class StudentProfileController {

    private final StudentProfileService service;
    private final CvService cvService;

    public StudentProfileController(StudentProfileService service, CvService cvService) {
        this.service = service;
        this.cvService = cvService;
    }

    private static Long me(Jwt jwt) {
        return Long.valueOf(jwt.getSubject());
    }

    @GetMapping("/profile")
    public ProfileResponse profile(@AuthenticationPrincipal Jwt jwt) {
        return service.profile(me(jwt));
    }

    @PutMapping("/profile")
    public ProfileResponse updateProfile(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody ProfileUpdateRequest req) {
        return service.updateProfile(me(jwt), req);
    }

    /** Bật / tắt "Cho phép nhà tuyển dụng tìm thấy hồ sơ". */
    @PutMapping("/profile/searchable")
    public ProfileResponse setSearchable(@AuthenticationPrincipal Jwt jwt, @RequestBody SearchableRequest req) {
        return service.setSearchable(me(jwt), req.searchable());
    }

    // ---------------------------------------------------------------- CV (PDF)

    @PostMapping(value = "/cv", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ProfileResponse uploadCv(@AuthenticationPrincipal Jwt jwt, @RequestParam("file") MultipartFile file) {
        cvService.upload(me(jwt), file);
        return service.profile(me(jwt)); // đọc lại hồ sơ trong transaction mới (kỹ năng, lịch rảnh tải lười)
    }

    @DeleteMapping("/cv")
    public ProfileResponse deleteCv(@AuthenticationPrincipal Jwt jwt) {
        cvService.remove(me(jwt));
        return service.profile(me(jwt));
    }

    @GetMapping("/cv")
    public ResponseEntity<Resource> viewCv(@AuthenticationPrincipal Jwt jwt) {
        ProfileResponse p = service.profile(me(jwt));
        return FileDownload.pdf(cvService.load(me(jwt)), p.cvFileName());
    }
}
