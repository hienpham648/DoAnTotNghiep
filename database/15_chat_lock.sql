-- =====================================================================
-- Khóa tin nhắn (chạy sau 01 → 14)
-- CSDL: PostgreSQL. Kết nối vào database datndatabase rồi chạy file này. Chạy lại nhiều lần không sao.
--
-- Tách riêng với khóa tài khoản (users.status = 'locked'):
--   - Khóa tài khoản: chỉ còn nhắn tin với quản trị viên, mọi chức năng khác bị chặn.
--   - Khóa tin nhắn: dùng khi sinh viên / nhà tuyển dụng spam, quấy rối quản trị viên qua mục
--     "Liên hệ quản trị viên": không gửi được tin cho quản trị viên nữa (vẫn đọc được).
--     Mọi chức năng khác, kể cả chat giữa sinh viên và nhà tuyển dụng, vẫn bình thường.
-- chat_locked_at khác NULL nghĩa là đang bị khóa tin nhắn.
-- =====================================================================

ALTER TABLE users ADD COLUMN IF NOT EXISTS chat_locked_at   TIMESTAMPTZ  NULL;
ALTER TABLE users ADD COLUMN IF NOT EXISTS chat_locked_by   BIGINT       NULL REFERENCES users (id) ON DELETE SET NULL;
ALTER TABLE users ADD COLUMN IF NOT EXISTS chat_lock_reason VARCHAR(500) NULL;

COMMENT ON COLUMN users.chat_locked_at   IS 'Thời điểm bị khóa nhắn tin với quản trị viên (NULL = không bị khóa)';
COMMENT ON COLUMN users.chat_locked_by   IS 'Quản trị viên khóa tin nhắn';
COMMENT ON COLUMN users.chat_lock_reason IS 'Lý do khóa tin nhắn';
