package vn.viecsv.identity.cvbuilder;

import java.util.ArrayList;
import java.util.List;
import vn.viecsv.identity.cvbuilder.CvContent.Item;

/**
 * Ba mẫu CV, viết bằng XHTML + CSS. Cùng một đoạn HTML vừa hiện xem trước trên web (trong khung iframe), vừa được
 * OpenHTMLtoPDF đổi thành file PDF, nên bản xem trước và file PDF giống nhau.
 *
 * - classic: một cột, trắng đen, họ tên căn giữa.
 * - modern: cột màu tím bên trái (liên hệ, kỹ năng, chứng chỉ), nội dung chính bên phải.
 * - photo: phần đầu có ảnh đại diện, tiêu đề mục màu xanh lục.
 *
 * Phần CSS trong @media screen chỉ dùng cho bản xem trước (OpenHTMLtoPDF dựng PDF theo media print). Cột màu của mẫu
 * modern trong PDF là hình nền của trang giấy (một ảnh PNG 1 điểm màu tím kéo giãn), để phủ cả phần lề trên dưới
 * và lặp lại ở mọi trang.
 * Mọi chữ người dùng nhập đều được thoát ký tự HTML.
 */
final class CvTemplates {

    private CvTemplates() {
    }

    private static final String BASE_CSS = """
            @page { size: A4; margin: 15mm 0 14mm 0; }
            body { margin: 0; font-family: 'Be Vietnam Pro', sans-serif; font-size: 10pt; color: #1f2937; line-height: 1.45; }
            h2 { font-size: 10.5pt; text-transform: uppercase; letter-spacing: 0.06em; margin: 13pt 0 6pt; padding-bottom: 2pt; }
            .item { margin-bottom: 7pt; page-break-inside: avoid; }
            .time { float: right; color: #6b7280; font-size: 9pt; margin-left: 8pt; }
            .title { font-weight: 700; }
            .sub { color: #4b5563; }
            .desc { margin-top: 2pt; }
            .skill { display: inline-block; border: 0.8pt solid #d1d5db; border-radius: 3pt; padding: 1pt 6pt; margin: 0 4pt 4pt 0; font-size: 9pt; }
            .empty { color: #9ca3af; }
            @media screen {
              html { background: #e5e7eb; }
              body { padding: 12px 0; }
              .sheet { position: relative; width: 210mm; min-height: 297mm; margin: 0 auto; background: #ffffff; padding: 15mm 0 14mm 0;
                       box-shadow: 0 1px 6px rgba(0,0,0,0.18); box-sizing: border-box; overflow: hidden; }
            }
            """;

    private static final String CLASSIC_CSS = """
            .page { padding: 0 17mm; }
            .head { text-align: center; margin-bottom: 4pt; }
            .name { font-size: 21pt; font-weight: 700; color: #111827; }
            .position { font-size: 11pt; color: #374151; margin-top: 1pt; }
            .contact { color: #4b5563; font-size: 9pt; margin-top: 4pt; }
            h2 { color: #111827; border-bottom: 1.2pt solid #111827; }
            """;

    private static final String MODERN_CSS = """
            @page { background-image: url('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGOItr8IAAJkAWzOlbrzAAAAAElFTkSuQmCC');
                    background-repeat: no-repeat; background-size: 68mm 297mm; background-position: 0 0; }
            .stripe { display: none; }
            .side { float: left; width: 56mm; padding: 1mm 6mm 0 6mm; color: #ffffff; position: relative; z-index: 2; }
            .side .name { font-size: 18pt; font-weight: 700; line-height: 1.2; }
            .side .position { font-size: 10pt; color: #e4dcff; margin-top: 3pt; }
            .side h2 { color: #ffffff; border-bottom: 0.8pt solid #b9a8ff; }
            .side .label { color: #d4c8ff; font-size: 8.5pt; }
            .side .value { margin-bottom: 5pt; word-wrap: break-word; }
            .side .skill { border-color: #b9a8ff; color: #ffffff; }
            .side .sub, .side .time { color: #e4dcff; }
            .main { margin-left: 68mm; padding: 0 14mm 0 10mm; position: relative; z-index: 2; }
            .main h2 { color: #4c32b8; border-bottom: 1.2pt solid #c9bdfb; }
            @media screen { .stripe { display: block; position: absolute; top: 0; left: 0; width: 68mm; height: 100%; background: #5b3fd1; z-index: 0; } }
            """;

