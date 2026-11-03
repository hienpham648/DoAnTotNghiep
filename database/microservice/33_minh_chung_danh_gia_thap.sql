-- Nhà tuyển dụng chấm sinh viên từ 2 sao trở xuống phải gửi kèm 1–3 ảnh minh chứng (30/10/2026).
-- Ảnh lưu trong kho file dùng chung (uploads/review/evidence/<mã đánh giá>/), cột này giữ khóa các ảnh, cách nhau
-- bằng dấu phẩy. Chỉ quản trị viên, người viết và sinh viên bị đánh giá xem được ảnh. Chạy lại nhiều lần được:
--   psql -U postgres -d viecsv -f 33_minh_chung_danh_gia_thap.sql

ALTER TABLE review.reviews ADD COLUMN IF NOT EXISTS evidence_images VARCHAR(700);
