package vn.viecsv.backend.chat;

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
import vn.viecsv.backend.chat.ChatDtos.ConversationSummary;
import vn.viecsv.backend.chat.ChatDtos.MessageView;
import vn.viecsv.backend.chat.ChatDtos.OpenRequest;
import vn.viecsv.backend.chat.ChatDtos.PickRequest;
import vn.viecsv.backend.chat.ChatDtos.PickStatus;
import vn.viecsv.backend.chat.ChatDtos.PickView;
import vn.viecsv.backend.chat.ChatDtos.SendRequest;
import vn.viecsv.backend.chat.ChatDtos.UnreadCount;

/**
 * Nhắn tin (/api/chat: sinh viên và nhà tuyển dụng) và chốt ứng viên (/api/employer/picks: nhà tuyển dụng).
 * Phân quyền theo đường dẫn, xem SecurityConfig.
 */
@RestController
public class ChatController {

    private final ChatService service;

    public ChatController(ChatService service) {
        this.service = service;
    }

    private static Long me(Jwt jwt) {
        return Long.valueOf(jwt.getSubject());
    }

    private static boolean isStudent(Jwt jwt) {
        return "student".equals(jwt.getClaimAsString("role"));
    }

    // ---------------------------------------------------------------- nhắn tin

    @GetMapping("/api/chat/conversations")
    public List<ConversationSummary> list(@AuthenticationPrincipal Jwt jwt) {
        return service.list(me(jwt), isStudent(jwt));
    }

    @PostMapping("/api/chat/conversations")
    public ConversationSummary open(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody OpenRequest req) {
        return service.open(me(jwt), isStudent(jwt), req.applicationId());
    }

    @GetMapping("/api/chat/conversations/{id}")
    public ConversationSummary get(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return service.get(me(jwt), id);
    }

    @GetMapping("/api/chat/conversations/{id}/messages")
    public List<MessageView> messages(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                                      @RequestParam(defaultValue = "0") long after) {
        return service.messages(me(jwt), id, after);
    }

    @PostMapping("/api/chat/conversations/{id}/messages")
    @ResponseStatus(HttpStatus.CREATED)
    public MessageView send(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id, @Valid @RequestBody SendRequest req) {
        return service.send(me(jwt), id, req.content());
    }

    @GetMapping("/api/chat/unread")
    public UnreadCount unread(@AuthenticationPrincipal Jwt jwt) {
        return new UnreadCount(service.unread(me(jwt), isStudent(jwt)));
    }

    // ---------------------------------------------------------------- chốt ứng viên

    @PostMapping("/api/employer/picks")
    public PickView pick(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody PickRequest req) {
        return service.pick(me(jwt), req.postId());
    }

    @GetMapping("/api/employer/picks")
    public List<PickView> picks(@AuthenticationPrincipal Jwt jwt) {
        return service.picks(me(jwt));
    }

    @GetMapping("/api/employer/picks/by-post/{postId}")
    public PickStatus pickStatus(@AuthenticationPrincipal Jwt jwt, @PathVariable Long postId) {
        return service.pickStatus(me(jwt), postId);
    }
}
