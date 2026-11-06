-- Xác nhận đã làm xong: nhà tuyển dụng xác nhận sinh viên đã làm xong một lần làm việc.
-- Có giá trị ở cột này thì hai bên mới đánh giá nhau được (sinh viên không phải xác nhận gì).
SET search_path = recruitment;

ALTER TABLE applications ADD COLUMN employer_done_at TIMESTAMPTZ NULL;
ALTER TABLE candidate_picks ADD COLUMN employer_done_at TIMESTAMPTZ NULL;

-- Các lần làm việc đã có đánh giá từ trước khi có quy định này: coi như đã được xác nhận
UPDATE applications a SET employer_done_at = r.first_at
FROM (SELECT application_id, min(created_at) AS first_at FROM reviews WHERE application_id IS NOT NULL GROUP BY 1) r
WHERE a.id = r.application_id;

UPDATE candidate_picks p SET employer_done_at = r.first_at
FROM (SELECT pick_id, min(created_at) AS first_at FROM reviews WHERE pick_id IS NOT NULL GROUP BY 1) r
WHERE p.id = r.pick_id;
