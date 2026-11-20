package vn.viecsv.recruitment.job;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import vn.viecsv.recruitment.job.JobEnums.EmploymentType;
import vn.viecsv.recruitment.job.JobEnums.JobTier;
import vn.viecsv.recruitment.job.JobEnums.SalaryUnit;

/**
 * Cách tính phí đăng tin: đơn giá mỗi ngày × số ngày hiển thị + phí ảnh (1.000 đ mỗi MB, làm tròn lên theo từng ảnh),
 * thấp nhất 2.000 đ. Tin thường đầu tiên miễn phí khi hiển thị tối đa 7 ngày và không đăng ảnh.
 */
class JobFeesTest {

    private static final long MB = 1024L * 1024;

    /** Một tin tuyển dụng tối thiểu để thử, hạn nộp sau hôm nay (days - 1) ngày, tức hiển thị đúng days ngày. */
    static Job job(JobTier tier, int days) {
        return new Job(null, null, "Phục vụ", "Mô tả", null, null, "TP. Hồ Chí Minh", "12 Lê Lợi",
                25_000, 30_000, SalaryUnit.hour, 2, JobFees.today().plusDays(days - 1L), null, null, Set.of(),
                EmploymentType.part_time, tier, false, Instant.now());
    }

    @Nested
    class PhiAnh {
        @Test
        void khongDangAnhThiKhongTinh() {
            assertThat(JobFees.imageFee(List.of())).isZero();
        }

        @Test
        void anhDuoi1MBVanTinh1000d() {
            assertThat(JobFees.imageFee(List.of(300_000L))).isEqualTo(1_000);
        }

        @Test
        void anhDung1MBTinh1000d() {
            assertThat(JobFees.imageFee(List.of(MB))).isEqualTo(1_000);
        }

        @Test
        void anh1Phay2MBLamTronLen2000d() {
            assertThat(JobFees.imageFee(List.of((long) (1.2 * MB)))).isEqualTo(2_000);
        }

        @Test
        void lamTronTheoTungAnhChuKhongCongDonRoiMoiLamTron() {
            // 3 ảnh 0,2 + 0,3 + 0,4 MB, tổng 0,9 MB, nhưng mỗi ảnh tính 1.000 đ
            assertThat(JobFees.imageFee(List.of((long) (0.2 * MB), (long) (0.3 * MB), (long) (0.4 * MB))))
                    .isEqualTo(3_000);
        }

        @Test
        void baAnhKichThuocKhacNhau() {
            // 0,4 MB = 1, 0,9 MB = 1, 2,1 MB = 3, tổng 5 MB
            assertThat(JobFees.imageFee(List.of((long) (0.4 * MB), (long) (0.9 * MB), (long) (2.1 * MB))))
                    .isEqualTo(5_000);
        }
    }

    @Nested
    class PhiDangTin {
        @Test
        void donGiaTheoLoaiTin() {
            assertThat(JobFees.fee(JobTier.standard, 10, List.of())).isEqualTo(10_000);
            assertThat(JobFees.fee(JobTier.featured, 10, List.of())).isEqualTo(15_000);
            assertThat(JobFees.fee(JobTier.urgent, 10, List.of())).isEqualTo(20_000);
        }

        @Test
        void congThemPhiAnh() {
            // tin thường 7 ngày + 2 ảnh 0,5 MB = 7.000 + 2.000
            assertThat(JobFees.fee(JobTier.standard, 7, List.of(MB / 2, MB / 2))).isEqualTo(9_000);
        }

        @Test
        void phiThapNhat2000d() {
            assertThat(JobFees.fee(JobTier.standard, 1, List.of())).isEqualTo(JobFees.MIN_FEE);
        }
    }

    @Nested
    class SoNgayHienThi {
        @Test
        void tinhCaHaiNgay() {
            assertThat(JobFees.days(JobFees.today())).isEqualTo(1);
            assertThat(JobFees.days(JobFees.today().plusDays(6))).isEqualTo(7);
        }

        @Test
        void toiDa90Ngay() {
            assertThat(JobFees.days(JobFees.today().plusYears(2))).isEqualTo(JobFees.MAX_DAYS);
        }

        @Test
        void hanNopDaQuaVanTinhItNhat1Ngay() {
            assertThat(JobFees.days(LocalDate.of(2020, 1, 1))).isEqualTo(1);
        }
    }

    @Nested
    class TinMienPhi {
        @Test
        void tinThuong7NgayKhongAnhDuocMienPhi() {
            assertThat(JobFees.freeEligible(job(JobTier.standard, 7))).isTrue();
        }

        @Test
        void qua7NgayKhongDuocMienPhi() {
            assertThat(JobFees.freeEligible(job(JobTier.standard, 8))).isFalse();
        }

        @Test
        void coAnhKhongDuocMienPhi() {
            Job j = job(JobTier.standard, 7);
            j.setImageEntries(List.of("anh-1.jpg:300000"));
            assertThat(JobFees.freeEligible(j)).isFalse();
        }

        @Test
        void tinNoiBatKhongDuocMienPhi() {
            assertThat(JobFees.freeEligible(job(JobTier.featured, 3))).isFalse();
        }
    }
}
