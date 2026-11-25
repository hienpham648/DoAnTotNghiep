-- Trạng thái "Đã hoàn thành" của đơn ứng tuyển (25/11/2026).
-- Công việc xong (hai bên bấm "Đã làm xong", hoặc một bên bấm và bên kia quá 7 ngày tự coi như đã bấm) thì đơn ứng tuyển
-- hiện "Đã hoàn thành". review-service báo qua sự kiện review.work_done, recruitment-service ghi vào applications.completed_at.
--
-- CHẠY TRƯỚC KHI TRIỂN KHAI MÃ MỚI: script chỉ thêm cột (mã cũ không đọc tới nên vẫn chạy bình thường), còn mã mới
-- đọc hai cột này nên chạy sau sẽ lỗi. Chạy lại nhiều lần được, trong một giao dịch.

BEGIN;

ALTER TABLE recruitment.applications ADD COLUMN IF NOT EXISTS completed_at timestamp with time zone;
COMMENT ON COLUMN recruitment.applications.completed_at IS 'Lúc công việc hoàn thành (hai bên xác nhận làm xong), review-service báo qua sự kiện review.work_done';

ALTER TABLE review.works ADD COLUMN IF NOT EXISTS done_announced_at timestamp with time zone;
COMMENT ON COLUMN review.works.done_announced_at IS 'Lúc đã báo recruitment-service lần làm việc hoàn thành (sự kiện review.work_done), NULL là chưa báo';

-- Những lần làm việc đã hoàn thành từ trước: ghi thẳng vào đơn và đánh dấu đã báo (không phát sự kiện)
CREATE TEMP TABLE _done ON COMMIT DROP AS
SELECT w.id AS work_id, w.source_id AS application_id,
       CASE
           WHEN w.employer_done_at IS NOT NULL AND w.student_done_at IS NOT NULL THEN greatest(w.employer_done_at, w.student_done_at)
           ELSE least(w.employer_done_at, w.student_done_at) + interval '7 days'
       END AS done_at
FROM review.works w
WHERE w.kind = 'application'
  AND (w.employer_done_at IS NOT NULL OR w.student_done_at IS NOT NULL)
  AND w.dispute_result IS DISTINCT FROM 'not_worked';

UPDATE recruitment.applications a
SET completed_at = d.done_at
FROM _done d
WHERE a.id = d.application_id AND d.done_at <= now() AND a.completed_at IS NULL;

UPDATE review.works w
SET done_announced_at = now()
FROM _done d
WHERE w.id = d.work_id AND d.done_at <= now() AND w.done_announced_at IS NULL;

COMMIT;
