package vn.viecsv.recruitment.assistant;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.viecsv.recruitment.assistant.AssistantService.ChatReply;
import vn.viecsv.recruitment.assistant.AssistantService.Status;

/** Trợ lý AI, chỉ dành cho sinh viên và nhà tuyển dụng đã đăng nhập (phân quyền trong SecurityConfig). */
@RestController
@RequestMapping("/api/assistant")
public class AssistantController {

    private final AssistantService service;

    public AssistantController(AssistantService service) {
        this.service = service;
    }

    public record ChatRequest(
            @NotBlank(message = "Bạn chưa nhập câu hỏi.")
            @Size(max = 1000, message = "Câu hỏi tối đa 1000 ký tự.")
            String message) {
    }

    /** Trợ lý đã được bật chưa và hôm nay còn hỏi được mấy câu. */
    @GetMapping("/status")
    public Status status(@AuthenticationPrincipal Jwt jwt) {
        return service.status(me(jwt));
    }

    @PostMapping("/chat")
    public ChatReply chat(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody ChatRequest req) {
        return service.chat(me(jwt), "student".equals(jwt.getClaimAsString("role")), req.message().trim());
    }

    /** Bắt đầu cuộc trò chuyện mới. */
    @DeleteMapping("/conversation")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void reset(@AuthenticationPrincipal Jwt jwt) {
        service.reset(me(jwt));
    }

    private static Long me(Jwt jwt) {
        return Long.valueOf(jwt.getSubject());
    }
}
