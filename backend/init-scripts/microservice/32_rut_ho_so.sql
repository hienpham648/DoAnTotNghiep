-- Sinh viên rút hồ sơ ứng tuyển (30/10/2026): rút được khi đơn chưa có kết quả, bắt buộc nêu lý do,
-- nhà tuyển dụng được báo kèm lý do. Đơn đã rút giữ trạng thái cancelled như trước, thêm lúc rút và lý do.
-- Chạy lại nhiều lần được:
--   psql -U postgres -d viecsv -f 32_rut_ho_so.sql

BEGIN;

ALTER TABLE recruitment.applications
    ADD COLUMN IF NOT EXISTS cancelled_at  TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS cancel_reason VARCHAR(200);

COMMIT;
