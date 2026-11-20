package vn.viecsv.common;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

/** Email trường (.edu.vn, .udn.vn) được gắn nhãn Sinh viên và ưu tiên khi nhà tuyển dụng tìm ứng viên. */
class SchoolEmailTest {

    @ParameterizedTest(name = "email trường: {0}")
    @ValueSource(strings = {
            "22632341.hien@student.iuh.edu.vn",
            "anh.nm1001@student.tdtu.edu.vn",
            "sv@hcmus.edu.vn",
            "102200123@sv1.dut.udn.vn",   // Đại học Đà Nẵng
            "  SV@Student.IUH.EDU.VN  ",  // khoảng trắng, chữ hoa
    })
    void laEmailTruong(String email) {
        assertThat(SchoolEmail.isSchool(email)).isTrue();
    }

    @ParameterizedTest(name = "không phải email trường: {0}")
    @ValueSource(strings = {
            "phamquanghien648@gmail.com",
            "abc@yahoo.com",
            "abc@edu.vn",            // phải có tên miền con trước .edu.vn
            "abc@udn.vn",
            "abc@fakeedu.vn",        // đuôi "edu.vn" nhưng không có dấu chấm phía trước
            "edu.vn",                // không có @
            "@student.iuh.edu.vn",   // không có phần tên
    })
    void khongPhaiEmailTruong(String email) {
        assertThat(SchoolEmail.isSchool(email)).isFalse();
    }

    @Test
    void nullKhongPhaiEmailTruong() {
        assertThat(SchoolEmail.isSchool(null)).isFalse();
    }
}
