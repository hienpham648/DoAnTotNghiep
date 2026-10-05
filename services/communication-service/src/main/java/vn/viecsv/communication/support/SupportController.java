package vn.viecsv.communication.support;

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
import vn.viecsv.communication.chat.ChatDtos.UnreadCount;
import vn.viecsv.communication.support.SupportDtos.MessageView;
import vn.viecsv.communication.support.SupportDtos.SendRequest;
import vn.viecsv.communication.support.SupportDtos.ThreadSummary;

/**
 * Liên hệ quản trị viên. Phân quyền theo đường dẫn (xem SecurityConfig):
 * - /api/support: sinh viên, nhà tuyển dụng (dùng được cả khi tài khoản bị khóa)
 * - /api/admin/support: quản trị viên
 */
@RestController
public class SupportController {

    private final SupportService service;

    public SupportController(SupportService service) {
        this.service = service;
    }

    private static Long me(Jwt jwt) {
        return Long.valueOf(jwt.getSubject());
    }

    // ---------------------------------------------------------------- người dùng

    @GetMapping("/api/support/messages")
    public List<MessageView> myMessages(@AuthenticationPrincipal Jwt jwt, @RequestParam(defaultValue = "0") long after) {
        return service.myMessages(me(jwt), after);
    }

    @PostMapping("/api/support/messages")
    @ResponseStatus(HttpStatus.CREATED)
    public MessageView send(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody SendRequest req) {
        return service.send(me(jwt), req.content());
    }

    @GetMapping("/api/support/unread")
    public UnreadCount myUnread(@AuthenticationPrincipal Jwt jwt) {
        return new UnreadCount(service.myUnread(me(jwt)));
    }

    // ---------------------------------------------------------------- quản trị

    @GetMapping("/api/admin/support/threads")
    public List<ThreadSummary> threads() {
        return service.list();
    }

    @GetMapping("/api/admin/support/threads/{id}")
    public ThreadSummary thread(@PathVariable Long id) {
        return service.get(id);
    }

    @PostMapping("/api/admin/support/users/{userId}")
    public ThreadSummary openForUser(@PathVariable Long userId) {
        return service.openForUser(userId);
    }

    @GetMapping("/api/admin/support/threads/{id}/messages")
    public List<MessageView> messages(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                                      @RequestParam(defaultValue = "0") long after) {
        return service.adminMessages(me(jwt), id, after);
    }

    @PostMapping("/api/admin/support/threads/{id}/messages")
    @ResponseStatus(HttpStatus.CREATED)
    public MessageView reply(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id, @Valid @RequestBody SendRequest req) {
        return service.adminSend(me(jwt), id, req.content());
    }

    @GetMapping("/api/admin/support/unread")
    public UnreadCount adminUnread() {
        return new UnreadCount(service.adminUnread());
    }
}
