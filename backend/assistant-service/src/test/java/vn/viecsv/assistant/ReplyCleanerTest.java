package vn.viecsv.assistant;

import static org.junit.jupiter.api.Assertions.assertEquals;

import org.junit.jupiter.api.Test;

class ReplyCleanerTest {

    @Test
    void boDuongDanVietTranSauChuTai() {
        assertEquals("Hãy vào phần Tìm ứng viên.\nSau đó chọn một tin.",
                ReplyCleaner.clean("Hãy vào phần Tìm ứng viên tại `/employer/candidates`.\nSau đó chọn một tin."));
        assertEquals("Mở mục Tạo CV để làm CV.", ReplyCleaner.clean("Mở mục Tạo CV ở đường dẫn /student/cv-builder để làm CV."));
    }

    @Test
    void boDuongDanTrongNgoac() {
        assertEquals("Điền đủ Hồ sơ của tôi trước.", ReplyCleaner.clean("Điền đủ Hồ sơ của tôi (/student/profile) trước."));
        assertEquals("Vào Tìm ứng viên (miễn phí).", ReplyCleaner.clean("Vào Tìm ứng viên (/employer/candidates, miễn phí)."));
        assertEquals("Xem ở trang Tìm việc làm.", ReplyCleaner.clean("Xem ở trang Tìm việc làm (`/jobs?cv=none`)."));
    }

    @Test
    void boTenCongCuVaDauHuyen() {
        assertEquals("Mình đã tìm và thấy 2 tin.", ReplyCleaner.clean("Mình đã tìm `search_jobs` và thấy 2 tin."));
        assertEquals("Bấm Ứng tuyển.", ReplyCleaner.clean("Bấm `Ứng tuyển`."));
    }

    @Test
    void giuLienKetMarkdownVaChuBinhThuong() {
        String keep = "- [Nhân viên phục vụ](/jobs/12), lương 25.000 đ/giờ, ca sáng/chiều\n- [Tìm ứng viên](/employer/candidates)";
        assertEquals(keep, ReplyCleaner.clean(keep));
        assertEquals("Trang web https://viecsv.vn/jobs vẫn giữ.", ReplyCleaner.clean("Trang web https://viecsv.vn/jobs vẫn giữ."));
        assertEquals(null, ReplyCleaner.clean(null));
    }
}
