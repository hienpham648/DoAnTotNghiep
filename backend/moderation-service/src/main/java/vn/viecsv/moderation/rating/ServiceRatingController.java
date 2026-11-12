package vn.viecsv.moderation.rating;

import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.viecsv.moderation.rating.ServiceRatingService.AdminOverview;
import vn.viecsv.moderation.rating.ServiceRatingService.Mine;
import vn.viecsv.moderation.rating.ServiceRatingService.RatingRequest;

/**
 * Đánh giá dịch vụ. Phân quyền theo đường dẫn (xem SecurityConfig): /api/student/** và /api/employer/**
 * gửi đánh giá và xem các đánh giá của mình, /api/admin/** xem điểm và nhận xét.
 */
@RestController
public class ServiceRatingController {

    private final ServiceRatingService service;

    public ServiceRatingController(ServiceRatingService service) {
        this.service = service;
    }

    private static Long me(Jwt jwt) {
        return Long.valueOf(jwt.getSubject());
    }

    @PostMapping("/api/student/service-ratings")
    @ResponseStatus(HttpStatus.CREATED)
    public Mine studentRate(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody RatingRequest req) {
        return service.submit(me(jwt), "student", req);
    }

    @PostMapping("/api/employer/service-ratings")
    @ResponseStatus(HttpStatus.CREATED)
    public Mine employerRate(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody RatingRequest req) {
        return service.submit(me(jwt), "employer", req);
    }

    @GetMapping("/api/student/service-ratings/mine")
    public List<Mine> studentMine(@AuthenticationPrincipal Jwt jwt) {
        return service.mine(me(jwt));
    }

    @GetMapping("/api/employer/service-ratings/mine")
    public List<Mine> employerMine(@AuthenticationPrincipal Jwt jwt) {
        return service.mine(me(jwt));
    }

    @GetMapping("/api/admin/service-ratings")
    public AdminOverview admin(@RequestParam(required = false) String service) {
        return this.service.overview(service);
    }
}
