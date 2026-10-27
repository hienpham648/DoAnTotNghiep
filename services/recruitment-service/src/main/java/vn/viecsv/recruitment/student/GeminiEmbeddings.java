package vn.viecsv.recruitment.student;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

/**
 * Gọi Gemini của Google để biến một đoạn chữ thành vector số (embedding), dùng cho gợi ý việc làm: hai đoạn chữ càng
 * gần nghĩa thì hai vector càng gần nhau (ví dụ "ngành Quan hệ công chúng" gần "cộng tác viên tổ chức sự kiện"
 * dù không có chữ nào trùng).
 *
 * - POST /v1beta/models/{model}:batchEmbedContents, tối đa 100 đoạn mỗi lần gọi; khóa gửi trong header x-goog-api-key.
 * - Dùng chung khóa với trợ lý AI (app.ai.gemini.api-key trong services/local.properties); để trống thì tắt,
 *   gợi ý việc làm quay về so bằng bảng từ khóa.
 * - Gọi lỗi (mạng, hết hạn mức) thì tạm nghỉ 5 phút rồi mới thử lại, để không gọi dồn khi Google đang lỗi.
 */
@Component
public class GeminiEmbeddings {

    private static final Logger log = LoggerFactory.getLogger(GeminiEmbeddings.class);
    private static final int BATCH = 100;
    private static final int DIMENSIONS = 768;
    private static final Duration PAUSE_AFTER_ERROR = Duration.ofMinutes(5);

    private record Part(String text) {
    }

    private record Content(List<Part> parts) {
    }

    private record EmbedRequest(String model, Content content, int outputDimensionality) {
    }

    private record Embedding(List<Double> values) {
    }

    private record EmbedResponse(List<Embedding> embeddings) {
    }

    private final String apiKey;
    private final String model;
    private final boolean enabled;
    private final RestClient http;
    private volatile Instant pausedUntil = Instant.EPOCH;

    public GeminiEmbeddings(@Value("${app.ai.gemini.api-key:}") String apiKey,
                            @Value("${app.recommendation.embedding-model:gemini-embedding-2}") String model,
                            @Value("${app.recommendation.ai-enabled:true}") boolean enabled) {
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.model = model;
        this.enabled = enabled;
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(5));
        factory.setReadTimeout(Duration.ofSeconds(20));
        this.http = RestClient.builder().baseUrl("https://generativelanguage.googleapis.com").requestFactory(factory).build();
    }

    /** Có khóa, đang bật, và không trong lúc tạm nghỉ sau lỗi. */
    public boolean available() {
        return enabled && !apiKey.isEmpty() && Instant.now().isAfter(pausedUntil);
    }

    public String model() {
        return model;
    }

    /**
     * Vector của từng đoạn chữ (cùng thứ tự), đã chuẩn hóa độ dài 1. Lỗi thì trả null và tạm nghỉ.
     */
    public List<float[]> embed(List<String> texts) {
        if (texts.isEmpty()) {
            return List.of();
        }
        if (!available()) {
            return null;
        }
        List<float[]> result = new ArrayList<>(texts.size());
        try {
            for (int from = 0; from < texts.size(); from += BATCH) {
                List<EmbedRequest> requests = texts.subList(from, Math.min(texts.size(), from + BATCH)).stream()
                        .map(t -> new EmbedRequest("models/" + model, new Content(List.of(new Part(t))), DIMENSIONS))
                        .toList();
                EmbedResponse res = http.post()
                        .uri("/v1beta/models/{model}:batchEmbedContents", model)
                        .header("x-goog-api-key", apiKey)
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(Map.of("requests", requests))
                        .retrieve()
                        .body(EmbedResponse.class);
                if (res == null || res.embeddings() == null || res.embeddings().size() != requests.size()) {
                    throw new IllegalStateException("Gemini trả về thiếu vector");
                }
                res.embeddings().forEach(e -> result.add(unit(e.values())));
            }
            return result;
        } catch (RuntimeException e) {
            pausedUntil = Instant.now().plus(PAUSE_AFTER_ERROR);
            log.warn("Không lấy được embedding từ Gemini, gợi ý việc làm tạm dùng bảng từ khóa trong 5 phút: {}", e.getMessage());
            return null;
        }
    }

    /** Chuẩn hóa độ dài 1, để độ gần (cosine) của hai vector chỉ là tích vô hướng. */
    private static float[] unit(List<Double> values) {
        double norm = Math.sqrt(values.stream().mapToDouble(v -> v * v).sum());
        float[] v = new float[values.size()];
        for (int i = 0; i < v.length; i++) {
            v[i] = (float) (norm == 0 ? 0 : values.get(i) / norm);
        }
        return v;
    }

    public static double dot(float[] a, float[] b) {
        double s = 0;
        for (int i = 0; i < Math.min(a.length, b.length); i++) {
            s += a[i] * b[i];
        }
        return s;
    }
}
