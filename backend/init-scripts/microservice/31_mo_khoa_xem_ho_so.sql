-- Mở khóa xem hồ sơ ứng viên 24 giờ (27/10/2026): mỗi ngày nhà tuyển dụng xem tối đa 10 hồ sơ mới ở mục Tìm ứng viên;
-- trả 10.000 đ qua payOS thì xem không giới hạn trong 24 giờ kể từ lúc tiền về. Chạy lại nhiều lần được.

BEGIN;

-- Giao dịch không còn chỉ là phí đăng tin: kind = job_fee (phí đăng tin, như cũ) hoặc candidate_pass (mở khóa xem hồ sơ,
-- không gắn với tin nào nên job_id, tier để trống)
ALTER TABLE payment.payments ADD COLUMN IF NOT EXISTS kind VARCHAR(20) NOT NULL DEFAULT 'job_fee';
ALTER TABLE payment.payments DROP CONSTRAINT IF EXISTS payments_kind_check;
ALTER TABLE payment.payments ADD CONSTRAINT payments_kind_check CHECK (kind IN ('job_fee', 'candidate_pass'));
ALTER TABLE payment.payments ALTER COLUMN job_id DROP NOT NULL;
ALTER TABLE payment.payments ALTER COLUMN tier DROP NOT NULL;
ALTER TABLE payment.payments DROP CONSTRAINT IF EXISTS chk_payments_job_fee;
ALTER TABLE payment.payments ADD CONSTRAINT chk_payments_job_fee
    CHECK (kind <> 'job_fee' OR (job_id IS NOT NULL AND tier IS NOT NULL));
CREATE INDEX IF NOT EXISTS idx_payments_company_kind ON payment.payments (company_id, kind, status);

-- Các lần mở khóa đã trả tiền (recruitment-service ghi khi nhận sự kiện payment.paid loại candidate_pass)
CREATE TABLE IF NOT EXISTS recruitment.candidate_passes (
    id          BIGSERIAL PRIMARY KEY,
    company_id  BIGINT NOT NULL REFERENCES recruitment.companies(user_id) ON DELETE CASCADE,
    payment_id  BIGINT NOT NULL UNIQUE,
    starts_at   TIMESTAMPTZ NOT NULL,
    expires_at  TIMESTAMPTZ NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_candidate_passes_company ON recruitment.candidate_passes (company_id, expires_at DESC);

COMMIT;
