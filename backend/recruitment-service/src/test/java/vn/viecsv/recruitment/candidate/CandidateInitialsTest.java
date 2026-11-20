package vn.viecsv.recruitment.candidate;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

/** Thẻ ứng viên chưa mở hồ sơ chỉ hiện chữ cái đầu của họ tên, để giới hạn lượt xem hồ sơ có ý nghĩa. */
class CandidateInitialsTest {

    @Test
    void chiConChuCaiDau() {
        assertThat(CandidateService.initials("Phạm Quang Hiền")).isEqualTo("P. Q. H.");
    }

    @Test
    void giuDauTiengViet() {
        assertThat(CandidateService.initials("Đặng Hoàng Long")).isEqualTo("Đ. H. L.");
    }

    @Test
    void boKhoangTrangThua() {
        assertThat(CandidateService.initials("  lưu   phương thảo ")).isEqualTo("L. P. T.");
    }

    @Test
    void tenTrongThiGhiUngVien() {
        assertThat(CandidateService.initials(null)).isEqualTo("Ứng viên");
        assertThat(CandidateService.initials("   ")).isEqualTo("Ứng viên");
    }
}
