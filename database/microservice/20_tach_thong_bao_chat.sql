-- Tách communication-service thành hai dịch vụ (23/10/2026):
--   notification-service: thông báo ở cái chuông, email (mã OTP và email thông báo), schema "notification"
--   chat-service: nhắn tin, giải trình tài khoản bị khóa, schema "chat" (đổi tên từ "communication")
-- Dữ liệu giữ nguyên: bảng được chuyển schema (ALTER TABLE ... SET SCHEMA), không sao chép.
-- Chạy một lần, khi các dịch vụ đang tắt:
--   psql -U postgres -d viecsv -f 20_tach_thong_bao_chat.sql

BEGIN;

CREATE SCHEMA IF NOT EXISTS notification;

-- Bản sao tài khoản của notification-service: chỉ cần email (để gửi thư) và vai trò (để biết ai là quản trị viên).
-- Cập nhật qua sự kiện identity.user; lần đầu lấy từ bản sao sẵn có của communication.
CREATE TABLE notification.users (
    id         BIGINT PRIMARY KEY,
    email      VARCHAR(255) NOT NULL,
    role       VARCHAR(20)  NOT NULL CHECK (role IN ('student', 'employer', 'admin')),
    updated_at TIMESTAMPTZ  NOT NULL DEFAULT now()
);
INSERT INTO notification.users (id, email, role)
SELECT id, email, role::text FROM communication.users
ON CONFLICT (id) DO NOTHING;

-- Thông báo ở cái chuông (không có khóa ngoại sang bảng khác)
ALTER TABLE communication.notifications SET SCHEMA notification;

-- Cài đặt nhận email thông báo: khóa ngoại trỏ sang bản sao tài khoản mới
ALTER TABLE communication.email_settings DROP CONSTRAINT email_settings_user_id_fkey;
ALTER TABLE communication.email_settings SET SCHEMA notification;
ALTER TABLE notification.email_settings
    ADD CONSTRAINT email_settings_user_id_fkey FOREIGN KEY (user_id) REFERENCES notification.users (id) ON DELETE CASCADE;

-- Phần còn lại của communication (bản sao tài khoản, hồ sơ, cuộc trò chuyện, tin nhắn, giải trình) thuộc chat-service
ALTER SCHEMA communication RENAME TO chat;

COMMIT;