    private static final String PHOTO_CSS = """
            .page { padding: 0 17mm; }
            .head { width: 100%; border-collapse: collapse; margin-bottom: 4pt; }
            .head td { vertical-align: middle; }
            .photo { width: 30mm; height: 30mm; border: 1.5pt solid #0f766e; }
            .initial { width: 30mm; height: 30mm; background: #ccfbf1; color: #0f766e; font-size: 26pt; font-weight: 700;
                       text-align: center; line-height: 30mm; }
            .info { padding-left: 7mm; }
            .name { font-size: 21pt; font-weight: 700; color: #134e4a; }
            .position { font-size: 11pt; color: #0f766e; margin-top: 1pt; }
            .contact { color: #4b5563; font-size: 9pt; margin-top: 5pt; }
            h2 { color: #0f766e; border-bottom: 1.2pt solid #99f6e4; }
            """;

    /**
     * @param photo  ảnh đại diện dạng data URI (chỉ mẫu photo dùng); null thì hiện chữ cái đầu của tên
     * @param screen true: kèm phông chữ từ Google Fonts cho bản xem trước trên trình duyệt
     */
    static String render(CvContent cv, String photo, boolean screen) {
        String css = BASE_CSS + switch (cv.template()) {
            case "modern" -> MODERN_CSS;
            case "photo" -> PHOTO_CSS;
            default -> CLASSIC_CSS;
        };
        String body = switch (cv.template()) {
            case "modern" -> modern(cv);
            case "photo" -> photo(cv, photo);
            default -> classic(cv);
        };
        String font = screen
                ? "<link rel=\"stylesheet\" href=\"https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:ital,wght@0,400;0,700;1,400&amp;display=swap\"/>"
                : "";
        return "<!DOCTYPE html><html lang=\"vi\"><head><meta charset=\"utf-8\"/><title>" + esc(nameOf(cv)) + "</title>" + font
                + "<style>" + css + "</style></head><body><div class=\"sheet\">" + body + "</div></body></html>";
    }

    // ---------------------------------------------------------------- ba mẫu

    private static String classic(CvContent cv) {
        StringBuilder b = new StringBuilder("<div class=\"page\"><div class=\"head\">");
        b.append("<div class=\"name\">").append(esc(nameOf(cv))).append("</div>");
        if (cv.position() != null) b.append("<div class=\"position\">").append(esc(cv.position())).append("</div>");
        String contact = contactLine(cv);
        if (!contact.isEmpty()) b.append("<div class=\"contact\">").append(contact).append("</div>");
        b.append("</div>");
        mainSections(b, cv, true);
        return b.append("</div>").toString();
    }

    private static String modern(CvContent cv) {
        StringBuilder b = new StringBuilder("<div class=\"stripe\"></div><div class=\"side\">");
        b.append("<div class=\"name\">").append(esc(nameOf(cv))).append("</div>");
        if (cv.position() != null) b.append("<div class=\"position\">").append(esc(cv.position())).append("</div>");
        List<String[]> contacts = contacts(cv);
        if (!contacts.isEmpty()) {
            b.append("<h2>Liên hệ</h2>");
            for (String[] c : contacts) {
                b.append("<div class=\"label\">").append(c[0]).append("</div><div class=\"value\">").append(esc(c[1])).append("</div>");
            }
        }
        skills(b, cv);
        items(b, "Chứng chỉ", cv.certificates());
        b.append("</div><div class=\"main\">");
        mainSections(b, cv, false);
        return b.append("</div>").toString();
    }

