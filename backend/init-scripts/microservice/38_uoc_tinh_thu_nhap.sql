-- Ước tính thu nhập mỗi tuần: số giờ mỗi ca (bắt buộc khi trả lương theo giờ) và số buổi mỗi tuần (từ, đến).
-- Tin cũ để trống thì không hiện dòng ước tính.
ALTER TABLE recruitment.jobs ADD COLUMN IF NOT EXISTS hours_per_shift double precision;
ALTER TABLE recruitment.jobs ADD COLUMN IF NOT EXISTS days_min smallint;
ALTER TABLE recruitment.jobs ADD COLUMN IF NOT EXISTS days_max smallint;
