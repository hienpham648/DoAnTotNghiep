-- =====================================================================
-- Tạo tài khoản quản trị viên (chạy tay khi cần, không nằm trong thứ tự 01 → 14)
--
-- Trang đăng ký không cho tạo quản trị viên. Cách làm:
--   1. Đăng ký một tài khoản bình thường trên web (sinh viên) bằng email muốn làm admin, nhập mã OTP.
--   2. Sửa email ở dòng v_email bên dưới, rồi chạy file này (HeidiSQL: Load SQL file → F9).
-- Tài khoản đó thành quản trị viên, giữ nguyên mật khẩu; hồ sơ sinh viên / doanh nghiệp cũ bị xóa.
-- Nên dùng tài khoản mới đăng ký, chưa có dữ liệu.
-- =====================================================================

DO $$
DECLARE
  v_email TEXT := 'email-can-lam-admin@gmail.com';   -- <<< SỬA EMAIL Ở ĐÂY
  v_id    BIGINT;
  v_name  TEXT;
BEGIN
  SELECT id INTO v_id FROM users WHERE email = lower(trim(v_email)) AND status = 'active';
  IF v_id IS NULL THEN
    RAISE EXCEPTION 'Không có tài khoản đã xác thực email với địa chỉ %', v_email;
  END IF;
  IF EXISTS (SELECT 1 FROM users WHERE id = v_id AND role = 'admin') THEN
    RAISE NOTICE 'Tài khoản % đã là quản trị viên', v_email;
    RETURN;
  END IF;

  -- Giữ lại tên đang dùng làm tên quản trị viên
  SELECT coalesce(
           (SELECT full_name FROM student_profiles WHERE user_id = v_id),
           (SELECT company_name FROM companies WHERE user_id = v_id),
           'Quản trị viên')
    INTO v_name;

  -- Hồ sơ theo vai trò ràng buộc với users(id, role): xóa hồ sơ cũ, đổi vai trò, tạo hồ sơ quản trị
  DELETE FROM student_profiles WHERE user_id = v_id;
  DELETE FROM companies WHERE user_id = v_id;
  UPDATE users SET role = 'admin' WHERE id = v_id;
  INSERT INTO admin_profiles (user_id, full_name) VALUES (v_id, left(v_name, 100));

  RAISE NOTICE 'Đã chuyển % thành quản trị viên (tên: %)', v_email, v_name;
END $$;
