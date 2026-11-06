package vn.viecsv.common.client;

import java.net.URI;
import java.time.Duration;
import java.util.Map;
import java.util.function.Function;
import java.util.function.Supplier;
import io.github.resilience4j.circuitbreaker.CircuitBreakerConfig;
import io.github.resilience4j.timelimiter.TimeLimiterConfig;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.cloud.circuitbreaker.resilience4j.Resilience4JCircuitBreakerFactory;
import org.springframework.cloud.client.ServiceInstance;
import org.springframework.cloud.client.circuitbreaker.CircuitBreaker;
import org.springframework.cloud.client.circuitbreaker.CircuitBreakerFactory;
import org.springframework.cloud.client.loadbalancer.LoadBalancerClient;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpStatus;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.util.UriBuilder;
import vn.viecsv.common.ApiException;
import vn.viecsv.common.ErrorResponse;

/**
 * Gọi REST nội bộ sang một dịch vụ khác (đường dẫn /internal/..., Gateway không cho bên ngoài gọi vào).
 *
 * - Mỗi lời gọi hỏi Eureka một bản đang chạy của dịch vụ kia (chia tải khi chạy nhiều bản).
 * - Thời gian chờ ngắn và có ngắt mạch: dịch vụ kia không trả lời thì báo lỗi 503 "hệ thống đang bận" ngay,
 *   không để yêu cầu của người dùng treo.
 * - Dịch vụ kia trả lỗi 4xx (ví dụ 404 không tìm thấy, 400 dữ liệu sai) thì báo lại đúng lỗi đó cho người dùng.
 *
 * Không phải bean dùng chung: dịch vụ nào cần gọi dịch vụ khác thì tự tạo một đối tượng cho mỗi dịch vụ đích.
 */
public class InternalClient {

    private static final Logger log = LoggerFactory.getLogger(InternalClient.class);

    private final String service;
    private final LoadBalancerClient loadBalancer;
    private final RestClient http;
    private final CircuitBreaker breaker;

    /**
     * @param service     tên dịch vụ đích trong Eureka, ví dụ "recruitment-service"
     * @param readTimeout thời gian chờ câu trả lời tối đa
     */
    public InternalClient(String service, LoadBalancerClient loadBalancer, CircuitBreakerFactory<?, ?> breakers,
                          Duration readTimeout) {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(1));
        factory.setReadTimeout(readTimeout);
        this.service = service;
        this.loadBalancer = loadBalancer;
        this.http = RestClient.builder().requestFactory(factory).build();
        // Bộ ngắt mạch Resilience4J mặc định cắt mọi lời gọi quá 1 giây: nới theo thời gian chờ của dịch vụ đích
        // (ví dụ payment-service hỏi cổng thanh toán bên ngoài mất vài giây), cộng thêm thời gian kết nối.
        // Dịch vụ đích chưa đăng ký với Eureka (đang khởi động) thì không tính là lỗi để mở mạch.
        if (breakers instanceof Resilience4JCircuitBreakerFactory r4j) {
            r4j.configure(b -> b
                    .timeLimiterConfig(TimeLimiterConfig.custom().timeoutDuration(readTimeout.plusSeconds(2)).build())
                    .circuitBreakerConfig(CircuitBreakerConfig.custom().ignoreExceptions(NoInstance.class).build()),
                    service);
        }
        this.breaker = breakers.create(service);
    }

    public <T> T get(String path, Class<T> type, Object... vars) {
        return call(() -> http.get().uri(url(path, vars)).retrieve().body(type));
    }

    public <T> T get(String path, ParameterizedTypeReference<T> type, Object... vars) {
        return call(() -> http.get().uri(url(path, vars)).retrieve().body(type));
    }

    /** GET kèm tham số truy vấn (?a=1&b=2); tham số có giá trị null thì bỏ qua. */
    public <T> T get(String path, Map<String, ?> query, Class<T> type) {
        return call(() -> http.get().uri(withQuery(path, query)).retrieve().body(type));
    }

    public <T> T post(String path, Object body, Class<T> type, Object... vars) {
        return call(() -> {
            var spec = http.post().uri(url(path, vars));
            if (body != null) {
                spec.body(body);
            }
            return spec.retrieve().body(type);
        });
    }

    /** Chưa có bản nào của dịch vụ đích đăng ký với Eureka. */
    private static final class NoInstance extends IllegalStateException {
        NoInstance(String message) {
            super(message);
        }
    }

    /** Lỗi 4xx của dịch vụ kia: trả ra ngoài bộ ngắt mạch để không bị tính là dịch vụ gặp sự cố. */
    private record ClientError(RestClientResponseException error) {
    }

    @SuppressWarnings("unchecked")
    private <T> T call(Supplier<T> request) {
        Object result = breaker.run(() -> {
            try {
                return request.get();
            } catch (RestClientResponseException r) {
                if (r.getStatusCode().is4xxClientError()) {
                    return new ClientError(r);
                }
                throw r;
            }
        }, (Function<Throwable, Object>) this::unavailable);
        if (result instanceof ClientError(RestClientResponseException r)) {
            // Lỗi do dữ liệu (ví dụ 404, 400): dịch vụ kia vẫn chạy bình thường, báo lại đúng lỗi cho người dùng
            ErrorResponse body = null;
            try {
                body = r.getResponseBodyAs(ErrorResponse.class);
            } catch (RuntimeException ignored) {
                // thân lỗi không phải JSON: dùng câu chung
            }
            String message = body != null && body.message() != null ? body.message() : "Yêu cầu không hợp lệ.";
            throw new ApiException(HttpStatus.valueOf(r.getStatusCode().value()), message, body == null ? null : body.code());
        }
        return (T) result;
    }

    private Object unavailable(Throwable error) {
        log.warn("{} không trả lời: {}", service, error.getMessage());
        throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE,
                "Hệ thống đang bận, vui lòng thử lại sau ít phút.", "SERVICE_UNAVAILABLE");
    }

    private URI url(String path, Object... vars) {
        return org.springframework.web.util.UriComponentsBuilder.fromUriString(baseUrl() + path)
                .buildAndExpand(vars).encode().toUri();
    }

    private URI withQuery(String path, Map<String, ?> query) {
        UriBuilder b = org.springframework.web.util.UriComponentsBuilder.fromUriString(baseUrl() + path);
        query.forEach((k, v) -> {
            if (v != null) {
                b.queryParam(k, v);
            }
        });
        return b.build();
    }

    /** Địa chỉ một bản đang chạy của dịch vụ đích, lấy từ danh bạ Eureka. */
    private String baseUrl() {
        ServiceInstance instance = loadBalancer.choose(service);
        if (instance == null) {
            throw new NoInstance("Không có bản " + service + " nào đang chạy");
        }
        return instance.getUri().toString();
    }
}
