package vn.viecsv.common.mail;

import org.springframework.web.util.HtmlUtils;

/** Phần dùng chung cho nội dung email HTML của các dịch vụ. */
public final class EmailHtml {

    private EmailHtml() {
    }

    /**
     * Đoạn xem trước (preheader): Gmail, Outlook hiện đoạn này ngay sau dòng chủ đề ở hộp thư và thông báo trên điện
     * thoại; mở thư ra thì không thấy. Không có đoạn này, ứng dụng thư lấy chữ đầu thư (tên ViệcSV, tiêu đề) làm xem
     * trước nên chữ bị lặp. Phía sau chèn ký tự trống để ứng dụng không kéo phần chữ tiếp theo vào xem trước.
     * Đặt ở ngay đầu nội dung HTML.
     */
    public static String preheader(String text) {
        return "<div style=\"display:none;max-height:0;overflow:hidden;opacity:0;font-size:1px;line-height:1px;color:transparent\">"
                + HtmlUtils.htmlEscape(text) + "&#847;&zwnj;&nbsp;".repeat(90) + "</div>";
    }
}
