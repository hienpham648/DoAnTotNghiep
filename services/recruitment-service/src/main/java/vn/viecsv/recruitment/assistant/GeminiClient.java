package vn.viecsv.recruitment.assistant;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import vn.viecsv.common.ApiException;

/**
 * Gọi Gemini của Google qua Interactions API (https://ai.google.dev/api/interactions-api).
 *
 * - POST /v1beta/interactions, khóa gửi trong header x-goog-api-key.
 * - Google giữ nội dung cuộc trò chuyện: câu sau chỉ cần gửi kèm previous_interaction_id là AI nhớ các câu trước.
 * - Khi AI muốn dùng công cụ, trả lời có các bước "function_call"; ta chạy công cụ rồi gửi lại bước
 *   "function_result" (kèm call_id) cho tới khi nhận được bước "model_output" chứa câu trả lời.
 */
@Component
public class GeminiClient implements AiClient {

    private static final Logger log = LoggerFactory.getLogger(GeminiClient.class);
    /** Số vòng dùng công cụ tối đa cho một câu hỏi, để một câu không tiêu quá nhiều lượt gọi. */
    private static final int MAX_TOOL_ROUNDS = 4;

    private final AssistantProperties props;
    private final JsonMapper json;
    private final RestClient http;

    public GeminiClient(AssistantProperties props, JsonMapper json) {
        this.props = props;
        this.json = json;
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(5));
        factory.setReadTimeout(Duration.ofSeconds(40));
        String baseUrl = props.gemini() == null || blank(props.gemini().baseUrl())
                ? "https://generativelanguage.googleapis.com" : props.gemini().baseUrl();
        this.http = RestClient.builder().baseUrl(baseUrl).requestFactory(factory).build();
    }

    @Override
    public boolean isConfigured() {
        return props.isConfigured();
    }

    @Override
    public Reply send(String system, String conversationId, String userText, List<Tool> tools, ToolRunner runner) {
        List<Map<String, Object>> toolSpecs = tools.stream().map(t -> {
            Map<String, Object> spec = new LinkedHashMap<>();
            spec.put("type", "function");
            spec.put("name", t.name());
            spec.put("description", t.description());
            spec.put("parameters", t.parameters());
            return spec;
        }).toList();

        Object input = userText;
        String previous = conversationId;
        for (int round = 0; ; round++) {
            JsonNode response = call(system, previous, input, toolSpecs);
            previous = response.path("id").asString(null);

            List<Map<String, Object>> results = new ArrayList<>();
            StringBuilder text = new StringBuilder();
            for (JsonNode step : response.path("steps")) {
                String type = step.path("type").asString("");
                if ("function_call".equals(type)) {
                    results.add(runTool(step, runner));
                } else if ("model_output".equals(type)) {
                    for (JsonNode block : step.path("content")) {
                        if ("text".equals(block.path("type").asString(""))) {
                            text.append(block.path("text").asString(""));
                        }
                    }
                }
            }
            if (results.isEmpty()) {
                if (text.isEmpty()) {
                    log.error("Gemini trả lời không có nội dung: status={}", response.path("status").asString(""));
                    throw new ApiException(HttpStatus.BAD_GATEWAY,
                            "Trợ lý chưa trả lời được câu này. Bạn thử hỏi lại theo cách khác nhé.", "AI_ERROR");
                }
                return new Reply(text.toString().trim(), previous);
            }
            if (round >= MAX_TOOL_ROUNDS) {
                throw new ApiException(HttpStatus.BAD_GATEWAY,
                        "Trợ lý chưa trả lời được câu này. Bạn thử hỏi ngắn gọn hơn nhé.", "AI_ERROR");
            }
            input = results;
        }
    }

    /** Chạy một công cụ AI yêu cầu. Công cụ lỗi thì báo lỗi cho AI để nó tự xử lý, không làm hỏng cả câu trả lời. */
    private Map<String, Object> runTool(JsonNode call, ToolRunner runner) {
        String name = call.path("name").asString("");
        Object output;
        try {
            output = runner.run(name, call.path("arguments"));
        } catch (RuntimeException e) {
            log.warn("Công cụ {} của trợ lý lỗi: {}", name, e.getMessage());
            output = Map.of("error", "Không lấy được dữ liệu.");
        }
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("type", "function_result");
        result.put("name", name);
        result.put("call_id", call.path("id").asString(""));
        result.put("result", List.of(Map.of("type", "text", "text", json.writeValueAsString(output))));
        return result;
    }

    /**
     * Gọi Gemini, tự xử lý lúc Google quá tải (lỗi 429, 500, 503 thường chỉ kéo dài vài giây):
     * thử lại model chính sau một nhịp nghỉ, vẫn lỗi thì chuyển sang model dự phòng.
     */
    private JsonNode call(String system, String previous, Object input, List<Map<String, Object>> tools) {
        String main = blank(props.gemini().model()) ? "gemini-3.5-flash-lite" : props.gemini().model();
        String fallback = props.gemini().fallbackModel();
        List<String> attempts = blank(fallback) || fallback.equals(main)
                ? List.of(main, main, main) : List.of(main, fallback, main);
        RestClientResponseException last = null;
        for (int i = 0; i < attempts.size(); i++) {
            try {
                return callOnce(attempts.get(i), system, previous, input, tools);
            } catch (RestClientResponseException e) {
                int status = e.getStatusCode().value();
                log.warn("Gemini ({}) trả lỗi {}: {}", attempts.get(i), status, shorten(e.getResponseBodyAsString()));
                last = e;
                if (status != 429 && status < 500) {
                    break;
                }
                pause(800L * (i + 1));
            } catch (RestClientException e) {
                log.error("Gọi Gemini thất bại: {}", e.getMessage());
                throw new ApiException(HttpStatus.BAD_GATEWAY,
                        "Không kết nối được trợ lý. Bạn thử lại sau ít phút nhé.", "AI_ERROR");
            }
        }
        int status = last.getStatusCode().value();
        if (status == 429 || status == 503) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Trợ lý đang có nhiều người hỏi. Bạn thử lại sau ít phút nhé.", "AI_BUSY");
        }
        throw new ApiException(HttpStatus.BAD_GATEWAY, "Trợ lý đang gặp sự cố. Bạn thử lại sau ít phút nhé.", "AI_ERROR");
    }

    private JsonNode callOnce(String model, String system, String previous, Object input, List<Map<String, Object>> tools) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("model", model);
        body.put("input", input);
        // Chỉ dẫn hệ thống và danh sách công cụ chỉ có hiệu lực trong từng lượt gọi nên phải gửi lại mỗi lần
        body.put("system_instruction", system);
        body.put("tools", tools);
        if (previous != null) {
            body.put("previous_interaction_id", previous);
        }
        // Câu hỏi về việc làm không cần suy luận sâu; mức thấp cho câu trả lời nhanh hơn.
        // Mức "minimal" nhanh nhất nhưng chỉ dòng Flash-Lite nhận, các model khác dùng "low".
        body.put("generation_config", Map.of("thinking_level", model.contains("lite") ? "minimal" : "low"));
        // Đọc thân trả lời dạng byte: có lúc Google không ghi kiểu nội dung là JSON, đọc thẳng thành chuỗi sẽ lỗi
        byte[] raw = http.post().uri("/v1beta/interactions")
                .header("x-goog-api-key", props.gemini().apiKey())
                .contentType(MediaType.APPLICATION_JSON)
                .body(json.writeValueAsString(body))
                .retrieve()
                .body(byte[].class);
        return json.readTree(raw == null || raw.length == 0 ? "{}" : new String(raw, StandardCharsets.UTF_8));
    }

    private static void pause(long millis) {
        try {
            Thread.sleep(millis);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }

    private static boolean blank(String s) {
        return s == null || s.isBlank();
    }

    private static String shorten(String s) {
        return s == null ? "" : s.length() > 500 ? s.substring(0, 500) : s;
    }
}
