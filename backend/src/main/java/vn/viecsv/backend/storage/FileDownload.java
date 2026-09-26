package vn.viecsv.backend.storage;

import java.nio.charset.StandardCharsets;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import vn.viecsv.backend.common.ApiException;

/**
 * Trả file PDF về trình duyệt để xem ngay (inline), giữ đúng tên file tiếng Việt.
 */
public final class FileDownload {

    private FileDownload() {
    }

    public static ResponseEntity<Resource> pdf(Resource file, String fileName) {
        if (file == null || !file.exists()) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy file CV.");
        }
        ContentDisposition disposition = ContentDisposition.inline()
                .filename(fileName == null ? "CV.pdf" : fileName, StandardCharsets.UTF_8)
                .build();
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString())
                // Không cho trình duyệt lưu bộ nhớ đệm file cá nhân
                .header(HttpHeaders.CACHE_CONTROL, "private, no-store")
                .body(file);
    }
}
