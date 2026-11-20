package vn.viecsv.review.review;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Arrays;
import java.util.List;
import org.junit.jupiter.api.Test;

/** Điểm trung bình tính trên mọi đánh giá đang hiển thị, kể cả khi chỉ có một đánh giá. */
class ReviewAverageTest {

    @Test
    void chuaCoDanhGiaThiKhongCoDiem() {
        assertThat(ReviewVisibility.average(List.of())).isNull();
    }

    @Test
    void motDanhGiaVanTinhDiem() {
        assertThat(ReviewVisibility.average(List.of(4))).isEqualTo(4.0);
    }

    @Test
    void trungBinhNhieuDanhGia() {
        assertThat(ReviewVisibility.average(List.of(5, 4))).isEqualTo(4.5);
    }

    @Test
    void lamTronMotChuSoThapPhan() {
        // (5 + 4 + 4) / 3 = 4,333... hiện 4,3
        assertThat(ReviewVisibility.average(List.of(5, 4, 4))).isEqualTo(4.3);
    }

    @Test
    void boQuaDanhGiaCuKhongChamTieuChi() {
        // Đánh giá cũ không có điểm tiêu chí (null) thì không tính vào trung bình tiêu chí
        assertThat(ReviewVisibility.average(Arrays.asList(5, null, 3))).isEqualTo(4.0);
    }
}
