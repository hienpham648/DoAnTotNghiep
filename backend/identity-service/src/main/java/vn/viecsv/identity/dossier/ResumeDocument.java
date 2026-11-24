package vn.viecsv.identity.dossier;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;

/**
 * Sơ yếu lý lịch của sinh viên theo mẫu hồ sơ giấy: dựng một lần thành các mục, rồi vẽ ra HTML (để đổi thành PDF)
 * hoặc Word (.docx, để tự sửa). Chỉ chứa những gì sinh viên tick khi xuất.
 */
final class ResumeDocument {

    /** Một dòng "nhãn: giá trị". Nhãn null là đoạn văn liền (ví dụ phần giới thiệu bản thân). */
    record Row(String label, String value) {
    }

    record Section(String heading, List<Row> rows) {
    }

    private final List<Section> sections = new ArrayList<>();
    private final String place;
    private final LocalDate date;

    ResumeDocument(String place, LocalDate date) {
        this.place = place;
        this.date = date;
    }

    ResumeDocument add(String heading, List<Row> rows) {
        List<Row> kept = rows.stream().filter(r -> r.value() != null && !r.value().isBlank()).toList();
        if (!kept.isEmpty()) {
            sections.add(new Section(heading, kept));
        }
        return this;
    }

    List<Section> sections() {
        return sections;
    }

    private String dateLine() {
        return (place == null || place.isBlank() ? "" : place + ", ") + "ngày " + date.getDayOfMonth() + " tháng "
                + date.getMonthValue() + " năm " + date.getYear();
    }

    // ---------------------------------------------------------------- HTML (cho PDF)

    /** HTML dạng XHTML hợp lệ (OpenHTMLtoPDF đọc như XML). */
    String html() {
        StringBuilder b = new StringBuilder();
        b.append("<html xmlns=\"http://www.w3.org/1999/xhtml\"><head><meta charset=\"UTF-8\"/><style>")
                .append("@page{size:A4;margin:18mm 18mm 18mm 20mm}")
                .append("body{font-family:'Be Vietnam Pro',sans-serif;font-size:10.5pt;color:#111;line-height:1.45}")
                .append(".c{text-align:center}.nation{font-weight:bold;font-size:10.5pt;margin:0}")
                .append(".motto{font-weight:bold;font-size:10.5pt;margin:2pt 0 14pt}")
                .append("h1{text-align:center;font-size:16pt;margin:0 0 14pt}")
                .append("h2{font-size:11pt;margin:14pt 0 5pt;border-bottom:1px solid #444;padding-bottom:2pt}")
                .append("table{width:100%;border-collapse:collapse}td{vertical-align:top;padding:2.5pt 0}")
                .append("td.l{width:34%;color:#333}p{margin:2pt 0}.sign{margin-top:22pt;text-align:right}")
                .append("</style></head><body>");
        b.append("<p class=\"c nation\">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</p>")
                .append("<p class=\"c motto\">Độc lập - Tự do - Hạnh phúc</p>")
                .append("<h1>SƠ YẾU LÝ LỊCH</h1>");
        for (Section s : sections) {
            b.append("<h2>").append(esc(s.heading())).append("</h2>");
            boolean table = s.rows().stream().anyMatch(r -> r.label() != null);
            if (table) {
                b.append("<table>");
                for (Row r : s.rows()) {
                    b.append("<tr><td class=\"l\">").append(r.label() == null ? "" : esc(r.label()))
                            .append("</td><td>").append(esc(r.value())).append("</td></tr>");
                }
                b.append("</table>");
            } else {
                for (Row r : s.rows()) {
                    b.append("<p>").append(esc(r.value()).replace("\n", "<br/>")).append("</p>");
                }
            }
        }
        b.append("<p style=\"margin-top:16pt\">Tôi xin cam đoan những thông tin trên là đúng sự thật.</p>")
                .append("<div class=\"sign\"><p><i>").append(esc(dateLine())).append("</i></p>")
                .append("<p><b>Người khai</b></p><p><i>(Ký, ghi rõ họ tên)</i></p></div>")
                .append("</body></html>");
        return b.toString();
    }

    // ---------------------------------------------------------------- Word (.docx)

