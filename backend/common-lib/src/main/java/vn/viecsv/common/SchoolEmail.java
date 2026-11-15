package vn.viecsv.common;

/**
 * Nhận biết email trường đại học Việt Nam: đuôi .edu.vn, và .udn.vn (Đại học Đà Nẵng, ví dụ sv1.dut.udn.vn).
 * Tài khoản chỉ hoạt động sau khi nhập đúng mã OTP gửi về email, nên sinh viên đăng ký bằng email có đuôi này
 * đã chứng minh mình sở hữu email trường và được gắn huy hiệu "Sinh viên".
 */
public final class SchoolEmail {

    private static final java.util.List<String> SUFFIXES = java.util.List.of(".edu.vn", ".udn.vn");

    private SchoolEmail() {
    }

    public static boolean isSchool(String email) {
        if (email == null) {
            return false;
        }
        String e = email.trim().toLowerCase();
        int at = e.indexOf('@');
        if (at <= 0) {
            return false;
        }
        // Đuôi phải nằm sau @ và còn tên miền phía trước: "@sv1.dut.udn.vn" được, "@udn.vn" thì không
        String domain = "." + e.substring(at + 1);
        return SUFFIXES.stream().anyMatch(s -> domain.endsWith(s) && domain.length() > s.length());
    }
}
