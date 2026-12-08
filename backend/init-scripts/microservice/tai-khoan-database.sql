-- Mỗi dịch vụ một database và một tài khoản riêng: tài khoản chỉ kết nối được vào database của chính dịch vụ đó,
-- chỉ đọc, ghi dữ liệu (không tạo, sửa, xóa bảng). Một dịch vụ bị khai thác cũng không chạm được dữ liệu dịch vụ khác.
--
-- Chạy bằng deploy/tao_tai_khoan_database.sh (sinh mật khẩu ngẫu nhiên, ghi vào .env, gọi file này với psql -v):
--   psql -v ON_ERROR_STOP=1 -v pw_identity=... -v pw_recruitment=... (đủ bảy biến) -d postgres -f tai-khoan-database.sql
-- Chạy lại nhiều lần được. Cần chạy lại sau mỗi lần nạp database từ bản sao lưu.
\set ON_ERROR_STOP on

DO $$
DECLARE
    s text;
BEGIN
    FOREACH s IN ARRAY ARRAY['identity', 'recruitment', 'chat', 'notification', 'payment', 'review', 'moderation'] LOOP
        IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = s || '_app') THEN
            EXECUTE format('CREATE ROLE %I LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOINHERIT', s || '_app');
        END IF;
        -- Mặc định ai cũng kết nối được: thu lại, chỉ cho tài khoản của dịch vụ sở hữu database
        EXECUTE format('REVOKE ALL ON DATABASE %I FROM PUBLIC', 'viecsv_' || s);
        EXECUTE format('GRANT CONNECT ON DATABASE %I TO %I', 'viecsv_' || s, s || '_app');
    END LOOP;
    -- Database chung cũ (giữ làm bản dự phòng) không dịch vụ nào được vào nữa
    IF EXISTS (SELECT 1 FROM pg_database WHERE datname = 'viecsv') THEN
        REVOKE ALL ON DATABASE viecsv FROM PUBLIC;
    END IF;
END $$;

-- Mật khẩu truyền vào từ ngoài (không ghi cứng trong file này)
ALTER ROLE identity_app     PASSWORD :'pw_identity';
ALTER ROLE recruitment_app  PASSWORD :'pw_recruitment';
ALTER ROLE chat_app         PASSWORD :'pw_chat';
ALTER ROLE notification_app PASSWORD :'pw_notification';
ALTER ROLE payment_app      PASSWORD :'pw_payment';
ALTER ROLE review_app       PASSWORD :'pw_review';
ALTER ROLE moderation_app   PASSWORD :'pw_moderation';

-- Quyền trong từng database. ALTER DEFAULT PRIVILEGES để bảng tạo thêm sau này (do postgres chạy script nâng cấp)
-- tự được cấp quyền tương tự.
\connect viecsv_identity
GRANT USAGE ON SCHEMA identity TO identity_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA identity TO identity_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA identity TO identity_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA identity GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO identity_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA identity GRANT USAGE, SELECT ON SEQUENCES TO identity_app;

\connect viecsv_recruitment
GRANT USAGE ON SCHEMA recruitment TO recruitment_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA recruitment TO recruitment_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA recruitment TO recruitment_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA recruitment GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO recruitment_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA recruitment GRANT USAGE, SELECT ON SEQUENCES TO recruitment_app;

\connect viecsv_chat
GRANT USAGE ON SCHEMA chat TO chat_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA chat TO chat_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA chat TO chat_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA chat GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO chat_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA chat GRANT USAGE, SELECT ON SEQUENCES TO chat_app;

\connect viecsv_notification
GRANT USAGE ON SCHEMA notification TO notification_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA notification TO notification_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA notification TO notification_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA notification GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO notification_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA notification GRANT USAGE, SELECT ON SEQUENCES TO notification_app;

\connect viecsv_payment
GRANT USAGE ON SCHEMA payment TO payment_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA payment TO payment_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA payment TO payment_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA payment GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO payment_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA payment GRANT USAGE, SELECT ON SEQUENCES TO payment_app;

\connect viecsv_review
GRANT USAGE ON SCHEMA review TO review_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA review TO review_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA review TO review_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA review GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO review_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA review GRANT USAGE, SELECT ON SEQUENCES TO review_app;

\connect viecsv_moderation
GRANT USAGE ON SCHEMA moderation TO moderation_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA moderation TO moderation_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA moderation TO moderation_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA moderation GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO moderation_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA moderation GRANT USAGE, SELECT ON SEQUENCES TO moderation_app;

-- Kiểm tra nhanh:  psql -U chat_app -d viecsv_identity   -> phải báo không có quyền CONNECT
