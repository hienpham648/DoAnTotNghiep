package vn.viecsv.gateway;

import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.Ordered;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

/**
 * Chỉ nhận kết nối WebSocket (/ws/**) từ trình duyệt đang mở đúng địa chỉ web của hệ thống (biến WEB_URL).
 *
 * <p>Việc này phải làm ở Gateway: Gateway không chuyển tiếp tiêu đề Origin sang dịch vụ phía sau, nên dịch vụ không
 * tự kiểm tra Origin được. Kết nối không có Origin (công cụ, không phải trình duyệt) vẫn được qua bước này nhưng
 * phải gửi token hợp lệ ở khung CONNECT mới dùng được, như mọi kết nối khác.
 */
@Component
public class WebSocketOriginFilter implements GlobalFilter, Ordered {

    private final List<String> allowed;

    public WebSocketOriginFilter(@Value("${WEB_URL:http://localhost:5173}") String webUrls) {
        this.allowed = Arrays.stream(webUrls.split(",")).map(WebSocketOriginFilter::normalize).filter(s -> !s.isEmpty()).toList();
    }

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        if (exchange.getRequest().getURI().getPath().startsWith("/ws/")) {
            String origin = exchange.getRequest().getHeaders().getOrigin();
            if (origin != null && !allowed.contains(normalize(origin))) {
                exchange.getResponse().setStatusCode(HttpStatus.FORBIDDEN);
                return exchange.getResponse().setComplete();
            }
        }
        return chain.filter(exchange);
    }

    private static String normalize(String url) {
        return url.trim().replaceAll("/+$", "").toLowerCase(Locale.ROOT);
    }

    @Override
    public int getOrder() {
        return Ordered.HIGHEST_PRECEDENCE;
    }
}
