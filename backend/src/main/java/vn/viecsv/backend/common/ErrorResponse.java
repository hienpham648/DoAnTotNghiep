package vn.viecsv.backend.common;

import com.fasterxml.jackson.annotation.JsonInclude;

/**
 * Nội dung lỗi trả về: { "message": "...", "code": "..." } (code chỉ có khi cần).
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record ErrorResponse(String message, String code) {

    public ErrorResponse(String message) {
        this(message, null);
    }
}
