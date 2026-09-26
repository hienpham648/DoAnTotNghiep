package vn.viecsv.backend.job;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import vn.viecsv.backend.common.ApiException;

/**
 * Kiểm tra thành phố có trong danh mục (bảng cities) trước khi lưu, để báo lỗi rõ ràng.
 * Database cũng chặn bằng khóa ngoại nếu lọt qua.
 */
@Component
public class Cities {

    private final CityRepository cities;

    public Cities(CityRepository cities) {
        this.cities = cities;
    }

    /** Thành phố bắt buộc (tin tuyển dụng, tin tìm việc). */
    public String require(String city) {
        String c = city == null ? "" : city.trim();
        if (c.isEmpty() || !cities.existsByName(c)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Thành phố không có trong danh sách.");
        }
        return c;
    }

    /** Thành phố không bắt buộc (hồ sơ): trống thì trả null, có thì phải đúng danh mục. */
    public String optional(String city) {
        return city == null || city.isBlank() ? null : require(city);
    }
}
