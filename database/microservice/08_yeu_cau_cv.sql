-- Tin tuyển dụng có yêu cầu CV hay không. Nhà tuyển dụng chọn khi đăng tin; sinh viên lọc được
-- "Việc không cần CV". Tin yêu cầu CV thì sinh viên phải có file CV trong hồ sơ mới ứng tuyển được.
SET search_path = recruitment;

-- Tin cũ mặc định là không cần CV (trước đây không tin nào bắt buộc CV)
ALTER TABLE jobs ADD COLUMN cv_required BOOLEAN NOT NULL DEFAULT false;

COMMENT ON COLUMN jobs.cv_required IS 'true: ứng viên phải có file CV mới ứng tuyển được; false: việc không cần CV';
