package vn.viecsv.backend.common;

import org.springframework.http.HttpStatus;

/**
 * Lỗi nghiệp vụ trả về cho client, kèm mã HTTP và thông báo tiếng Việt hiển thị được cho người dùng.
 * {@code code} (không bắt buộc) là mã máy đọc được, để web xử lý riêng (ví dụ: EMAIL_NOT_VERIFIED).
 */
public class ApiException extends RuntimeException {

    private final HttpStatus status;
    private final String code;

    public ApiException(HttpStatus status, String message) {
        this(status, message, null);
    }

    public ApiException(HttpStatus status, String message, String code) {
        super(message);
        this.status = status;
        this.code = code;
    }

    public HttpStatus getStatus() {
        return status;
    }

    public String getCode() {
        return code;
    }
}
