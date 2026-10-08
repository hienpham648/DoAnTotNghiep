package vn.viecsv.recruitment.assistant;

import java.util.List;
import java.util.Map;
import tools.jackson.databind.JsonNode;

/**
 * Lớp trung gian tới nhà cung cấp AI. Phần còn lại của trợ lý chỉ biết interface này, nên đổi nhà cung cấp
 * (hiện là Gemini) chỉ cần viết một lớp mới, giống cách làm với cổng thanh toán.
 */
public interface AiClient {

    /** Đã có khóa API hay chưa. */
    boolean isConfigured();

    /**
     * Gửi một câu của người dùng và nhận câu trả lời. Trong lúc trả lời, AI có thể yêu cầu chạy công cụ
     * (ví dụ tìm việc); lớp cài đặt tự chạy công cụ qua runner rồi gửi kết quả lại cho AI tới khi có câu trả lời.
     *
     * @param system         chỉ dẫn hệ thống: AI là ai, được làm gì
     * @param conversationId mã cuộc trò chuyện nhận từ lần trả lời trước, null nếu bắt đầu cuộc mới
     * @param userText       câu người dùng vừa gửi
     * @param tools          các công cụ AI được dùng
     * @param runner         nơi thực sự chạy công cụ
     */
    Reply send(String system, String conversationId, String userText, List<Tool> tools, ToolRunner runner);

    /**
     * @param parameters mô tả tham số theo JSON Schema
     */
    record Tool(String name, String description, Map<String, Object> parameters) {
    }

    interface ToolRunner {
        /** Chạy công cụ và trả kết quả (sẽ được chuyển thành JSON gửi cho AI). */
        Object run(String name, JsonNode arguments);
    }

    /**
     * @param text           câu trả lời
     * @param conversationId mã để gửi kèm ở câu hỏi sau, giúp AI nhớ những gì đã nói
     */
    record Reply(String text, String conversationId) {
    }
}
