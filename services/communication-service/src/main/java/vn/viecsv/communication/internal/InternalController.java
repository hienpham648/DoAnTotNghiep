package vn.viecsv.communication.internal;

import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vn.viecsv.communication.chat.ChatService;

/**
 * API nội bộ cho dịch vụ khác gọi trực tiếp (không đi qua API Gateway, Gateway chặn mọi đường dẫn /internal).
 * recruitment-service gọi vào đây khi nhà tuyển dụng chốt ứng viên, để mở và tra cuộc trò chuyện.
 */
@RestController
@RequestMapping("/internal/conversations")
public class InternalController {

    public record OpenRequest(Long studentId, Long companyId, String topic) {
    }

    public record ConversationRef(Long id) {
    }

    private final ChatService chat;

    public InternalController(ChatService chat) {
        this.chat = chat;
    }

    /** Mở cuộc trò chuyện giữa sinh viên và nhà tuyển dụng (đã có thì trả lại cuộc cũ). */
    @PostMapping
    public ConversationRef open(@RequestBody OpenRequest req) {
        return new ConversationRef(chat.openForPick(req.studentId(), req.companyId(), req.topic()));
    }

    /** Mã cuộc trò chuyện theo từng sinh viên của một nhà tuyển dụng. */
    @GetMapping
    public Map<Long, Long> byCompany(@RequestParam Long companyId) {
        return chat.conversationIdsByStudent(companyId);
    }
}
