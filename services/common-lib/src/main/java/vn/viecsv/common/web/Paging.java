package vn.viecsv.common.web;

import java.util.List;
import org.springframework.http.ResponseEntity;

/**
 * Phân trang cho các API trả danh sách. Phần thân vẫn là một mảng JSON như trước (bên gọi cũ không phải sửa);
 * tổng số dòng trên mọi trang nằm trong header X-Total-Count để web vẽ thanh chuyển trang.
 *
 * Quy ước tham số: page bắt đầu từ 1; không gửi page thì trả cả danh sách như trước.
 */
public final class Paging {

    public static final String TOTAL_HEADER = "X-Total-Count";
    public static final int MAX_SIZE = 100;

    private Paging() {
    }

    /** Số dòng mỗi trang, giới hạn trong khoảng 1 đến 100. */
    public static int size(int size) {
        return Math.clamp(size, 1, MAX_SIZE);
    }

    /** Chỉ số trang tính từ 0 (cho PageRequest) từ số trang tính từ 1 do web gửi. */
    public static int index(int page) {
        return Math.max(page, 1) - 1;
    }

    /** Một trang đã lấy sẵn từ database, kèm tổng số dòng. */
    public static <T> ResponseEntity<List<T>> of(List<T> items, long total) {
        return ResponseEntity.ok().header(TOTAL_HEADER, String.valueOf(total)).body(items);
    }

    /**
     * Cắt một trang từ danh sách đã có trong bộ nhớ. Dùng khi danh sách phải lọc bằng mã Java nên không
     * phân trang ngay trong câu truy vấn được. page = null: trả cả danh sách.
     */
    public static <T> ResponseEntity<List<T>> slice(List<T> all, Integer page, int size) {
        if (page == null) {
            return of(all, all.size());
        }
        int from = Math.min(index(page) * size(size), all.size());
        return of(all.subList(from, Math.min(from + size(size), all.size())), all.size());
    }
}
