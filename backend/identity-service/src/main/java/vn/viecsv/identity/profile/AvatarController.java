package vn.viecsv.identity.profile;

import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/**
 * API ảnh đại diện.
 * - GET /api/avatars/{userId}: ai cũng xem được, trả thẳng file ảnh (ảnh đã tải lên hoặc hình mặc định),
 *   nên web chỉ cần đặt đường dẫn này vào thẻ img.
 * - /api/avatars/me: sinh viên, nhà tuyển dụng tải lên / xóa ảnh của chính mình (xem SecurityConfig).
 */
@RestController
@RequestMapping("/api/avatars")
public class AvatarController {

    /** custom: tài khoản đang dùng ảnh tự tải lên (false là hình mặc định). */
    public record AvatarState(boolean custom) {
    }

    private final AvatarService service;

    public AvatarController(AvatarService service) {
        this.service = service;
    }

    private static Long me(Jwt jwt) {
        return Long.valueOf(jwt.getSubject());
    }

    @GetMapping("/{userId}")
    public ResponseEntity<Resource> view(@PathVariable Long userId) {
        AvatarService.Image image = service.load(userId);
        return ResponseEntity.ok()
                .contentType(image.type())
                // Trình duyệt luôn hỏi lại máy chủ (nhẹ, ảnh không đổi thì trả 304) để ảnh mới đổi hiện ngay trên mọi thiết bị
                .cacheControl(CacheControl.noCache().cachePublic())
                .eTag("\"" + image.version() + "\"")
                .header("X-Content-Type-Options", "nosniff")
                .body(image.content());
    }

    @GetMapping("/me")
    public AvatarState state(@AuthenticationPrincipal Jwt jwt) {
        return new AvatarState(service.hasCustom(me(jwt)));
    }

    @PostMapping("/me")
    public AvatarState upload(@AuthenticationPrincipal Jwt jwt, @RequestParam("file") MultipartFile file) {
        service.upload(me(jwt), file);
        return new AvatarState(true);
    }

    @DeleteMapping("/me")
    public AvatarState remove(@AuthenticationPrincipal Jwt jwt) {
        service.remove(me(jwt));
        return new AvatarState(false);
    }
}
