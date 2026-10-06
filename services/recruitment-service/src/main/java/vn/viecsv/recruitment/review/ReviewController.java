package vn.viecsv.recruitment.review;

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

    @PostMapping("/api/employer/reviews/{id}/report")
    public ReviewView employerReport(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                                     @Valid @RequestBody ReportRequest req) {
        return service.report(me(jwt), id, req.reason());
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

    @PostMapping("/api/student/reviews/{id}/report")
    public ReviewView studentReport(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                                    @Valid @RequestBody ReportRequest req) {
        return service.report(me(jwt), id, req.reason());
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
