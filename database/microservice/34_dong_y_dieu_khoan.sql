-- Lưu lúc người dùng đồng ý Điều khoản sử dụng và Chính sách bảo mật khi đăng ký (01/11/2026).
-- Tài khoản có từ trước để trống (chưa từng được hỏi đồng ý).
ALTER TABLE identity.users ADD COLUMN IF NOT EXISTS terms_accepted_at timestamptz;
ALTER TABLE identity.users ADD COLUMN IF NOT EXISTS terms_version varchar(20);
