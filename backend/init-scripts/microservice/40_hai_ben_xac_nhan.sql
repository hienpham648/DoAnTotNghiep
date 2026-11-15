-- Hai bên cùng xác nhận "đã làm xong" rồi mới đánh giá (13/11/2026). Không còn mốc tự coi là xong sau một thời gian.
-- Một bên bấm thì bên kia có 7 ngày để bấm theo, quá hạn tự coi như đã bấm. Sau đó hai bên có 7 ngày để đánh giá,
-- đánh giá ẩn tới khi cả hai cùng viết hoặc hết hạn.
--
-- Lần làm việc có từ trước giữ kết quả theo quy tắc cũ:
-- 1) Lần làm việc đã coi là xong theo quy tắc cũ (nhà tuyển dụng đã bấm, hoặc đã quá 14 ngày sau khi nhận, hoặc đã có
--    đánh giá) được ghi là nhà tuyển dụng xác nhận vào lúc đó.
UPDATE review.works w
SET employer_done_at = COALESCE(w.student_done_at, w.since + interval '14 days')
WHERE w.employer_done_at IS NULL
  AND (w.student_done_at IS NOT NULL OR w.since + interval '14 days' <= now()
       OR EXISTS (SELECT 1 FROM review.reviews r WHERE r.work_id = w.id));
-- 2) Các lần đó coi như sinh viên cũng đã xác nhận cùng lúc, để đánh giá cũ vẫn hiện như trước.
UPDATE review.works SET student_done_at = employer_done_at
WHERE employer_done_at IS NOT NULL AND student_done_at IS NULL;
