package vn.viecsv.identity.dossier;

import jakarta.validation.Valid;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.LinkedHashSet;
import java.util.Set;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import vn.viecsv.identity.dossier.DossierDtos.DocView;
import vn.viecsv.identity.dossier.DossierDtos.DossierView;
import vn.viecsv.identity.dossier.DossierDtos.Info;

/**
 * Hồ sơ giấy tờ của sinh viên (chỉ tài khoản vai trò student gọi được, xem SecurityConfig).
 * Mọi API chỉ làm việc với dữ liệu của chính người gọi (mã lấy từ token), không có đường nào cho người khác xem.
 */
@RestController
@RequestMapping("/api/student/dossier")
public class DossierController {

    private final DossierService service;
    private final DossierExport export;

    public DossierController(DossierService service, DossierExport export) {
        this.service = service;
        this.export = export;
    }

    private static Long me(Jwt jwt) {
        return Long.valueOf(jwt.getSubject());
    }

    @GetMapping
    public DossierView view(@AuthenticationPrincipal Jwt jwt) {
        return service.view(me(jwt));
    }

    @PutMapping
    public DossierView save(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody Info info) {
        return service.saveInfo(me(jwt), info);
    }

    @PostMapping(value = "/documents", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public DocView upload(@AuthenticationPrincipal Jwt jwt, @RequestParam String kind,
                          @RequestParam(required = false) String title, @RequestParam(required = false) String issuer,
                          @RequestParam(required = false) Integer issuedYear, @RequestParam("file") MultipartFile file) {
        return service.add(me(jwt), kind, title, issuer, issuedYear, file);
    }

    @DeleteMapping("/documents/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        service.remove(me(jwt), id);
    }

    /** Xem lại file đã tải lên (ảnh hoặc PDF), không cho trình duyệt lưu bộ nhớ đệm. */
    @GetMapping("/documents/{id}/file")
    public ResponseEntity<Resource> file(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        DossierService.Loaded f = service.load(me(jwt), id);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(f.contentType()))
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.inline().filename(f.fileName(), StandardCharsets.UTF_8).build().toString())
                .header(HttpHeaders.CACHE_CONTROL, "private, no-store")
                .header("X-Content-Type-Options", "nosniff")
                .body(f.content());
    }

    /**
     * Xuất hồ sơ. parts: các phần đưa vào, cách nhau bằng dấu phẩy (resume, cv, degrees, id, health).
     * format: pdf (một file gộp), zip (mỗi giấy tờ một file), docx (chỉ sơ yếu lý lịch).
     */
    @GetMapping("/export")
    public ResponseEntity<byte[]> export(@AuthenticationPrincipal Jwt jwt, @RequestParam String parts,
                                         @RequestParam(defaultValue = "pdf") String format) {
        Set<String> chosen = new LinkedHashSet<>(Arrays.stream(parts.split(",")).map(String::trim)
                .filter(s -> !s.isEmpty()).toList());
        DossierExport.Export out = export.export(me(jwt), chosen, format);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(out.contentType()))
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename(out.fileName(), StandardCharsets.UTF_8).build().toString())
                .header(HttpHeaders.CACHE_CONTROL, "private, no-store")
                .body(out.bytes());
    }
}
