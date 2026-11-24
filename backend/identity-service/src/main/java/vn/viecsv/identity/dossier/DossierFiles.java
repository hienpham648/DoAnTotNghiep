package vn.viecsv.identity.dossier;

import java.util.Set;

/**
 * Quy tắc về file giấy tờ: nhận loại nào, đặt tên và đuôi file ra sao. Tách riêng để kiểm thử.
 */
public final class DossierFiles {

    public static final int MAX_BYTES = 5 * 1024 * 1024;
    public static final int MAX_DEGREES = 10;

    public static final String JPEG = "image/jpeg";
    public static final String PNG = "image/png";
    public static final String PDF = "application/pdf";

    /** Loại giấy tờ nhận PDF: văn bằng, giấy khám sức khỏe. CCCD chỉ nhận ảnh. */
    private static final Set<String> PDF_KINDS = Set.of(StudentDocument.DEGREE, StudentDocument.HEALTH);

    private DossierFiles() {
    }

    /**
     * Xác định loại file bằng các byte đầu (không tin tên file, không tin Content-Type do trình duyệt gửi).
     * Trả null nếu không phải JPG, PNG, PDF.
     */
    public static String sniff(byte[] head, int read) {
        if (read >= 3 && (head[0] & 0xFF) == 0xFF && (head[1] & 0xFF) == 0xD8 && (head[2] & 0xFF) == 0xFF) {
            return JPEG;
        }
        if (read >= 8 && (head[0] & 0xFF) == 0x89 && head[1] == 'P' && head[2] == 'N' && head[3] == 'G') {
            return PNG;
        }
        if (read >= 5 && head[0] == '%' && head[1] == 'P' && head[2] == 'D' && head[3] == 'F' && head[4] == '-') {
            return PDF;
        }
        return null;
    }

    public static boolean allowsPdf(String kind) {
        return PDF_KINDS.contains(kind);
    }

    public static boolean isKind(String kind) {
        return StudentDocument.DEGREE.equals(kind) || StudentDocument.ID_FRONT.equals(kind)
                || StudentDocument.ID_BACK.equals(kind) || StudentDocument.HEALTH.equals(kind);
    }

    public static String extension(String contentType) {
        return switch (contentType) {
            case PNG -> "png";
            case PDF -> "pdf";
            default -> "jpg";
        };
    }

    /** Bỏ đường dẫn và ký tự lạ trong tên file gốc, giữ tiếng Việt, tối đa 100 ký tự. */
    public static String cleanName(String original) {
        String name = original == null ? "" : original.replace('\\', '/');
        name = name.substring(name.lastIndexOf('/') + 1).replaceAll("[\\p{Cntrl}\"<>|:*?]", "").trim();
        if (name.length() > 100) {
            name = name.substring(0, 100);
        }
        return name.isBlank() ? "giay-to" : name;
    }

    /** Chữ không dấu, thường, nối bằng dấu gạch ngắn: dùng đặt tên file xuất ("Nguyễn Văn A" thành "nguyen-van-a"). */
    public static String slug(String s) {
        String noMarks = java.text.Normalizer.normalize(s == null ? "" : s.toLowerCase(java.util.Locale.ROOT),
                java.text.Normalizer.Form.NFD).replaceAll("\\p{M}", "").replace('đ', 'd');
        String slug = noMarks.replaceAll("[^a-z0-9]+", "-").replaceAll("^-+|-+$", "");
        return slug.isEmpty() ? "ho-so" : (slug.length() > 40 ? slug.substring(0, 40) : slug);
    }
}
