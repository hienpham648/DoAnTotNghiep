package vn.viecsv.common;

/**
 * Nhận biết email trường đại học Việt Nam (đuôi .edu.vn).
 * Tài khoản chỉ hoạt động sau khi nhập đúng mã OTP gửi về email, nên sinh viên đăng ký bằng email có đuôi này
 * đã chứng minh mình sở hữu email trường và được gắn huy hiệu "Sinh viên".
 */
public final class SchoolEmail {

    private static final String SUFFIX = ".edu.vn";

    private SchoolEmail() {
    }

    public static boolean isSchool(String email) {
        if (email == null) {
            return false;
        }
        String e = email.trim().toLowerCase();
        int at = e.indexOf('@');
        return at > 0 && e.endsWith(SUFFIX) && e.length() > at + 1 + SUFFIX.length();
    }
}
