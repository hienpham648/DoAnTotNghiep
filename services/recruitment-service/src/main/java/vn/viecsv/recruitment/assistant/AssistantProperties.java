package vn.viecsv.recruitment.assistant;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Cấu hình trợ lý AI (app.ai.* trong application.yml / services/local.properties).
 * Khóa API lấy ở Google AI Studio (https://aistudio.google.com). KHÔNG ghi khóa vào mã nguồn.
 *
 * @param dailyLimit số câu hỏi tối đa mỗi người dùng được gửi trong một ngày
 * @param gemini     thông số gọi Gemini
 */
@ConfigurationProperties(prefix = "app.ai")
public record AssistantProperties(int dailyLimit, Gemini gemini) {

    /**
     * @param apiKey  khóa API của Gemini
     * @param model   mã model, ví dụ gemini-3.8-flash
     * @param fallbackModel model dùng thay khi model chính quá tải; để trống thì chỉ thử lại model chính
     * @param baseUrl địa chỉ máy chủ API
     */
    public record Gemini(String apiKey, String model, String fallbackModel, String baseUrl) {
    }

    public boolean isConfigured() {
        return gemini != null && gemini.apiKey() != null && !gemini.apiKey().isBlank();
    }
}
