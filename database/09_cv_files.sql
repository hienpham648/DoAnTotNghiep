-- =====================================================================
-- File CV (PDF) của sinh viên (chạy sau 01 → 08)
-- CSDL: PostgreSQL. Kết nối vào database datndatabase rồi chạy file này.
-- Chạy lại nhiều lần không sao, không mất dữ liệu.
--
-- File không lưu trong database, chỉ lưu "khóa" (đường dẫn trong kho lưu trữ):
-- hiện là thư mục backend/uploads, sau này có thể chuyển sang S3 / Cloudinary.
-- =====================================================================

-- CV hiện tại trong hồ sơ sinh viên (cột cv_url, cv_file_name đã có từ 01_schema.sql)
ALTER TABLE student_profiles ADD COLUMN IF NOT EXISTS cv_uploaded_at TIMESTAMPTZ NULL;

COMMENT ON COLUMN student_profiles.cv_url         IS 'Khóa file CV hiện tại trong kho lưu trữ';
COMMENT ON COLUMN student_profiles.cv_file_name   IS 'Tên file gốc sinh viên tải lên, để hiển thị';
COMMENT ON COLUMN student_profiles.cv_uploaded_at IS 'Thời điểm tải CV hiện tại lên';

-- Bản chụp CV lúc ứng tuyển: sinh viên đổi CV sau đó thì nhà tuyển dụng vẫn xem đúng bản đã nộp
ALTER TABLE applications ADD COLUMN IF NOT EXISTS cv_file_key  VARCHAR(500) NULL;
ALTER TABLE applications ADD COLUMN IF NOT EXISTS cv_file_name VARCHAR(255) NULL;

COMMENT ON COLUMN applications.cv_file_key  IS 'Khóa file CV đã gửi kèm lúc ứng tuyển (không đổi theo hồ sơ)';
COMMENT ON COLUMN applications.cv_file_name IS 'Tên file CV đã gửi kèm';

-- Dữ liệu mẫu cũ ghi tên file CV nhưng không có file thật: xóa đi để không hiện nút "Xem CV" bị lỗi
UPDATE student_profiles SET cv_url = NULL, cv_file_name = NULL WHERE cv_url LIKE '/uploads/%';
