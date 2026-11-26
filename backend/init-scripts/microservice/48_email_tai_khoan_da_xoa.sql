-- Giữ lại email của tài khoản đã xóa để quản trị viên xem (26/11/2026).
-- Cột email của tài khoản đã xóa vẫn đổi thành địa chỉ không dùng được (để đăng ký lại được sau 90 ngày),
-- email thật chuyển sang cột deleted_email.
--
-- CHẠY TRƯỚC KHI TRIỂN KHAI MÃ MỚI: script chỉ thêm cột (mã cũ không đọc tới nên vẫn chạy bình thường), còn mã mới
-- đọc cột này nên chạy sau sẽ lỗi. Chạy lại nhiều lần được.
-- Tài khoản xóa từ trước không tự điền lại được vì trước đây chỉ lưu mã băm một chiều.

ALTER TABLE identity.users ADD COLUMN IF NOT EXISTS deleted_email character varying(255);
COMMENT ON COLUMN identity.users.deleted_email IS 'Email trước khi xóa tài khoản, chỉ quản trị viên xem được';
