-- Bảng kỹ thuật cho luồng sự kiện (10/12/2026). Chạy lại nhiều lần được, không đụng dữ liệu đang có.
--
-- outbox_event (identity, recruitment, payment, review, moderation): sự kiện chờ gửi lên Kafka, được ghi cùng
--   transaction với thay đổi dữ liệu và xóa khi Kafka đã nhận (mẫu Transactional Outbox).
-- processed_event (notification): mã những sự kiện đã xử lý, để sự kiện gửi lại không tạo thông báo, email lần nữa.
--
-- Máy mình:    psql -U postgres -d postgres -v ON_ERROR_STOP=1 -f backend/init-scripts/microservice/50_outbox_va_chong_trung.sql
-- Máy chủ thật: bước triển khai tự chạy (deploy/nang_cap_database.sh).
-- Chạy bằng tài khoản postgres: tài khoản riêng của dịch vụ không có quyền tạo bảng. Máy chủ có tài khoản riêng thì
-- script cấp quyền đọc, ghi bảng mới cho đúng tài khoản đó.
\set ON_ERROR_STOP on

\connect viecsv_identity
CREATE TABLE IF NOT EXISTS identity.outbox_event (
    id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    event_id   uuid        NOT NULL,
    topic      text        NOT NULL,
    event_key  text        NOT NULL,
    payload    text        NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);
DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'identity_app') THEN
        GRANT SELECT, INSERT, UPDATE, DELETE ON identity.outbox_event TO identity_app;
    END IF;
END $$;

\connect viecsv_recruitment
CREATE TABLE IF NOT EXISTS recruitment.outbox_event (
    id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    event_id   uuid        NOT NULL,
    topic      text        NOT NULL,
    event_key  text        NOT NULL,
    payload    text        NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);
DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'recruitment_app') THEN
        GRANT SELECT, INSERT, UPDATE, DELETE ON recruitment.outbox_event TO recruitment_app;
    END IF;
END $$;

\connect viecsv_payment
CREATE TABLE IF NOT EXISTS payment.outbox_event (
    id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    event_id   uuid        NOT NULL,
    topic      text        NOT NULL,
    event_key  text        NOT NULL,
    payload    text        NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);
DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'payment_app') THEN
        GRANT SELECT, INSERT, UPDATE, DELETE ON payment.outbox_event TO payment_app;
    END IF;
END $$;

\connect viecsv_review
CREATE TABLE IF NOT EXISTS review.outbox_event (
    id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    event_id   uuid        NOT NULL,
    topic      text        NOT NULL,
    event_key  text        NOT NULL,
    payload    text        NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);
DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'review_app') THEN
        GRANT SELECT, INSERT, UPDATE, DELETE ON review.outbox_event TO review_app;
    END IF;
END $$;

\connect viecsv_moderation
CREATE TABLE IF NOT EXISTS moderation.outbox_event (
    id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    event_id   uuid        NOT NULL,
    topic      text        NOT NULL,
    event_key  text        NOT NULL,
    payload    text        NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);
DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'moderation_app') THEN
        GRANT SELECT, INSERT, UPDATE, DELETE ON moderation.outbox_event TO moderation_app;
    END IF;
END $$;

\connect viecsv_notification
CREATE TABLE IF NOT EXISTS notification.processed_event (
    event_id     uuid        PRIMARY KEY,
    processed_at timestamptz NOT NULL DEFAULT now()
);
DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'notification_app') THEN
        GRANT SELECT, INSERT, UPDATE, DELETE ON notification.processed_event TO notification_app;
    END IF;
END $$;
