-- Loại tài khoản sinh viên: email trường (.edu.vn) là sinh viên (suy ra từ email, không lưu);
-- email khác chọn "Đã tốt nghiệp" (graduate, có thể ghi trường và năm tốt nghiệp) hoặc "Tự do" (free).
ALTER TABLE identity.student_profiles ADD COLUMN IF NOT EXISTS profile_kind varchar(10);
ALTER TABLE identity.student_profiles ADD COLUMN IF NOT EXISTS graduation_year smallint;
ALTER TABLE recruitment.student_profiles ADD COLUMN IF NOT EXISTS profile_kind varchar(10);
ALTER TABLE recruitment.student_profiles ADD COLUMN IF NOT EXISTS graduation_year smallint;
