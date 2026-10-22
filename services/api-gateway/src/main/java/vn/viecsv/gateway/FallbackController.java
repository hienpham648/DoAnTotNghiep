package vn.viecsv.gateway;

import static org.springframework.cloud.gateway.support.ServerWebExchangeUtils.CIRCUITBREAKER_EXECUTION_EXCEPTION_ATTR;
import static org.springframework.cloud.gateway.support.ServerWebExchangeUtils.GATEWAY_ORIGINAL_REQUEST_URL_ATTR;

import java.net.URI;
import java.util.Set;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ServerWebExchange;
import vn.viecsv.common.ErrorResponse;

/**
 * Câu trả lời thay thế khi dịch vụ phía sau không phản hồi (đang tắt, quá tải, hoặc mạch đang ngắt).
 * Web hiển thị thông báo này thay vì treo hoặc báo lỗi khó hiểu. Lý do thật được ghi vào log để tra cứu.
 */
@RestController
public class FallbackController {

    private static final Logger log = LoggerFactory.getLogger(FallbackController.class);

    @RequestMapping("/fallback")
    public ResponseEntity<ErrorResponse> fallback(ServerWebExchange exchange) {
        Throwable error = exchange.getAttribute(CIRCUITBREAKER_EXECUTION_EXCEPTION_ATTR);
        Set<URI> urls = exchange.getAttribute(GATEWAY_ORIGINAL_REQUEST_URL_ATTR);
        log.warn("Trả \"hệ thống đang bận\" cho {}: {}", urls == null || urls.isEmpty() ? "?" : urls.iterator().next(),
                error == null ? "không rõ lý do" : error.getClass().getSimpleName() + ": " + error.getMessage());
        return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                .body(new ErrorResponse("Hệ thống đang bận, vui lòng thử lại sau ít phút.", "SERVICE_UNAVAILABLE"));
    }
}
