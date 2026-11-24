package vn.viecsv.identity.dossier;

import static org.assertj.core.api.Assertions.assertThat;

import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.List;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import javax.imageio.ImageIO;
import javax.xml.parsers.DocumentBuilderFactory;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.junit.jupiter.api.Test;
import vn.viecsv.identity.cvbuilder.CvPdf;
import vn.viecsv.identity.dossier.DossierExport.Piece;
import vn.viecsv.identity.dossier.ResumeDocument.Row;

/** Xuất hồ sơ: file Word hợp lệ, PDF gộp đủ trang (ảnh và PDF), xoay ảnh đúng chiều theo EXIF. */
class DossierExportTest {

    private static ResumeDocument sample() {
        return new ResumeDocument("TP. Hồ Chí Minh", LocalDate.of(2026, 11, 24))
                .add("I. THÔNG TIN CÁ NHÂN", List.of(new Row("Họ và tên", "Nguyễn Văn <A> & B"), new Row("Email", "a@b.vn"),
                        new Row("Quê quán", null)))
                .add("V. GIỚI THIỆU BẢN THÂN", List.of(new Row(null, "Dòng một\nDòng hai")));
    }

    private static byte[] png(int w, int h, Color c) throws IOException {
        BufferedImage img = new BufferedImage(w, h, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = img.createGraphics();
        g.setColor(c);
        g.fillRect(0, 0, w, h);
        g.dispose();
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        ImageIO.write(img, "png", out);
        return out.toByteArray();
    }

    private static int pages(byte[] pdf) throws IOException {
        try (PDDocument d = Loader.loadPDF(pdf)) {
            return d.getNumberOfPages();
        }
    }

    @Test
    void dongKhongCoGiaTriBiBoKhoiLyLich() {
        assertThat(sample().sections().get(0).rows()).extracting(Row::label).containsExactly("Họ và tên", "Email");
    }

    @Test
    void fileWordLaGoiNenCoXmlHopLeVaChuDaDuocThoatKyTu() throws Exception {
        byte[] docx = sample().docx();
        String documentXml = null;
        try (ZipInputStream zip = new ZipInputStream(new ByteArrayInputStream(docx))) {
            ZipEntry e;
            while ((e = zip.getNextEntry()) != null) {
                byte[] bytes = zip.readAllBytes();
                // Mọi phần trong gói đều phải là XML đọc được
                DocumentBuilderFactory.newInstance().newDocumentBuilder().parse(new ByteArrayInputStream(bytes));
                if (e.getName().equals("word/document.xml")) {
                    documentXml = new String(bytes, StandardCharsets.UTF_8);
                }
            }
        }
        assertThat(documentXml).contains("SƠ YẾU LÝ LỊCH").contains("Nguyễn Văn &lt;A&gt; &amp; B").contains("Dòng hai");
        assertThat(documentXml).doesNotContain("<A>");
    }

    @Test
    void htmlLyLichLaXhtmlHopLe() throws Exception {
        String html = sample().html();
        DocumentBuilderFactory.newInstance().newDocumentBuilder().parse(new ByteArrayInputStream(html.getBytes(StandardCharsets.UTF_8)));
        assertThat(html).contains("Độc lập - Tự do - Hạnh phúc").contains("ngày 24 tháng 11 năm 2026");
    }

    @Test
    void pdfGopCoTrangLyLichVaTungGiayTo() throws Exception {
        CvPdf cvPdf = new CvPdf();
        DossierExport export = new DossierExport(null, null, null, null, null, cvPdf);
        byte[] resume = cvPdf.render(sample().html());
        byte[] other = cvPdf.render(sample().html());
        List<Piece> pieces = List.of(
                new Piece("so-yeu-ly-lich.pdf", null, resume, DossierFiles.PDF),
                new Piece("cccd-mat-truoc.png", "Căn cước công dân, mặt trước", png(1600, 1000, Color.LIGHT_GRAY), DossierFiles.PNG),
                new Piece("giay-kham-suc-khoe.pdf", "Giấy khám sức khỏe", other, DossierFiles.PDF));
        byte[] merged = export.mergePdf(pieces);
        assertThat(pages(merged)).isEqualTo(pages(resume) + 1 + pages(other));
    }

    @Test
    void anhDocKhongRaPdfThiBaoLoiRoRang() {
        CvPdf cvPdf = new CvPdf();
        DossierExport export = new DossierExport(null, null, null, null, null, cvPdf);
        byte[] broken = "%PDF-1.4 khong phai pdf that".getBytes(StandardCharsets.UTF_8);
        org.assertj.core.api.Assertions.assertThatThrownBy(() -> export.mergePdf(List.of(
                new Piece("giay-kham-suc-khoe.pdf", "Giấy khám sức khỏe", broken, DossierFiles.PDF))))
                .hasMessageContaining("Không ghép được file PDF");
    }

    @Test
    void anhLonDuocThuNhoVaChuyenThanhJpeg() throws Exception {
        byte[] big = png(4000, 3000, Color.BLUE);
        byte[] fixed = ImageFix.normalize(big);
        BufferedImage img = ImageIO.read(new ByteArrayInputStream(fixed));
        assertThat(Math.max(img.getWidth(), img.getHeight())).isEqualTo(1800);
        assertThat(fixed[0] & 0xFF).isEqualTo(0xFF);
        assertThat(fixed.length).isLessThan(big.length);
    }

    @Test
    void xoayAnhTheoThongTinExif() throws Exception {
        BufferedImage wide = new BufferedImage(40, 20, BufferedImage.TYPE_INT_RGB);
        assertThat(ImageFix.rotate(wide, 6).getWidth()).isEqualTo(20);
        assertThat(ImageFix.rotate(wide, 6).getHeight()).isEqualTo(40);
        assertThat(ImageFix.rotate(wide, 8).getWidth()).isEqualTo(20);
        assertThat(ImageFix.rotate(wide, 3).getWidth()).isEqualTo(40);
        assertThat(ImageFix.rotate(wide, 1)).isSameAs(wide);
    }

    @Test
    void docDuocTheOrientationTrongExif() {
        // JPEG tối giản: SOI, APP1 (Exif, TIFF little-endian, một mục Orientation = 6), rồi kết thúc
        byte[] jpeg = {
                (byte) 0xFF, (byte) 0xD8,
                (byte) 0xFF, (byte) 0xE1, 0x00, 0x22,
                'E', 'x', 'i', 'f', 0, 0,
                'I', 'I', 0x2A, 0x00, 0x08, 0x00, 0x00, 0x00,
                0x01, 0x00,
                0x12, 0x01, 0x03, 0x00, 0x01, 0x00, 0x00, 0x00, 0x06, 0x00, 0x00, 0x00,
                0x00, 0x00, 0x00, 0x00,
                (byte) 0xFF, (byte) 0xD9};
        assertThat(ImageFix.orientation(jpeg)).isEqualTo(6);
        assertThat(ImageFix.orientation(new byte[] {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xD9, 0, 0, 0, 0, 0, 0, 0, 0})).isEqualTo(1);
    }
}
