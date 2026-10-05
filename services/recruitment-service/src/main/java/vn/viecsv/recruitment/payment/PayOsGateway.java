package vn.viecsv.recruitment.payment;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.time.Instant;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Collectors;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import tools.jackson.databind.json.JsonMapper;
import vn.viecsv.common.ApiException;

/**
 * Cổng thanh toán payOS (https://payos.vn): chuyển khoản ngân hàng qua mã VietQR, tiền vào thẳng tài khoản
 * ngân hàng đã liên kết với payOS; payOS báo lại khi tiền về.
 *
 * API dùng ở đây:
 * - POST /v2/payment-requests: tạo đơn, trả về trang thanh toán và chuỗi mã QR.
 * - GET  /v2/payment-requests/{orderCode}: hỏi trạng thái đơn.
 * - POST /v2/payment-requests/{orderCode}/cancel: hủy đơn chưa thanh toán.
 * - Webhook: payOS gọi về khi đơn được thanh toán, kèm chữ ký.
 * Yêu cầu gửi đi và thông báo gửi về đều ký bằng HMAC-SHA256 với Checksum Key.
 */
@Component
public class PayOsGateway implements PaymentGateway {

    private static final Logger log = LoggerFactory.getLogger(PayOsGateway.class);

    private final PayOsProperties props;
    private final JsonMapper json;
    private final RestClient http;

    public PayOsGateway(PayOsProperties props, JsonMapper json) {
        this.props = props;
        this.json = json;
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(3));
        factory.setReadTimeout(Duration.ofSeconds(10));
        String baseUrl = props.baseUrl() == null || props.baseUrl().isBlank() ? "https://api-merchant.payos.vn" : props.baseUrl();
        this.http = RestClient.builder().baseUrl(baseUrl).requestFactory(factory).build();
    }

    @Override
    public Link createLink(long orderCode, int amount, String description, String returnUrl, String cancelUrl,
                           Instant expiresAt) {
        requireConfigured();
        // payOS quy định chuỗi ký gồm 5 trường này, xếp theo thứ tự chữ cái của tên trường
        String toSign = "amount=" + amount + "&cancelUrl=" + cancelUrl + "&description=" + description
                + "&orderCode=" + orderCode + "&returnUrl=" + returnUrl;
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("orderCode", orderCode);
        body.put("amount", amount);
        body.put("description", description);
        body.put("cancelUrl", cancelUrl);
        body.put("returnUrl", returnUrl);
        body.put("expiredAt", expiresAt.getEpochSecond());
        body.put("signature", hmac(toSign));

        Map<String, Object> data = call(() -> http.post().uri("/v2/payment-requests")
                .header("x-client-id", props.clientId())
                .header("x-api-key", props.apiKey())
                .contentType(MediaType.APPLICATION_JSON)
                .body(body)
                .retrieve()
                .body(String.class));
        return new Link(text(data.get("paymentLinkId")), text(data.get("checkoutUrl")), text(data.get("qrCode")),
                text(data.get("accountName")), text(data.get("accountNumber")));
    }

    @Override
    public GatewayStatus status(long orderCode) {
        requireConfigured();
        Map<String, Object> data = call(() -> http.get().uri("/v2/payment-requests/{code}", orderCode)
                .header("x-client-id", props.clientId())
                .header("x-api-key", props.apiKey())
                .retrieve()
                .body(String.class));
        String status = text(data.get("status"));
        return switch (status == null ? "" : status) {
            case "PAID" -> GatewayStatus.PAID;
            case "CANCELLED" -> GatewayStatus.CANCELLED;
            case "EXPIRED" -> GatewayStatus.EXPIRED;
            // PENDING, PROCESSING, UNDERPAID...: chưa đủ tiền, vẫn coi là đang chờ
            default -> GatewayStatus.PENDING;
        };
    }

    @Override
    public void cancel(long orderCode) {
        requireConfigured();
        call(() -> http.post().uri("/v2/payment-requests/{code}/cancel", orderCode)
                .header("x-client-id", props.clientId())
                .header("x-api-key", props.apiKey())
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("cancellationReason", "Tao ma thanh toan moi"))
                .retrieve()
                .body(String.class));
    }

    @Override
    @SuppressWarnings("unchecked")
    public Long verifyWebhook(String body) {
        if (!props.isConfigured()) {
            return null;
        }
        try {
            Map<String, Object> payload = json.readValue(body, Map.class);
            Object data = payload.get("data");
            String signature = text(payload.get("signature"));
            if (!(data instanceof Map<?, ?> map) || signature == null) {
                return null;
            }
            // Chuỗi ký của thông báo: mọi trường trong "data" xếp theo tên, dạng tên=giá trị nối bằng &
            String toSign = new TreeMap<>((Map<String, Object>) map).entrySet().stream()
                    .map(e -> e.getKey() + "=" + (e.getValue() == null ? "" : String.valueOf(e.getValue())))
                    .collect(Collectors.joining("&"));
            if (!MessageDigest.isEqual(hmac(toSign).getBytes(StandardCharsets.UTF_8),
                    signature.getBytes(StandardCharsets.UTF_8))) {
                log.warn("Thông báo payOS sai chữ ký, bỏ qua");
                return null;
            }
            Object code = map.get("orderCode");
            return code instanceof Number n ? n.longValue() : Long.valueOf(String.valueOf(code));
        } catch (RuntimeException e) {
            log.warn("Không đọc được thông báo payOS: {}", e.getMessage());
            return null;
        }
    }

    // ----------------------------------------------------------------

    private interface Request {
        String send();
    }

    /** Gọi payOS và trả về phần "data". payOS báo lỗi bằng trường code khác "00". */
    @SuppressWarnings("unchecked")
    private Map<String, Object> call(Request request) {
        String raw;
        try {
            raw = request.send();
        } catch (RestClientException e) {
            log.error("Gọi payOS thất bại: {}", e.getMessage());
            throw new ApiException(HttpStatus.BAD_GATEWAY,
                    "Không kết nối được cổng thanh toán. Vui lòng thử lại sau ít phút.", "PAYMENT_GATEWAY_ERROR");
        }
        Map<String, Object> response = json.readValue(raw, Map.class);
        if (!"00".equals(text(response.get("code"))) || !(response.get("data") instanceof Map<?, ?>)) {
            log.error("payOS trả lỗi: code={} desc={}", response.get("code"), response.get("desc"));
            throw new ApiException(HttpStatus.BAD_GATEWAY,
                    "Cổng thanh toán báo lỗi: " + text(response.get("desc")), "PAYMENT_GATEWAY_ERROR");
        }
        return (Map<String, Object>) response.get("data");
    }

    private void requireConfigured() {
        if (!props.isConfigured()) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Hệ thống chưa cấu hình cổng thanh toán. Vui lòng liên hệ quản trị viên.", "PAYMENT_NOT_CONFIGURED");
        }
    }

    private String hmac(String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(props.checksumKey().getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal(data.getBytes(StandardCharsets.UTF_8)));
        } catch (java.security.GeneralSecurityException e) {
            throw new IllegalStateException("Không tạo được chữ ký HMAC-SHA256", e);
        }
    }

    private static String text(Object value) {
        return value == null ? null : String.valueOf(value);
    }
}
