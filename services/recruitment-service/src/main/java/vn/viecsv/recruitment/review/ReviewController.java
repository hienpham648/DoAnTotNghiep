package vn.viecsv.recruitment.review;

import vn.viecsv.recruitment.review.ReviewService.Evidence;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.http.ResponseEntity;
import org.springframework.http.MediaType;
import org.springframework.http.HttpHeaders;
import org.springframework.core.io.Resource;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.viecsv.common.JwtConstants;
import vn.viecsv.recruitment.review.ReviewService.Board;
import vn.viecsv.recruitment.review.ReviewService.Engagement;
import vn.viecsv.recruitment.review.ReviewService.HideRequest;
import vn.viecsv.recruitment.review.ReviewService.ReportRequest;
import vn.viecsv.recruitment.review.ReviewService.ReviewRequest;
import vn.viecsv.recruitment.review.ReviewService.ReviewView;
import vn.viecsv.recruitment.review.ReviewService.Summary;
import vn.viecsv.recruitment.review.ReviewService.WorkRef;

/**
 * Đánh giá sau khi làm việc. Phân quyền theo đường dẫn (xem SecurityConfig):
 * /api/employer/**, /api/student/**: trang đánh giá của từng vai trò, báo cáo đánh giá về mình;
 * /api/admin/**: quản trị viên xử lý đánh giá bị báo cáo;
 * /api/companies/{id}/reviews: công khai; /api/reviews/students/{id}: phải đăng nhập.
 */
@RestController
public class ReviewController {

    private final ReviewService service;

    public ReviewController(ReviewService service) {
        this.service = service;
    }

    private static Long me(Jwt jwt) {
        return Long.valueOf(jwt.getSubject());
    }

    // ---------------------------------------------------------------- nhà tuyển dụng

    @GetMapping("/api/employer/reviews")
    public Board employerBoard(@AuthenticationPrincipal Jwt jwt) {
        return service.board(me(jwt), true);
    }

    @PostMapping("/api/employer/reviews")
    @ResponseStatus(HttpStatus.CREATED)
    public ReviewView reviewStudent(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody ReviewRequest req) {
        return service.review(me(jwt), true, req);
    }

    /** Nhà tuyển dụng xác nhận sinh viên đã làm xong; từ lúc đó hai bên đánh giá nhau được. */
    @PostMapping("/api/employer/reviews/confirm")
    public Engagement employerConfirm(@AuthenticationPrincipal Jwt jwt, @RequestBody WorkRef ref) {
        return service.confirm(me(jwt), ref);
    }

    /** Báo cáo chỉ có nội dung (JSON). */
    @PostMapping(path = "/api/employer/reviews/{id}/report", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ReviewView employerReport(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                                     @Valid @RequestBody ReportRequest req) {
        return service.report(me(jwt), id, req.reason(), List.of());
    }

    /** Báo cáo kèm ảnh minh chứng (form nhiều phần): trường reason và tối đa 3 file ở trường images. */
    @PostMapping(path = "/api/employer/reviews/{id}/report", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ReviewView employerReportWithImages(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                                               @RequestParam("reason") String reason,
                                               @RequestParam(value = "images", required = false) List<MultipartFile> images) {
        return service.report(me(jwt), id, reason, images);
    }

    // ---------------------------------------------------------------- sinh viên

    @GetMapping("/api/student/reviews")
    public Board studentBoard(@AuthenticationPrincipal Jwt jwt) {
        return service.board(me(jwt), false);
    }

    @PostMapping("/api/student/reviews")
    @ResponseStatus(HttpStatus.CREATED)
    public ReviewView reviewEmployer(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody ReviewRequest req) {
        return service.review(me(jwt), false, req);
    }

    @PostMapping(path = "/api/student/reviews/{id}/report", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ReviewView studentReport(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                                    @Valid @RequestBody ReportRequest req) {
        return service.report(me(jwt), id, req.reason(), List.of());
    }

    @PostMapping(path = "/api/student/reviews/{id}/report", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ReviewView studentReportWithImages(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                                              @RequestParam("reason") String reason,
                                              @RequestParam(value = "images", required = false) List<MultipartFile> images) {
        return service.report(me(jwt), id, reason, images);
    }

    /** Ảnh minh chứng của một báo cáo: quản trị viên và chính người báo cáo xem được. index tính từ 0. */
    @GetMapping("/api/reviews/{id}/report-images/{index}")
    public ResponseEntity<Resource> evidence(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id, @PathVariable int index) {
        Evidence e = service.evidence(me(jwt), jwt.getClaimAsString(JwtConstants.ROLE), id, index);
        return ResponseEntity.ok()
                .contentType(e.type())
                .header(HttpHeaders.CACHE_CONTROL, "private, max-age=3600")
                .body(e.content());
    }

    // ---------------------------------------------------------------- xem đánh giá về người khác

    @GetMapping("/api/reviews/students/{studentId}")
    public Summary ofStudent(@AuthenticationPrincipal Jwt jwt, @PathVariable Long studentId) {
        return service.studentSummary(me(jwt), jwt.getClaimAsString(JwtConstants.ROLE), studentId);
    }

    @GetMapping("/api/companies/{companyId}/reviews")
    public Summary ofCompany(@PathVariable Long companyId) {
        return service.companySummary(companyId);
    }

    // ---------------------------------------------------------------- quản trị viên

    /** Các đánh giá bị báo cáo. state: pending (chờ xử lý), removed (đã gỡ), kept (giữ lại). */
    @GetMapping("/api/admin/reviews")
    public List<ReviewView> reported(@RequestParam(defaultValue = "pending") String state) {
        return service.reported(state);
    }

    @PostMapping("/api/admin/reviews/{id}/keep")
    public ReviewView keep(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                           @Valid @RequestBody(required = false) HideRequest req) {
        return service.keep(me(jwt), id, req == null ? null : req.reason());
    }

    @PostMapping("/api/admin/reviews/{id}/hide")
    public ReviewView hide(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                           @Valid @RequestBody(required = false) HideRequest req) {
        return service.hide(me(jwt), id, req == null ? null : req.reason());
    }
}
