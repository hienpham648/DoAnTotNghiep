-- =====================================================================
-- Bổ sung hồ sơ nhà tuyển dụng (chạy sau 01 → 06)
-- CSDL: PostgreSQL. Kết nối vào database datndatabase rồi chạy file này.
-- Chạy lại nhiều lần không sao, không mất dữ liệu.
-- =====================================================================

-- Email liên hệ hiển thị cho sinh viên, có thể khác email đăng nhập của tài khoản
ALTER TABLE companies ADD COLUMN IF NOT EXISTS contact_email VARCHAR(255) NULL;

COMMENT ON COLUMN companies.contact_email IS 'Email liên hệ tuyển dụng hiển thị công khai, có thể khác email đăng nhập';
