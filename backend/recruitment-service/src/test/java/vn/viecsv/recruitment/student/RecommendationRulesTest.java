package vn.viecsv.recruitment.student;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;

import java.util.List;
import org.junit.jupiter.api.Test;

/**
 * Các quy tắc thuần của gợi ý việc làm: quy đổi độ gần về nghĩa (cosine của embedding Gemini) ra mức hợp ngành,
 * chuẩn hóa chữ tiếng Việt để so, và bảng từ khóa dự phòng khi chưa có vector.
 */
class RecommendationRulesTest {

    @Test
    void doGanDuoiMocThapThiKhongHop() {
        assertThat(RecommendationService.semanticFit(0.40, true)).isZero();
        assertThat(RecommendationService.semanticFit(0.52, true)).isZero();
    }

    @Test
    void doGanTuMocCaoTroLenThiHopTronVen() {
        assertThat(RecommendationService.semanticFit(0.68, true)).isEqualTo(1.0);
        assertThat(RecommendationService.semanticFit(0.90, true)).isEqualTo(1.0);
    }

    @Test
    void oGiuaHaiMocThiTinhTheoTiLe() {
        assertThat(RecommendationService.semanticFit(0.60, true)).isCloseTo(0.5, within(1e-9));
    }

    @Test
    void hoSoKhongCoNganhHocDungMocRieng() {
        // Tài khoản Tự do so bằng kỹ năng và giới thiệu nên độ gần cao hơn, dùng mốc 0,70 và 0,78
        assertThat(RecommendationService.semanticFit(0.68, false)).isZero();
        assertThat(RecommendationService.semanticFit(0.74, false)).isCloseTo(0.5, within(1e-9));
        assertThat(RecommendationService.semanticFit(0.80, false)).isEqualTo(1.0);
    }

    @Test
    void chuanHoaBoDauVaChuHoa() {
        assertThat(RecommendationService.normalize("Công Nghệ Thông Tin")).isEqualTo("cong nghe thong tin");
        assertThat(RecommendationService.normalize("Đồ họa")).isEqualTo("do hoa");
    }

    @Test
    void bangTuKhoaNhanRaNganhLapTrinh() {
        assertThat(RecommendationService.keywordCategories("Kỹ thuật phần mềm", List.of("Java"))).isNotEmpty();
    }

    @Test
    void khongCoNganhVaKyNangThiKhongCoGoiY() {
        assertThat(RecommendationService.keywordCategories(null, List.of())).isEmpty();
    }
}
