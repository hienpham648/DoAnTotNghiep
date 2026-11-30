package vn.viecsv.assistant;

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Làm sạch câu trả lời của AI trước khi gửi cho web và app. Người dùng chỉ biết tên mục trên menu, nên đường dẫn trang
 * viết trần ("tại /employer/candidates"), tên công cụ và dấu ` bị bỏ đi, dù lời dặn trong câu lệnh đã cấm AI viết ra.
 * Liên kết markdown [chữ](đường dẫn) được giữ nguyên vì web và app chỉ hiện phần chữ.
 */
final class ReplyCleaner {

    private static final Pattern LINK = Pattern.compile("\\[[^\\]\\n]+]\\([^)\\s]+\\)");
    private static final String PATH = "`?/(?:student|employer|admin|jobs|companies|guide|messages)\\b(?:[/?][\\w/?=&%.:-]*[\\w/])?`?";
    private static final String LEAD = "(?:(?:tại|ở)(?: đường dẫn| địa chỉ)?[ \\t]+|(?:đường dẫn|địa chỉ)[ \\t]+)?";
    /** Cả cụm trong ngoặc chỉ nói về đường dẫn: " (tại /student/profile)". */
    private static final Pattern IN_BRACKETS = Pattern.compile("[ \\t]*\\([ \\t]*" + LEAD + PATH + "[ \\t]*\\)",
            Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE);
    private static final Pattern BARE = Pattern.compile("(?:[ \\t]*(?<![\\p{L}])" + LEAD + "|[ \\t]*)(?<![\\p{L}\\p{N}/.])" + PATH + "(?:,[ \\t]*(?=\\p{Ll}))?",
            Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE);
    private static final Pattern TOOL = Pattern.compile("[ \\t]*\\(?`?\\b(?:search_jobs|get_job_detail|get_my_profile)\\b`?\\)?");

    private ReplyCleaner() {
    }

    static String clean(String reply) {
        if (reply == null) {
            return null;
        }
        // Cất liên kết markdown ra chỗ riêng để không bị bỏ nhầm đường dẫn bên trong
        List<String> links = new ArrayList<>();
        Matcher m = LINK.matcher(reply);
        StringBuilder kept = new StringBuilder();
        while (m.find()) {
            m.appendReplacement(kept, "\u0001" + links.size() + "\u0001");
            links.add(m.group());
        }
        m.appendTail(kept);
        String text = IN_BRACKETS.matcher(kept).replaceAll("");
        text = BARE.matcher(text).replaceAll("");
        text = TOOL.matcher(text).replaceAll("");
        text = text.replace("`", "").replaceAll("\\([ \\t]*,[ \\t]*", "(").replaceAll("[ \\t]*\\([ \\t]*\\)", "");
        for (int i = 0; i < links.size(); i++) {
            text = text.replace("\u0001" + i + "\u0001", links.get(i));
        }
        return text;
    }
}
