package vn.viecsv.gateway;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.viecsv.common.ErrorResponse;

/**
 * Câu trả lời thay thế khi dịch vụ phía sau không phản hồi (đang tắt, quá tải, hoặc mạch đang ngắt).
 * Web hiển thị thông báo này thay vì treo hoặc báo lỗi khó hiểu.
 */
@RestController
public class FallbackController {

    @RequestMapping("/fallback")
    public ResponseEntity<ErrorResponse> fallback() {
        return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                .body(new ErrorResponse("Hệ thống đang bận, vui lòng thử lại sau ít phút.", "SERVICE_UNAVAILABLE"));
    }
}
