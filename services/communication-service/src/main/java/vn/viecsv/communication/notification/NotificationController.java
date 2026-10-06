package vn.viecsv.communication.notification;

import java.util.List;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vn.viecsv.communication.chat.ChatDtos.UnreadCount;
import vn.viecsv.communication.notification.NotificationService.NotificationView;
import vn.viecsv.communication.notification.NotificationService.EmailSettingRequest;
import vn.viecsv.communication.notification.NotificationService.EmailSettingView;

/** Thông báo của người đang đăng nhập (mọi vai trò). */
@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService service;

    public NotificationController(NotificationService service) {
        this.service = service;
    }

    private static Long me(Jwt jwt) {
        return Long.valueOf(jwt.getSubject());
    }

    @GetMapping
    public List<NotificationView> latest(@AuthenticationPrincipal Jwt jwt, @RequestParam(defaultValue = "30") int limit) {
        return service.latest(me(jwt), limit);
    }

    @GetMapping("/unread")
    public UnreadCount unread(@AuthenticationPrincipal Jwt jwt) {
        return new UnreadCount(service.unread(me(jwt)));
    }

    /** Mở chuông = đã xem hết. */
    /** Người dùng đang đăng nhập có nhận email khi có thông báo quan trọng không, và email nhận là địa chỉ nào. */
    @GetMapping("/email-setting")
    public EmailSettingView emailSetting(@AuthenticationPrincipal Jwt jwt) {
        return service.emailSetting(Long.valueOf(jwt.getSubject()));
    }

    @PutMapping("/email-setting")
    public EmailSettingView setEmailSetting(@AuthenticationPrincipal Jwt jwt, @RequestBody EmailSettingRequest req) {
        return service.setEmailSetting(Long.valueOf(jwt.getSubject()), req.enabled());
    }

    @PostMapping("/read-all")
    public void readAll(@AuthenticationPrincipal Jwt jwt) {
        service.markAllRead(me(jwt));
    }

    @PostMapping("/{id}/read")
    public void read(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        service.markRead(me(jwt), id);
    }
}
