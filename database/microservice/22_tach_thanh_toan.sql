-- Tách phần thanh toán phí đăng tin ra payment-service (23/10/2026), schema "payment".
-- Bảng payments được chuyển schema, dữ liệu giữ nguyên. payment-service không đọc bảng của dịch vụ khác nên:
--   - mỗi giao dịch lưu sẵn tên tin và tên công ty lúc tạo giao dịch (job_title, company_name);
--   - bỏ khóa ngoại sang recruitment.jobs, recruitment.companies (giữ cột job_id, company_id để tra cứu);
--   - hai cột kiểu ENUM của schema recruitment đổi sang chữ, kiểm tra giá trị bằng CHECK.
-- Chạy một lần, khi các dịch vụ đang tắt:
--   psql -U postgres -d viecsv -f 22_tach_thanh_toan.sql

BEGIN;

CREATE SCHEMA IF NOT EXISTS payment;

ALTER TABLE recruitment.payments
    ADD COLUMN job_title    VARCHAR(200),
    ADD COLUMN company_name VARCHAR(200);
UPDATE recruitment.payments p
SET job_title = j.title, company_name = c.company_name
FROM recruitment.jobs j
JOIN recruitment.companies c ON c.user_id = j.company_id
WHERE j.id = p.job_id;
ALTER TABLE recruitment.payments
    ALTER COLUMN job_title SET NOT NULL,
    ALTER COLUMN company_name SET NOT NULL;

ALTER TABLE recruitment.payments
    DROP CONSTRAINT payments_job_id_fkey,
    DROP CONSTRAINT payments_company_id_fkey;

ALTER TABLE recruitment.payments ALTER COLUMN status DROP DEFAULT;
ALTER TABLE recruitment.payments
    ALTER COLUMN tier TYPE VARCHAR(20) USING tier::text,
    ALTER COLUMN status TYPE VARCHAR(20) USING status::text;
ALTER TABLE recruitment.payments
    ALTER COLUMN status SET DEFAULT 'pending',
    ADD CONSTRAINT payments_tier_check CHECK (tier IN ('standard', 'featured', 'urgent')),
    ADD CONSTRAINT payments_status_check CHECK (status IN ('pending', 'paid', 'cancelled', 'expired'));

ALTER TABLE recruitment.payments SET SCHEMA payment;

COMMIT;
