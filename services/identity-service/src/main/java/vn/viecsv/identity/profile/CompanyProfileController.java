package vn.viecsv.identity.profile;

import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.viecsv.identity.profile.ProfileDtos.CompanyProfile;
import vn.viecsv.identity.profile.ProfileDtos.CompanyProfileUpdate;

/**
 * Hồ sơ doanh nghiệp (chỉ tài khoản vai trò employer gọi được, xem SecurityConfig).
 * Các API khác của nhà tuyển dụng (đăng tin, ứng viên...) nằm ở recruitment-service.
 */
@RestController
@RequestMapping("/api/employer")
public class CompanyProfileController {

    private final CompanyProfileService service;

    public CompanyProfileController(CompanyProfileService service) {
        this.service = service;
    }

    private static Long me(Jwt jwt) {
        return Long.valueOf(jwt.getSubject());
    }

    @GetMapping("/profile")
    public CompanyProfile profile(@AuthenticationPrincipal Jwt jwt) {
        return service.profile(me(jwt));
    }

    @PutMapping("/profile")
    public CompanyProfile updateProfile(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody CompanyProfileUpdate req) {
        return service.updateProfile(me(jwt), req);
    }
}
