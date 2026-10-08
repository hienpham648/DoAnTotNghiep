-- Hình đại diện có sẵn gán ngẫu nhiên cho nhà tuyển dụng (08/10/2026), giống đã làm cho sinh viên ở script 18.
-- Bộ hình của nhà tuyển dụng: identity-service, resources/avatars/nhatuyendung/randomavatarntd<số>.jpg (hiện có 5 hình).
-- Tài khoản mới được gán lúc đăng ký; script này gán cho các nhà tuyển dụng đã có và chưa có số.
-- Cần chạy script 18 trước (tạo cột default_avatar).
-- Chạy: psql -U postgres -d viecsv -f 19_avatar_nha_tuyen_dung.sql

SET search_path = identity;

UPDATE users
SET default_avatar = 1 + floor(random() * 5)::int
WHERE role = 'employer' AND default_avatar IS NULL;
