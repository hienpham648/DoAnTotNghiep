-- Theo dõi hồ sơ theo trạng thái do nhà tuyển dụng gắn, làm theo cách của TopCV (23/10/2026).
-- Nhà tuyển dụng gắn cho từng hồ sơ: đã xem xét, đã phỏng vấn, đã tuyển dụng (= nhận), đã từ chối.
-- Lời mời phỏng vấn gửi qua email do nhà tuyển dụng tự soạn (không hẹn lịch trên trang).
-- Sinh viên thấy trạng thái đó và biết nhà tuyển dụng nào đã xem hồ sơ của mình, xem lúc nào.
-- Chạy một lần, khi các dịch vụ đang tắt:
--   psql -U postgres -d viecsv -f 25_phong_van.sql

BEGIN;

ALTER TABLE recruitment.applications
    -- Lần đầu nhà tuyển dụng mở danh sách ứng viên có đơn này
    ADD COLUMN IF NOT EXISTS viewed_at            TIMESTAMPTZ,
    -- Trạng thái nhà tuyển dụng gắn khi hồ sơ còn chờ: reviewed (đã xem xét), interviewed (đã phỏng vấn);
    -- null là chưa gắn. Được nhận / từ chối vẫn ghi ở cột status như trước.
    ADD COLUMN IF NOT EXISTS stage                VARCHAR(20),
    ADD COLUMN IF NOT EXISTS stage_at             TIMESTAMPTZ,
    -- Lần gần nhất nhà tuyển dụng gửi email mời phỏng vấn
    ADD COLUMN IF NOT EXISTS interview_invited_at TIMESTAMPTZ;

ALTER TABLE recruitment.applications DROP CONSTRAINT IF EXISTS chk_applications_stage;
ALTER TABLE recruitment.applications
    ADD CONSTRAINT chk_applications_stage CHECK (stage IN ('reviewed', 'interviewed'));

-- Bản thử ngày 23/10/2026 hẹn lịch phỏng vấn ngay trên trang đã bỏ: xóa các cột của bản đó nếu có
DROP INDEX IF EXISTS recruitment.idx_applications_interview;
ALTER TABLE recruitment.applications
    DROP CONSTRAINT IF EXISTS chk_applications_interview_mode,
    DROP CONSTRAINT IF EXISTS chk_applications_interview_state,
    DROP COLUMN IF EXISTS interview_at,
    DROP COLUMN IF EXISTS interview_mode,
    DROP COLUMN IF EXISTS interview_place,
    DROP COLUMN IF EXISTS interview_note,
    DROP COLUMN IF EXISTS interview_state,
    DROP COLUMN IF EXISTS interview_reply,
    DROP COLUMN IF EXISTS interview_reminded_at;

-- Đơn đã được duyệt trước đây thì coi như nhà tuyển dụng đã xem lúc duyệt
UPDATE recruitment.applications SET viewed_at = coalesce(reviewed_at, created_at)
WHERE status IN ('accepted', 'rejected') AND viewed_at IS NULL;

-- Trang "Nhà tuyển dụng xem hồ sơ" của sinh viên
CREATE INDEX IF NOT EXISTS idx_applications_viewed ON recruitment.applications (student_id, viewed_at DESC)
    WHERE viewed_at IS NOT NULL;

COMMIT;
