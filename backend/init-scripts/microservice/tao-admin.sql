-- =====================================================================
-- Tạo tài khoản quản trị viên (chạy tay một lần, trên database viecsv_identity của identity-service)
--
-- Trang đăng ký không cho tạo quản trị viên. Cách làm:
--   1. Đăng ký một tài khoản bình thường trên web (sinh viên) bằng email muốn làm admin, nhập mã OTP.
--   2. Sửa email ở dòng v_email bên dưới, rồi chạy file này (HeidiSQL: Load SQL file, F9).
--   3. KHỞI ĐỘNG LẠI identity-service: lúc khởi động nó phát lại mọi tài khoản qua Kafka để chat-service
--      và các dịch vụ khác cập nhật bản sao, tài khoản mới mới thành quản trị viên ở mọi nơi.
-- Tài khoản đó thành quản trị viên, giữ nguyên mật khẩu. Hồ sơ sinh viên hoặc doanh nghiệp cũ bị xóa,
-- nên dùng tài khoản mới đăng ký, chưa có dữ liệu.
-- =====================================================================

DO $$
DECLARE
  v_email TEXT := 'email-can-lam-admin@gmail.com';   -- <<< SỬA EMAIL Ở ĐÂY
  v_id    BIGINT;
  v_name  TEXT;
BEGIN
  SELECT id INTO v_id FROM identity.users WHERE email = lower(trim(v_email)) AND status = 'active';
  IF v_id IS NULL THEN
    RAISE EXCEPTION 'Không có tài khoản đã xác thực email với địa chỉ %', v_email;
  END IF;
  IF EXISTS (SELECT 1 FROM identity.users WHERE id = v_id AND role = 'admin') THEN
    RAISE NOTICE 'Tài khoản % đã là quản trị viên', v_email;
    RETURN;
  END IF;

  -- Giữ lại tên đang dùng làm tên quản trị viên
  SELECT coalesce(
           (SELECT full_name FROM identity.student_profiles WHERE user_id = v_id),
           (SELECT company_name FROM identity.companies WHERE user_id = v_id),
           'Quản trị viên')
    INTO v_name;

  -- Hồ sơ theo vai trò ràng buộc với users(id, role): xóa hồ sơ cũ, đổi vai trò, tạo hồ sơ quản trị
  DELETE FROM identity.student_profiles WHERE user_id = v_id;
  DELETE FROM identity.companies WHERE user_id = v_id;
  UPDATE identity.users SET role = 'admin' WHERE id = v_id;
  INSERT INTO identity.admin_profiles (user_id, full_name) VALUES (v_id, left(v_name, 100));

  RAISE NOTICE 'Đã chuyển % thành quản trị viên (tên: %)', v_email, v_name;
END $$;
