package vn.viecsv.recruitment.job;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import java.time.LocalDate;
import java.util.Set;
import org.junit.jupiter.api.Test;
import vn.viecsv.recruitment.job.JobEnums.EmploymentType;
import vn.viecsv.recruitment.job.JobEnums.JobTier;
import vn.viecsv.recruitment.job.JobEnums.SalaryUnit;

/**
 * Ước tính thu nhập mỗi tuần hiện trên thẻ việc làm: mức thấp = lương thấp nhất × số buổi ít nhất,
 * mức cao = lương cao nhất × số buổi nhiều nhất (theo giờ thì nhân thêm số giờ mỗi ca), làm tròn tới nghìn.
 */
class WeeklyIncomeTest {

    private static Job job(int min, int max, SalaryUnit unit) {
        return new Job(null, null, "Phục vụ", "Mô tả", null, null, "TP. Hồ Chí Minh", "12 Lê Lợi",
                min, max, unit, 1, LocalDate.now().plusDays(10), null, null, Set.of(),
                EmploymentType.part_time, JobTier.standard, false, Instant.now());
    }

    @Test
    void traTheoGio() {
        // 25.000 - 30.000 đ/giờ, 4 giờ mỗi ca, 3 - 5 buổi mỗi tuần
        Job j = job(25_000, 30_000, SalaryUnit.hour);
        j.setSchedule(4.0, 3, 5);
        assertThat(j.weeklyIncome()).containsExactly(300_000, 600_000);
    }

    @Test
    void traTheoCa() {
        // 120.000 - 150.000 đ/ca, 2 - 4 buổi mỗi tuần
        Job j = job(120_000, 150_000, SalaryUnit.shift);
        j.setSchedule(null, 2, 4);
        assertThat(j.weeklyIncome()).containsExactly(240_000, 600_000);
    }

    @Test
    void lamTronToiNghin() {
        // 22.500 đ/giờ × 3,5 giờ × 3 buổi = 236.250 đ, làm tròn 236.000 đ
        Job j = job(22_500, 22_500, SalaryUnit.hour);
        j.setSchedule(3.5, 3, 3);
        assertThat(j.weeklyIncome()).containsExactly(236_000, 236_000);
    }

    @Test
    void traTheoThangKhongUocTinh() {
        Job j = job(3_000_000, 4_000_000, SalaryUnit.month);
        j.setSchedule(null, 3, 5);
        assertThat(j.weeklyIncome()).isNull();
    }

    @Test
    void traTheoGioMaThieuSoGioMoiCaKhongUocTinh() {
        Job j = job(25_000, 30_000, SalaryUnit.hour);
        j.setSchedule(null, 3, 5);
        assertThat(j.weeklyIncome()).isNull();
    }

    @Test
    void tinCuChuaCoSoBuoiKhongUocTinh() {
        assertThat(job(25_000, 30_000, SalaryUnit.hour).weeklyIncome()).isNull();
    }
}
