package vn.viecsv.identity.cvbuilder;

import java.util.List;
import java.util.Objects;

/**
 * Nội dung một CV soạn trên web. Mục nào để trống thì không hiện trên CV.
 *
 * @param template   mẫu CV: classic, modern, photo
 * @param position   vị trí mong muốn, hiện dưới họ tên (ví dụ "Nhân viên bán hàng bán thời gian")
 * @param education  học vấn; kinh nghiệm, hoạt động, chứng chỉ cùng dạng Item
 */
public record CvContent(String template, String fullName, String position, String phone, String email, String address,
                        String dateOfBirth, String objective, List<Item> education, List<Item> experience,
                        List<Item> activities, List<Item> certificates, List<String> skills) {

    /**
     * Một dòng trong các mục nhiều dòng.
     *
     * @param title       tên chính (trường, vị trí làm việc, tên hoạt động, tên chứng chỉ)
     * @param subtitle    dòng phụ (ngành học, nơi làm việc, đơn vị tổ chức, nơi cấp)
     * @param time        thời gian, ghi tự do (ví dụ "09/2023 - nay")
     * @param description mô tả, nhiều dòng
     */
    public record Item(String title, String subtitle, String time, String description) {
    }

    public static final List<String> TEMPLATES = List.of("classic", "modern", "photo");
    private static final int MAX_ITEMS = 12;
    private static final int MAX_SKILLS = 30;
    private static final int SHORT = 150;
    private static final int LONG = 1500;

    /**
     * Bản đã làm sạch: bỏ khoảng trắng thừa, cắt chữ quá dài, bỏ dòng trống, giới hạn số dòng mỗi mục.
     * Mẫu không hợp lệ thì về "classic".
     */
    public CvContent clean() {
        return new CvContent(TEMPLATES.contains(template) ? template : "classic",
                cut(fullName, SHORT), cut(position, SHORT), cut(phone, 30), cut(email, SHORT), cut(address, 300),
                cut(dateOfBirth, 30), cut(objective, LONG),
                items(education), items(experience), items(activities), items(certificates),
                skills == null ? List.of() : skills.stream().map(s -> cut(s, 60)).filter(Objects::nonNull).distinct()
                        .limit(MAX_SKILLS).toList());
    }

    private static List<Item> items(List<Item> list) {
        if (list == null) {
            return List.of();
        }
        return list.stream().filter(Objects::nonNull)
                .map(i -> new Item(cut(i.title(), SHORT), cut(i.subtitle(), SHORT), cut(i.time(), 60), cut(i.description(), LONG)))
                .filter(i -> i.title() != null || i.subtitle() != null || i.description() != null)
                .limit(MAX_ITEMS).toList();
    }

    private static String cut(String s, int max) {
        if (s == null) {
            return null;
        }
        String t = s.replace("\r", "").strip();
        if (t.isEmpty()) {
            return null;
        }
        return t.length() > max ? t.substring(0, max) : t;
    }
}
