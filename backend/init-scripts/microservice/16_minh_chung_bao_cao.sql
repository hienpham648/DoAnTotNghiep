-- Báo cáo đánh giá kèm ảnh minh chứng (08/10/2026).
-- Người bị đánh giá khi báo cáo được viết tường thuật dài hơn (tới 1000 ký tự) và gửi kèm tối đa 3 ảnh.
-- Chạy: psql -U postgres -d viecsv -f 16_minh_chung_bao_cao.sql

SET search_path = recruitment;

ALTER TABLE reviews
  ALTER COLUMN report_reason TYPE VARCHAR(1000),
  -- Khóa của các ảnh minh chứng trong kho lưu file, cách nhau bằng dấu phẩy; NULL là không kèm ảnh
  ADD COLUMN report_images VARCHAR(700) NULL;
