package vn.viecsv.review.work;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;
import java.time.Instant;
import org.junit.jupiter.api.Test;

/**
 * Quy tắc "Đã làm xong" và hạn đánh giá: bên nào bấm trước cũng được, bên kia có 7 ngày để bấm theo
 * (quá hạn tự coi như đã bấm). Làm xong là lúc bên sau bấm. Từ lúc làm xong, hai bên có 7 ngày để đánh giá.
 */
class WorkTest {

    private static final Instant T0 = Instant.parse("2026-11-01T08:00:00Z");

    private static Work work() {
        return new Work(Work.APPLICATION, 1L, null, null, "Phục vụ ca tối", T0, T0, "part_time");
    }

    private static Instant day(int n) {
        return T0.plus(Duration.ofDays(n));
    }

    @Test
    void chuaAiBamThiChuaXongVaChuaDanhGiaDuoc() {
        Work w = work();
        assertThat(w.doneAt()).isNull();
        assertThat(w.isDone(day(100))).isFalse();
        assertThat(w.isReviewOpen(day(100))).isFalse();
    }

    @Test
    void haiBenCungBamThiXongLucBenSauBam() {
        Work w = work();
        w.confirmDone(true, day(10));   // nhà tuyển dụng bấm ngày 10
        w.confirmDone(false, day(12));  // sinh viên bấm theo ngày 12
        assertThat(w.doneAt()).isEqualTo(day(12));
        assertThat(w.isDone(day(11))).isFalse();
        assertThat(w.isDone(day(12))).isTrue();
    }

    @Test
    void sinhVienBamTruocCungDuoc() {
        Work w = work();
        w.confirmDone(false, day(5));
        w.confirmDone(true, day(6));
        assertThat(w.doneAt()).isEqualTo(day(6));
        assertThat(w.firstConfirmedAt()).isEqualTo(day(5));
    }

    @Test
    void benKiaKhongBamTrong7NgayThiTuCoiNhuDaBam() {
        Work w = work();
        w.confirmDone(true, day(10));
        // Sinh viên không bấm: tự coi là xong sau 7 ngày, để một bên không chặn được việc đánh giá
        assertThat(w.doneAt()).isEqualTo(day(17));
        assertThat(w.isDone(day(16))).isFalse();
        assertThat(w.isDone(day(17))).isTrue();
    }

    @Test
    void bamLaiKhongDoiMocDaGhi() {
        Work w = work();
        w.confirmDone(true, day(10));
        w.confirmDone(true, day(20));
        assertThat(w.getEmployerDoneAt()).isEqualTo(day(10));
        assertThat(w.confirmedBy(true)).isTrue();
        assertThat(w.confirmedBy(false)).isFalse();
    }

    @Test
    void hanDanhGia7NgaySauKhiXong() {
        Work w = work();
        w.confirmDone(true, day(10));
        w.confirmDone(false, day(10));
        assertThat(w.reviewDeadline()).isEqualTo(day(17));
        assertThat(w.isReviewOpen(day(9))).isFalse();   // chưa làm xong
        assertThat(w.isReviewOpen(day(10))).isTrue();
        assertThat(w.isReviewOpen(day(16))).isTrue();
        assertThat(w.isReviewOpen(day(17))).isFalse();  // hết hạn
    }
}
