package vn.viecsv.identity.dossier;

import java.nio.charset.StandardCharsets;
import java.util.List;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import vn.viecsv.identity.dossier.DossierDtos.PartsRequest;
import vn.viecsv.identity.dossier.DossierDtos.ShareView;
import vn.viecsv.identity.dossier.DossierDtos.SharedDossier;

/**
 * Chia sẻ hồ sơ giấy tờ (xem DossierShareService). Phân quyền theo đường dẫn (SecurityConfig):
 * /api/employer/** chỉ nhà tuyển dụng, /api/student/** chỉ sinh viên. Mã của người gọi luôn lấy từ token.
 */
@RestController
public class DossierShareController {

    private static final String EMPLOYER = "/api/employer/dossier-shares/{studentId}";
    private static final String STUDENT = "/api/student/dossier-shares/{companyId}";

    private final DossierShareService service;

    public DossierShareController(DossierShareService service) {
        this.service = service;
    }

    private static Long me(Jwt jwt) {
        return Long.valueOf(jwt.getSubject());
    }

    // ---------------------------------------------------------------- nhà tuyển dụng

    @GetMapping(EMPLOYER)
    public ShareView employerState(@AuthenticationPrincipal Jwt jwt, @PathVariable Long studentId) {
        return service.forEmployer(me(jwt), studentId);
    }

    @PostMapping(EMPLOYER)
    public ShareView request(@AuthenticationPrincipal Jwt jwt, @PathVariable Long studentId, @RequestBody PartsRequest req) {
        return service.request(me(jwt), studentId, req.parts());
    }

    @GetMapping(EMPLOYER + "/content")
    public ResponseEntity<SharedDossier> content(@AuthenticationPrincipal Jwt jwt, @PathVariable Long studentId) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.content(me(jwt), studentId));
    }

    @GetMapping(EMPLOYER + "/documents/{documentId}/file")
    public ResponseEntity<Resource> file(@AuthenticationPrincipal Jwt jwt, @PathVariable Long studentId,
                                         @PathVariable Long documentId) {
        DossierService.Loaded f = service.file(me(jwt), studentId, documentId);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(f.contentType()))
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.inline().filename(f.fileName(), StandardCharsets.UTF_8).build().toString())
                .header(HttpHeaders.CACHE_CONTROL, "private, no-store")
                .header("X-Content-Type-Options", "nosniff")
                .body(f.content());
    }

    // ---------------------------------------------------------------- sinh viên

    @GetMapping(STUDENT)
    public ShareView studentState(@AuthenticationPrincipal Jwt jwt, @PathVariable Long companyId) {
        return service.forStudent(me(jwt), companyId);
    }

    @PostMapping(STUDENT + "/grant")
    public ShareView grant(@AuthenticationPrincipal Jwt jwt, @PathVariable Long companyId, @RequestBody PartsRequest req) {
        List<String> parts = req.parts();
        return service.grant(me(jwt), companyId, parts);
    }

    @PostMapping(STUDENT + "/decline")
    public ShareView decline(@AuthenticationPrincipal Jwt jwt, @PathVariable Long companyId) {
        return service.decline(me(jwt), companyId);
    }

    @PostMapping(STUDENT + "/revoke")
    public ShareView revoke(@AuthenticationPrincipal Jwt jwt, @PathVariable Long companyId) {
        return service.revoke(me(jwt), companyId);
    }
}