    /**
     * File Word tối giản nhưng hợp lệ (gói .docx là file nén chứa XML). Tự viết thay vì thêm thư viện, vì chỉ cần
     * đoạn văn và bảng hai cột. Word, LibreOffice, Google Docs đều mở và sửa được.
     */
    byte[] docx() {
        StringBuilder d = new StringBuilder();
        d.append("<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>")
                .append("<w:document xmlns:w=\"http://schemas.openxmlformats.org/wordprocessingml/2006/main\"><w:body>");
        d.append(para("CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM", true, "center", 26, 0));
        d.append(para("Độc lập - Tự do - Hạnh phúc", true, "center", 26, 240));
        d.append(para("SƠ YẾU LÝ LỊCH", true, "center", 32, 240));
        for (Section s : sections) {
            d.append(para(s.heading(), true, "left", 24, 120));
            boolean table = s.rows().stream().anyMatch(r -> r.label() != null);
            if (table) {
                d.append("<w:tbl><w:tblPr><w:tblW w:w=\"5000\" w:type=\"pct\"/></w:tblPr>")
                        .append("<w:tblGrid><w:gridCol w:w=\"3200\"/><w:gridCol w:w=\"6400\"/></w:tblGrid>");
                for (Row r : s.rows()) {
                    d.append("<w:tr>").append(cell(r.label() == null ? "" : r.label(), 3200))
                            .append(cell(r.value(), 6400)).append("</w:tr>");
                }
                d.append("</w:tbl>");
            } else {
                for (Row r : s.rows()) {
                    for (String line : r.value().split("\n")) {
                        d.append(para(line, false, "left", 22, 60));
                    }
                }
            }
        }
        d.append(para("", false, "left", 22, 0));
        d.append(para("Tôi xin cam đoan những thông tin trên là đúng sự thật.", false, "left", 22, 120));
        d.append(para(dateLine(), false, "right", 22, 0));
        d.append(para("Người khai", true, "right", 22, 0));
        d.append(para("(Ký, ghi rõ họ tên)", false, "right", 22, 0));
        d.append("<w:sectPr><w:pgSz w:w=\"11906\" w:h=\"16838\"/>")
                .append("<w:pgMar w:top=\"1134\" w:right=\"1134\" w:bottom=\"1134\" w:left=\"1418\" w:header=\"708\" w:footer=\"708\" w:gutter=\"0\"/>")
                .append("</w:sectPr></w:body></w:document>");

        String contentTypes = "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>"
                + "<Types xmlns=\"http://schemas.openxmlformats.org/package/2006/content-types\">"
                + "<Default Extension=\"rels\" ContentType=\"application/vnd.openxmlformats-package.relationships+xml\"/>"
                + "<Default Extension=\"xml\" ContentType=\"application/xml\"/>"
                + "<Override PartName=\"/word/document.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml\"/>"
                + "</Types>";
        String rels = "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>"
                + "<Relationships xmlns=\"http://schemas.openxmlformats.org/package/2006/relationships\">"
                + "<Relationship Id=\"rId1\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument\" Target=\"word/document.xml\"/>"
                + "</Relationships>";
        try (ByteArrayOutputStream out = new ByteArrayOutputStream(); ZipOutputStream zip = new ZipOutputStream(out)) {
            put(zip, "[Content_Types].xml", contentTypes);
            put(zip, "_rels/.rels", rels);
            put(zip, "word/document.xml", d.toString());
            zip.finish();
            return out.toByteArray();
        } catch (IOException e) {
            throw new java.io.UncheckedIOException(e);
        }
    }

    private static void put(ZipOutputStream zip, String name, String content) throws IOException {
        zip.putNextEntry(new ZipEntry(name));
        zip.write(content.getBytes(StandardCharsets.UTF_8));
        zip.closeEntry();
    }

    private static String para(String text, boolean bold, String align, int halfPoints, int afterTwips) {
        return "<w:p><w:pPr><w:spacing w:after=\"" + afterTwips + "\"/><w:jc w:val=\"" + align + "\"/></w:pPr>"
                + run(text, bold, halfPoints) + "</w:p>";
    }

    private static String cell(String text, int width) {
        return "<w:tc><w:tcPr><w:tcW w:w=\"" + width + "\" w:type=\"dxa\"/></w:tcPr>"
                + "<w:p><w:pPr><w:spacing w:after=\"40\"/></w:pPr>" + run(text, false, 22) + "</w:p></w:tc>";
    }

    private static String run(String text, boolean bold, int halfPoints) {
        if (text == null || text.isEmpty()) {
            return "";
        }
        return "<w:r><w:rPr><w:rFonts w:ascii=\"Times New Roman\" w:hAnsi=\"Times New Roman\" w:cs=\"Times New Roman\"/>"
                + (bold ? "<w:b/>" : "") + "<w:sz w:val=\"" + halfPoints + "\"/></w:rPr><w:t xml:space=\"preserve\">"
                + esc(text) + "</w:t></w:r>";
    }

    static String esc(String s) {
        if (s == null) {
            return "";
        }
        StringBuilder b = new StringBuilder(s.length() + 16);
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            switch (c) {
                case '&' -> b.append("&amp;");
                case '<' -> b.append("&lt;");
                case '>' -> b.append("&gt;");
                case '"' -> b.append("&quot;");
                default -> {
                    // Bỏ ký tự điều khiển (XML không cho phép), giữ xuống dòng và tab
                    if (c >= 0x20 || c == '\n' || c == '\t') {
                        b.append(c);
                    }
                }
            }
        }
        return b.toString();
    }
}
