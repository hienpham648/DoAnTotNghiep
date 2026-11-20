package vn.viecsv.common;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

/** Quy tắc số điện thoại liên hệ: số Việt Nam đúng độ dài, số nước ngoài dạng +mã nước. */
class PhoneNumbersTest {

    @ParameterizedTest(name = "nhận {0}")
    @ValueSource(strings = {
            "0901234567",        // di động 10 số đầu 09
            "0358765432",        // đầu 03
            "090 123 4567",      // có khoảng trắng
            "090.123.4567",      // có dấu chấm
            "090-123-4567",      // có gạch ngang
            "02838123456",       // số cố định 11 số đầu 02
            "+84901234567",      // dạng quốc tế của số Việt Nam
            "+84 90 123 4567",
            "+6591234567",       // Singapore
            "+1 (415) 555-0100", // Mỹ, có ngoặc
    })
    void soHopLe(String phone) {
        assertThat(PhoneNumbers.isValid(phone)).isTrue();
    }

    @ParameterizedTest(name = "chặn {0}")
    @ValueSource(strings = {
            "01212828230",       // di động cũ 11 số đầu 01x đã bị đổi từ năm 2018
            "12345678",          // không có 0 hay + ở đầu
            "0123",              // quá ngắn
            "09012345678",       // di động 11 số
            "0601234567",        // đầu 06 không phải đầu số di động
            "+0123456789",       // mã nước không bắt đầu bằng 0
            "+840121282823",     // +84 nhưng phần sau là số cũ
            "84901234567",       // thiếu dấu +
            "+1234567890123456", // quá 15 chữ số
            "",
            "abc",
    })
    void soKhongHopLe(String phone) {
        assertThat(PhoneNumbers.isValid(phone)).isFalse();
    }

    @org.junit.jupiter.api.Test
    void nullKhongHopLe() {
        assertThat(PhoneNumbers.isValid(null)).isFalse();
    }
}
