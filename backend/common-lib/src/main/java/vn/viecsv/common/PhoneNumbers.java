package vn.viecsv.common;

/**
 * Kiểm tra số điện thoại liên hệ. Không bắt buộc số Việt Nam, nhưng chặn số sai rõ ràng.
 * Cho phép khoảng trắng, dấu chấm, gạch ngang, ngoặc để dễ đọc (ví dụ "090 123 4567", "+1 (415) 555-0100").
 * Sau khi bỏ các ký tự đó, số hợp lệ khi:
 * - Bắt đầu bằng "+": mã nước và số thuê bao, tổng 8 đến 15 chữ số theo chuẩn E.164, chữ số đầu khác 0.
 *   Riêng +84 (Việt Nam) thì phần sau phải đúng như số trong nước bỏ số 0 đầu.
 * - Bắt đầu bằng "0" (số trong nước Việt Nam): di động 10 số đầu 03, 05, 07, 08, 09,
 *   hoặc số cố định 11 số đầu 02. Số di động cũ 11 số (01x) đã bị đổi từ năm 2018 nên không nhận.
 * Mọi dạng khác (không có + hay 0 ở đầu, quá ngắn, quá dài) đều không hợp lệ.
 */
public final class PhoneNumbers {

    private PhoneNumbers() {}

    /** Bỏ các ký tự trình bày, chỉ giữ chữ số và dấu + ở đầu. */
    public static String compact(String phone) {
        if (phone == null) return "";
        String s = phone.trim().replaceAll("[\\s.()-]", "");
        return s;
    }

    public static boolean isValid(String phone) {
        String s = compact(phone);
        if (s.startsWith("+")) {
            String digits = s.substring(1);
            if (!digits.matches("[1-9][0-9]{7,14}")) return false;
            if (digits.startsWith("84")) return isVietnamDomestic("0" + digits.substring(2));
            return true;
        }
        return isVietnamDomestic(s);
    }

    private static boolean isVietnamDomestic(String s) {
        return s.matches("0[35789][0-9]{8}") || s.matches("02[0-9]{9}");
    }
}
