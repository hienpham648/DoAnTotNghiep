-- Đánh giá công bằng hơn (23/10/2026), tham khảo Upwork, Airbnb, Glassdoor:
-- 1. Sinh viên xác nhận hoặc phản đối "đã làm xong"; nhà tuyển dụng không xác nhận sau 14 ngày thì sinh viên tự xác nhận.
-- 2. Đánh giá mù hai chiều: chỉ hiện khi cả hai bên đã gửi, hoặc khi hết hạn đánh giá (14 ngày sau khi làm xong).
-- 3. Người bị đánh giá viết một phản hồi công khai dưới đánh giá.
-- 4. Hai tiêu chí chấm riêng cho mỗi chiều; chấm 1–2 sao phải nêu lý do (kiểm tra ở review-service).
-- Chạy lại nhiều lần được.

BEGIN;

-- Lần làm việc: sinh viên tự xác nhận, sinh viên phản đối và kết quả quản trị viên xem xét
ALTER TABLE review.works ADD COLUMN IF NOT EXISTS student_done_at      TIMESTAMPTZ;
ALTER TABLE review.works ADD COLUMN IF NOT EXISTS disputed_at          TIMESTAMPTZ;
ALTER TABLE review.works ADD COLUMN IF NOT EXISTS dispute_note         VARCHAR(500);
ALTER TABLE review.works ADD COLUMN IF NOT EXISTS dispute_resolved_at  TIMESTAMPTZ;
ALTER TABLE review.works ADD COLUMN IF NOT EXISTS dispute_resolved_by  BIGINT;
-- worked: quản trị viên thấy sinh viên có đi làm; not_worked: sinh viên đúng là chưa đi làm
ALTER TABLE review.works ADD COLUMN IF NOT EXISTS dispute_result       VARCHAR(20);
ALTER TABLE review.works ADD COLUMN IF NOT EXISTS dispute_admin_note   VARCHAR(500);
ALTER TABLE review.works DROP CONSTRAINT IF EXISTS chk_works_dispute_result;
ALTER TABLE review.works ADD CONSTRAINT chk_works_dispute_result
    CHECK (dispute_result IS NULL OR dispute_result IN ('worked', 'not_worked'));
CREATE INDEX IF NOT EXISTS idx_works_disputed ON review.works (disputed_at) WHERE disputed_at IS NOT NULL;

-- Đánh giá: hai tiêu chí chấm riêng (null với đánh giá cũ) và phản hồi của người bị đánh giá
-- to_student: criterion1 = đúng giờ, criterion2 = thái độ
-- to_employer: criterion1 = trả lương đúng hẹn, criterion2 = công việc đúng mô tả
ALTER TABLE review.reviews ADD COLUMN IF NOT EXISTS criterion1 SMALLINT;
ALTER TABLE review.reviews ADD COLUMN IF NOT EXISTS criterion2 SMALLINT;
ALTER TABLE review.reviews ADD COLUMN IF NOT EXISTS reply      VARCHAR(500);
ALTER TABLE review.reviews ADD COLUMN IF NOT EXISTS replied_at TIMESTAMPTZ;
ALTER TABLE review.reviews DROP CONSTRAINT IF EXISTS chk_reviews_criteria;
ALTER TABLE review.reviews ADD CONSTRAINT chk_reviews_criteria
    CHECK ((criterion1 IS NULL OR criterion1 BETWEEN 1 AND 5) AND (criterion2 IS NULL OR criterion2 BETWEEN 1 AND 5));

COMMIT;
