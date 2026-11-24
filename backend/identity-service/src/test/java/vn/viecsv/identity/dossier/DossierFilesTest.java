package vn.viecsv.identity.dossier;

import static org.assertj.core.api.Assertions.assertThat;

import java.nio.charset.StandardCharsets;
import org.junit.jupiter.api.Test;

/** Quy tắc nhận file giấy tờ: loại file lấy từ byte đầu, CCCD không nhận PDF, tên file được làm sạch. */
class DossierFilesTest {

    private static String sniff(byte... head) {
        return DossierFiles.sniff(head, head.length);
    }

    @Test
    void nhanDangAnhJpegPngVaPdfTheoByteDau() {
        assertThat(sniff((byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0)).isEqualTo(DossierFiles.JPEG);
        assertThat(sniff((byte) 0x89, (byte) 'P', (byte) 'N', (byte) 'G', (byte) 0x0D, (byte) 0x0A, (byte) 0x1A, (byte) 0x0A))
                .isEqualTo(DossierFiles.PNG);
        byte[] pdf = "%PDF-1.7".getBytes(StandardCharsets.US_ASCII);
        assertThat(DossierFiles.sniff(pdf, pdf.length)).isEqualTo(DossierFiles.PDF);
    }

    @Test
    void fileKhacBiTuChoiDuNoiDuoiFileLaGi() {
        byte[] exe = "MZ\u0090\u0000".getBytes(StandardCharsets.ISO_8859_1);
        assertThat(DossierFiles.sniff(exe, exe.length)).isNull();
        byte[] gif = "GIF89a".getBytes(StandardCharsets.US_ASCII);
        assertThat(DossierFiles.sniff(gif, gif.length)).isNull();
        assertThat(sniff()).isNull();
    }

    @Test
    void chiVanBangVaGiayKhamNhanPdf() {
        assertThat(DossierFiles.allowsPdf(StudentDocument.DEGREE)).isTrue();
        assertThat(DossierFiles.allowsPdf(StudentDocument.HEALTH)).isTrue();
        assertThat(DossierFiles.allowsPdf(StudentDocument.ID_FRONT)).isFalse();
        assertThat(DossierFiles.allowsPdf(StudentDocument.ID_BACK)).isFalse();
    }

    @Test
    void chiNhanBonLoaiGiayTo() {
        assertThat(DossierFiles.isKind("degree")).isTrue();
        assertThat(DossierFiles.isKind("passport")).isFalse();
        assertThat(DossierFiles.isKind(null)).isFalse();
    }

    @Test
    void tenFileBoDuongDanVaKyTuLa() {
        assertThat(DossierFiles.cleanName("C:\\Users\\a\\Bằng đại học.pdf")).isEqualTo("Bằng đại học.pdf");
        assertThat(DossierFiles.cleanName("../../etc/passwd")).isEqualTo("passwd");
        assertThat(DossierFiles.cleanName("a<b>|c.jpg")).isEqualTo("abc.jpg");
        assertThat(DossierFiles.cleanName(null)).isEqualTo("giay-to");
    }

    @Test
    void tenFileXuatKhongDauNoiBangGachNgan() {
        assertThat(DossierFiles.slug("Nguyễn Văn Đạt")).isEqualTo("nguyen-van-dat");
        assertThat(DossierFiles.slug("   ")).isEqualTo("ho-so");
    }
}
