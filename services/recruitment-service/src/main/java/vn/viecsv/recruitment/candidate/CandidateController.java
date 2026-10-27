package vn.viecsv.recruitment.candidate;

import org.springframework.core.io.Resource;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vn.viecsv.common.storage.FileDownload;
import vn.viecsv.common.storage.FileStorage;
import vn.viecsv.recruitment.candidate.CandidateDtos.Detail;
import vn.viecsv.recruitment.candidate.CandidateDtos.InviteRequest;
import vn.viecsv.recruitment.candidate.CandidateDtos.SearchResult;
import vn.viecsv.recruitment.user.StudentProfile;

/** Tìm ứng viên của nhà tuyển dụng (chỉ vai trò employer gọi được, xem SecurityConfig; phải đã xác minh). */
@RestController
@RequestMapping("/api/employer/candidates")
public class CandidateController {

    private final CandidateService service;
    private final FileStorage storage;

    public CandidateController(CandidateService service, FileStorage storage) {
        this.service = service;
        this.storage = storage;
    }

    private static Long me(Jwt jwt) {
        return Long.valueOf(jwt.getSubject());
    }

    @GetMapping
    public SearchResult search(@AuthenticationPrincipal Jwt jwt,
                               @RequestParam(required = false) String q,
                               @RequestParam(required = false) String city,
                               @RequestParam(required = false) String school,
                               @RequestParam(required = false) Integer studyYear,
                               @RequestParam(required = false) String shift,
                               @RequestParam(required = false) Boolean hasCv,
                               @RequestParam(required = false) Long jobId,
                               @RequestParam(required = false) Integer page,
                               @RequestParam(defaultValue = "10") int size) {
        return service.search(me(jwt), new CandidateService.Filter(q, city, school, studyYear, shift, hasCv, jobId),
                page, size);
    }

    @GetMapping("/{id}")
    public Detail detail(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return service.detail(me(jwt), id);
    }

    /** CV hiện tại của sinh viên (không phải bản chụp như CV gửi kèm đơn ứng tuyển). */
    @GetMapping("/{id}/cv")
    public ResponseEntity<Resource> cv(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        StudentProfile p = service.withCv(me(jwt), id);
        return FileDownload.pdf(storage.load(p.getCvKey()), p.getCvFileName());
    }

    @PostMapping("/{id}/invite")
    public Detail invite(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id, @RequestBody InviteRequest req) {
        return service.invite(me(jwt), id, req.jobId());
    }
}
