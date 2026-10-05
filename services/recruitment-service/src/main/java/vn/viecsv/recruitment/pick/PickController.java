package vn.viecsv.recruitment.pick;

import jakarta.validation.Valid;
import java.util.List;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.viecsv.recruitment.pick.PickDtos.PickRequest;
import vn.viecsv.recruitment.pick.PickDtos.PickStatus;
import vn.viecsv.recruitment.pick.PickDtos.PickView;

/** Chốt ứng viên (chỉ tài khoản vai trò employer gọi được, xem SecurityConfig). */
@RestController
@RequestMapping("/api/employer/picks")
public class PickController {

    private final PickService service;

    public PickController(PickService service) {
        this.service = service;
    }

    private static Long me(Jwt jwt) {
        return Long.valueOf(jwt.getSubject());
    }

    @PostMapping
    public PickView pick(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody PickRequest req) {
        return service.pick(me(jwt), req.postId());
    }

    @GetMapping
    public List<PickView> picks(@AuthenticationPrincipal Jwt jwt) {
        return service.picks(me(jwt));
    }

    @GetMapping("/by-post/{postId}")
    public PickStatus pickStatus(@AuthenticationPrincipal Jwt jwt, @PathVariable Long postId) {
        return service.pickStatus(me(jwt), postId);
    }
}
