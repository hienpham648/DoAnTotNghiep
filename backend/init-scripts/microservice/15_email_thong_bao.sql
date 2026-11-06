-- Gửi email khi có thông báo quan trọng (được nhận việc, có ứng viên mới, tin được duyệt...).
-- Bảng này lưu lựa chọn của từng người: có nhận email hay không. Chưa có dòng nào thì coi là có nhận.
SET search_path = communication;

CREATE TABLE email_settings (
  user_id    BIGINT      PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
  enabled    BOOLEAN     NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE email_settings IS 'Người dùng có nhận email khi có thông báo quan trọng hay không (mặc định là có)';
