-- Hình đại diện có sẵn gán ngẫu nhiên cho sinh viên (08/10/2026).
-- Mỗi sinh viên có một số thứ tự hình trong bộ hình của identity-service
-- (resources/avatars/sinhvien/randomavatarsv<số>.jpg). Tài khoản mới được gán lúc đăng ký;
-- script này gán cho các sinh viên đã có. Sinh viên tự tải ảnh lên thì ảnh tự tải được ưu tiên.
-- Chạy: psql -U postgres -d viecsv -f 18_avatar_ngau_nhien.sql

SET search_path = identity;

ALTER TABLE users
  -- Số thứ tự hình có sẵn; NULL là dùng hình mặc định chung theo vai trò
  ADD COLUMN IF NOT EXISTS default_avatar SMALLINT NULL;

-- Bộ hình hiện có 54 hình. Chỉ gán cho sinh viên chưa có số.
UPDATE users
SET default_avatar = 1 + floor(random() * 54)::int
WHERE role = 'student' AND default_avatar IS NULL;
