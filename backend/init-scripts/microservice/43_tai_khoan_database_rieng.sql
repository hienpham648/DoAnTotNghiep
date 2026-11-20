-- Mỗi dịch vụ một tài khoản database riêng, chỉ có quyền trong schema của chính nó (nguyên tắc đặc quyền tối thiểu).
-- Trước đây cả bảy dịch vụ dùng chung tài khoản postgres (siêu quản trị): một dịch vụ bị khai thác là đọc, sửa, xóa được
-- dữ liệu của mọi dịch vụ khác. Sau script này, tài khoản của dịch vụ chat chỉ đụng được schema chat, v.v.
--
-- Chạy bằng deploy/tao_tai_khoan_database.sh (sinh mật khẩu ngẫu nhiên, ghi vào .env, gọi script này với psql -v):
--   psql -v ON_ERROR_STOP=1 -v pw_identity=... -v pw_recruitment=... (đủ bảy biến) -d viecsv -f 43_tai_khoan_database_rieng.sql
-- Chạy lại nhiều lần được: tài khoản đã có thì chỉ đổi mật khẩu và cấp lại quyền.
-- Chạy lại sau mỗi lần nạp database từ bản sao lưu (pg_restore --clean xóa và dựng lại bảng, mất quyền đã cấp).

\set ON_ERROR_STOP on

-- Ai cũng nối được tới database (mặc định) nhưng không được tạo gì trong schema public
REVOKE CREATE ON SCHEMA public FROM PUBLIC;

DO $$
DECLARE
    s text;
BEGIN
    FOREACH s IN ARRAY ARRAY['identity', 'recruitment', 'chat', 'notification', 'payment', 'review', 'moderation'] LOOP
        IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = s || '_app') THEN
            EXECUTE format('CREATE ROLE %I LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOINHERIT', s || '_app');
        END IF;
    END LOOP;
END $$;

-- Mật khẩu truyền vào từ ngoài (không ghi cứng trong file này)
ALTER ROLE identity_app     PASSWORD :'pw_identity';
ALTER ROLE recruitment_app  PASSWORD :'pw_recruitment';
ALTER ROLE chat_app         PASSWORD :'pw_chat';
ALTER ROLE notification_app PASSWORD :'pw_notification';
ALTER ROLE payment_app      PASSWORD :'pw_payment';
ALTER ROLE review_app       PASSWORD :'pw_review';
ALTER ROLE moderation_app   PASSWORD :'pw_moderation';

DO $$
DECLARE
    s text;
    r text;
BEGIN
    FOREACH s IN ARRAY ARRAY['identity', 'recruitment', 'chat', 'notification', 'payment', 'review', 'moderation'] LOOP
        r := s || '_app';
        -- Chỉ đọc, ghi dữ liệu trong schema của mình: không tạo, sửa, xóa bảng; không TRUNCATE
        EXECUTE format('REVOKE ALL ON SCHEMA %I FROM %I', s, r);
        EXECUTE format('GRANT USAGE ON SCHEMA %I TO %I', s, r);
        EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA %I TO %I', s, r);
        EXECUTE format('GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA %I TO %I', s, r);
        -- Bảng, dãy số tạo thêm sau này (do postgres chạy script nâng cấp) tự được cấp quyền tương tự
        EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA %I GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO %I', s, r);
        EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA %I GRANT USAGE, SELECT ON SEQUENCES TO %I', s, r);
    END LOOP;
END $$;

-- Mỗi tài khoản không thấy schema của dịch vụ khác (không có USAGE) và không dùng được schema public để tạo bảng
-- Kiểm tra nhanh:  psql -U chat_app -d viecsv -c "select count(*) from identity.users"   -> phải báo permission denied
