-- Ảnh minh chứng kèm báo xấu tin tuyển dụng (15/11/2026): tối đa 3 ảnh, khóa ảnh trong kho file cách nhau bằng dấu phẩy.
-- Chỉ quản trị viên xem được ảnh. Chạy lại nhiều lần được.
ALTER TABLE moderation.job_reports ADD COLUMN IF NOT EXISTS image_keys character varying(700);
