-- Ảnh đại diện do sinh viên, nhà tuyển dụng tự tải lên. Chưa tải thì dùng hình mặc định theo vai trò.
-- File ảnh nằm trong kho lưu file (thư mục services/uploads); database chỉ lưu khóa của file.
SET search_path = identity;

ALTER TABLE users
  ADD COLUMN avatar_key  VARCHAR(255) NULL,
  -- Kiểu ảnh: image/jpeg, image/png hoặc image/webp
  ADD COLUMN avatar_type VARCHAR(30)  NULL;

COMMENT ON COLUMN users.avatar_key IS 'Khóa file ảnh đại diện trong kho lưu file; NULL là dùng hình mặc định';
