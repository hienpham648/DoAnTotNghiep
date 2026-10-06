package vn.viecsv.recruitment.feedback;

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
import vn.viecsv.recruitment.feedback.Feedback.FeedbackStatus;
import vn.viecsv.recruitment.feedback.FeedbackService.FeedbackRequest;
import vn.viecsv.recruitment.feedback.FeedbackService.FeedbackView;
import vn.viecsv.recruitment.feedback.FeedbackService.HandleRequest;

/**
 * Góp ý của nhà tuyển dụng. Phân quyền theo đường dẫn (xem SecurityConfig):
 * /api/employer/**: nhà tuyển dụng gửi và xem góp ý của mình; /api/admin/**: quản trị viên xử lý.
 */
@RestController
public class FeedbackController {

    private final FeedbackService service;

    public FeedbackController(FeedbackService service) {
        this.service = service;
    }

    private static Long me(Jwt jwt) {
        return Long.valueOf(jwt.getSubject());
    }

    // ---------------------------------------------------------------- nhà tuyển dụng

    @PostMapping("/api/employer/feedback")
    @ResponseStatus(HttpStatus.CREATED)
    public FeedbackView submit(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody FeedbackRequest req) {
        return service.submit(me(jwt), req);
    }

    @GetMapping("/api/employer/feedback")
    public List<FeedbackView> mine(@AuthenticationPrincipal Jwt jwt) {
        return service.mine(me(jwt));
    }

    // ---------------------------------------------------------------- quản trị viên

    @GetMapping("/api/admin/feedback")
    public List<FeedbackView> list(@RequestParam(defaultValue = "pending") FeedbackStatus status) {
        return service.list(status);
    }

    @PostMapping("/api/admin/feedback/{id}/accept")
    public FeedbackView accept(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                               @Valid @RequestBody(required = false) HandleRequest req) {
        return service.accept(me(jwt), id, req);
    }

    @PostMapping("/api/admin/feedback/{id}/decline")
    public FeedbackView decline(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                                @Valid @RequestBody(required = false) HandleRequest req) {
        return service.decline(me(jwt), id, req);
    }
}
