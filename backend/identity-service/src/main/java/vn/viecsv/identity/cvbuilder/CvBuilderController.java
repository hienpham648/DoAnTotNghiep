package vn.viecsv.identity.cvbuilder;

import java.nio.charset.StandardCharsets;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.viecsv.identity.cvbuilder.CvBuilderService.Draft;
import vn.viecsv.identity.profile.ProfileDtos.ProfileResponse;

/**
 * Tạo CV trực tuyến (chỉ sinh viên, xem SecurityConfig: /api/student/**).
 * GET / PUT: bản nháp; POST /preview: HTML xem trước; POST /pdf: tải PDF; POST /use: đặt làm CV hiện tại.
 */
@RestController
@RequestMapping("/api/student/cv-builder")
public class CvBuilderController {

    private final CvBuilderService service;

    public CvBuilderController(CvBuilderService service) {
        this.service = service;
    }

    private static Long me(Jwt jwt) {
        return Long.valueOf(jwt.getSubject());
    }

    @GetMapping
    public Draft draft(@AuthenticationPrincipal Jwt jwt) {
        return service.draft(me(jwt));
    }

    @PutMapping
    public Draft save(@AuthenticationPrincipal Jwt jwt, @RequestBody CvContent content) {
        return service.save(me(jwt), content);
    }

    @PostMapping(value = "/preview", produces = MediaType.TEXT_HTML_VALUE)
    public ResponseEntity<String> preview(@AuthenticationPrincipal Jwt jwt, @RequestBody CvContent content) {
        return ResponseEntity.ok().contentType(new MediaType(MediaType.TEXT_HTML, StandardCharsets.UTF_8))
                .body(service.preview(me(jwt), content));
    }

    @PostMapping(value = "/pdf", produces = MediaType.APPLICATION_PDF_VALUE)
    public ResponseEntity<byte[]> pdf(@AuthenticationPrincipal Jwt jwt, @RequestBody CvContent content) {
        byte[] file = service.pdf(me(jwt), content);
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment()
                        .filename(CvBuilderService.fileName(content.clean()), StandardCharsets.UTF_8).build().toString())
                .body(file);
    }

    @PostMapping("/use")
    public ProfileResponse use(@AuthenticationPrincipal Jwt jwt, @RequestBody CvContent content) {
        return service.use(me(jwt), content);
    }
}
