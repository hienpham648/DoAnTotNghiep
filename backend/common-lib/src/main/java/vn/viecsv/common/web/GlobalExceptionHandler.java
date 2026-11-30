package vn.viecsv.common.web;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.HttpMediaTypeNotSupportedException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.multipart.MultipartException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.multipart.support.MissingServletRequestPartException;
import org.springframework.web.servlet.resource.NoResourceFoundException;
import vn.viecsv.common.ApiException;
import vn.viecsv.common.ErrorResponse;

/**
 * Chuyển mọi lỗi thành JSON dạng { "message": "..." } để web và app hiển thị thống nhất.
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(ApiException.class)
    public ResponseEntity<ErrorResponse> handleApi(ApiException ex) {
        return ResponseEntity.status(ex.getStatus()).body(new ErrorResponse(ex.getMessage(), ex.getCode()));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorResponse> handleValidation(MethodArgumentNotValidException ex) {
        // Lỗi ép kiểu mang câu tiếng Anh của thư viện ("Failed to convert..."), không đưa ra cho người dùng
        String message = ex.getBindingResult().getFieldErrors().stream()
                .findFirst()
                .filter(e -> !e.isBindingFailure() && e.getDefaultMessage() != null)
                .map(e -> e.getDefaultMessage())
                .orElse("Thông tin bạn nhập chưa hợp lệ. Vui lòng kiểm tra lại.");
        return ResponseEntity.badRequest().body(new ErrorResponse(message));
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ErrorResponse> handleUnreadable(HttpMessageNotReadableException ex) {
        return ResponseEntity.badRequest().body(new ErrorResponse("Dữ liệu gửi lên không đúng định dạng."));
    }

    // Tham số trên đường dẫn sai kiểu, ví dụ ?shifts=abc (không phải ca làm hợp lệ) hoặc /jobs/abc
    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ErrorResponse> handleTypeMismatch(MethodArgumentTypeMismatchException ex) {
        log.warn("Tham số {} sai kiểu: {}", ex.getName(), ex.getValue());
        return ResponseEntity.badRequest().body(new ErrorResponse("Đường dẫn hoặc lựa chọn không hợp lệ. Vui lòng tải lại trang và thử lại."));
    }

    // File tải lên vượt giới hạn trong application.yml (spring.servlet.multipart)
    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<ErrorResponse> handleTooLarge(MaxUploadSizeExceededException ex) {
        return ResponseEntity.badRequest().body(new ErrorResponse("File quá lớn. Mỗi file tối đa 5 MB."));
    }

    // Gửi yêu cầu tải file nhưng thiếu file hoặc sai định dạng multipart
    @ExceptionHandler({MissingServletRequestPartException.class, MultipartException.class})
    public ResponseEntity<ErrorResponse> handleMultipart(Exception ex) {
        return ResponseEntity.badRequest().body(new ErrorResponse("Vui lòng chọn file CV."));
    }

    // Hai yêu cầu cùng lúc vi phạm ràng buộc UNIQUE (ví dụ bấm Đăng ký 2 lần liên tiếp)
    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ErrorResponse> handleConflict(DataIntegrityViolationException ex) {
        log.warn("Vi phạm ràng buộc dữ liệu: {}", ex.getMostSpecificCause().getMessage());
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(new ErrorResponse("Dữ liệu bị trùng với bản ghi đã có. Vui lòng tải lại trang và thử lại."));
    }

    // Gọi tới đường dẫn không có API nào (ví dụ API đã bỏ). Trả 404 chứ không phải 500, để Gateway
    // không tính là dịch vụ gặp sự cố rồi ngắt mạch cả dịch vụ.
    @ExceptionHandler(NoResourceFoundException.class)
    public ResponseEntity<ErrorResponse> handleNotFound(NoResourceFoundException ex) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new ErrorResponse("Không tìm thấy chức năng này."));
    }

    // Gửi sai kiểu dữ liệu hoặc sai phương thức (ví dụ gửi form ảnh vào API chỉ nhận JSON): lỗi của bên gọi, trả 415 / 405
    // chứ không phải 500, cùng lý do như trên.
    @ExceptionHandler(HttpMediaTypeNotSupportedException.class)
    public ResponseEntity<ErrorResponse> handleMediaType(HttpMediaTypeNotSupportedException ex) {
        return ResponseEntity.status(HttpStatus.UNSUPPORTED_MEDIA_TYPE).body(new ErrorResponse("Dữ liệu gửi lên không đúng định dạng."));
    }

    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    public ResponseEntity<ErrorResponse> handleMethod(HttpRequestMethodNotSupportedException ex) {
        return ResponseEntity.status(HttpStatus.METHOD_NOT_ALLOWED).body(new ErrorResponse("Không hỗ trợ thao tác này."));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponse> handleOther(Exception ex) {
        log.error("Lỗi không mong muốn", ex);
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(new ErrorResponse("Hệ thống đang gặp sự cố, vui lòng thử lại sau."));
    }
}