    private static String photo(CvContent cv, String photo) {
        StringBuilder b = new StringBuilder("<div class=\"page\"><table class=\"head\"><tr><td style=\"width: 31mm;\">");
        if (photo != null) {
            b.append("<img class=\"photo\" src=\"").append(esc(photo)).append("\" alt=\"\"/>");
        } else {
            String n = nameOf(cv).strip();
            String initial = n.isEmpty() ? "?" : n.substring(n.lastIndexOf(' ') + 1, n.lastIndexOf(' ') + 2).toUpperCase();
            b.append("<div class=\"initial\">").append(esc(initial)).append("</div>");
        }
        b.append("</td><td class=\"info\"><div class=\"name\">").append(esc(nameOf(cv))).append("</div>");
        if (cv.position() != null) b.append("<div class=\"position\">").append(esc(cv.position())).append("</div>");
        String contact = contactLine(cv);
        if (!contact.isEmpty()) b.append("<div class=\"contact\">").append(contact).append("</div>");
        b.append("</td></tr></table>");
        mainSections(b, cv, true);
        return b.append("</div>").toString();
    }

    // ---------------------------------------------------------------- các mục

    /** withSideItems: mẫu một cột thì kỹ năng, chứng chỉ cũng nằm ở cột chính. */
    private static void mainSections(StringBuilder b, CvContent cv, boolean withSideItems) {
        boolean any = false;
        if (cv.objective() != null) {
            b.append("<h2>Mục tiêu nghề nghiệp</h2><div>").append(text(cv.objective())).append("</div>");
            any = true;
        }
        any |= items(b, "Học vấn", cv.education());
        any |= items(b, "Kinh nghiệm làm việc", cv.experience());
        any |= items(b, "Hoạt động", cv.activities());
        if (withSideItems) {
            any |= items(b, "Chứng chỉ", cv.certificates());
            any |= skills(b, cv);
        }
        if (!any) {
            b.append("<p class=\"empty\">Điền các mục ở bên trái để nội dung hiện trên CV.</p>");
        }
    }

    private static boolean items(StringBuilder b, String heading, List<Item> list) {
        if (list.isEmpty()) {
            return false;
        }
        b.append("<h2>").append(heading).append("</h2>");
        for (Item i : list) {
            b.append("<div class=\"item\">");
            if (i.time() != null) b.append("<span class=\"time\">").append(esc(i.time())).append("</span>");
            if (i.title() != null) b.append("<div class=\"title\">").append(esc(i.title())).append("</div>");
            if (i.subtitle() != null) b.append("<div class=\"sub\">").append(esc(i.subtitle())).append("</div>");
            if (i.description() != null) b.append("<div class=\"desc\">").append(text(i.description())).append("</div>");
            b.append("</div>");
        }
        return true;
    }

    private static boolean skills(StringBuilder b, CvContent cv) {
        if (cv.skills().isEmpty()) {
            return false;
        }
        b.append("<h2>Kỹ năng</h2><div>");
        cv.skills().forEach(s -> b.append("<span class=\"skill\">").append(esc(s)).append("</span> "));
        b.append("</div>");
        return true;
    }

    private static List<String[]> contacts(CvContent cv) {
        List<String[]> list = new ArrayList<>();
        if (cv.phone() != null) list.add(new String[]{"Điện thoại", cv.phone()});
        if (cv.email() != null) list.add(new String[]{"Email", cv.email()});
        if (cv.address() != null) list.add(new String[]{"Địa chỉ", cv.address()});
        if (cv.dateOfBirth() != null) list.add(new String[]{"Ngày sinh", cv.dateOfBirth()});
        return list;
    }

    private static String contactLine(CvContent cv) {
        return String.join(" · ", contacts(cv).stream().map(c -> esc(c[1])).toList());
    }

    private static String nameOf(CvContent cv) {
        return cv.fullName() == null ? "Họ và tên" : cv.fullName();
    }

    /** Thoát ký tự HTML, giữ xuống dòng. */
    private static String text(String s) {
        return esc(s).replace("\n", "<br/>");
    }

    static String esc(String s) {
        if (s == null) {
            return "";
        }
        StringBuilder b = new StringBuilder(s.length());
        for (char c : s.toCharArray()) {
            switch (c) {
                case '&' -> b.append("&amp;");
                case '<' -> b.append("&lt;");
                case '>' -> b.append("&gt;");
                case '"' -> b.append("&quot;");
                case '\'' -> b.append("&#39;");
                default -> {
                    // Bỏ ký tự điều khiển (trừ xuống dòng, tab) để XHTML luôn hợp lệ khi tạo PDF
                    if (c >= 0x20 || c == '\n' || c == '\t') b.append(c);
                }
            }
        }
        return b.toString();
    }
}
