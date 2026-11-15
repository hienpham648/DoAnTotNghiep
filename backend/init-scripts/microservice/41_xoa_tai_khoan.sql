-- Yêu cầu xóa tài khoản (14/11/2026): người dùng gửi yêu cầu kèm lý do, quản trị viên duyệt, người dùng nhập mã OTP
-- gửi về email để xóa. Tài khoản đã xóa được ẩn danh (không xóa hẳn dòng), email và số điện thoại bị chặn đăng ký lại 90 ngày.
ALTER TYPE identity.otp_purpose ADD VALUE IF NOT EXISTS 'delete_account';

ALTER TABLE identity.users ADD COLUMN IF NOT EXISTS deleted_at timestamp with time zone;

CREATE TABLE IF NOT EXISTS identity.account_deletion_requests (
    id bigserial PRIMARY KEY,
    user_id bigint NOT NULL REFERENCES identity.users(id),
    reason character varying(500) NOT NULL,
    -- pending: chờ quản trị viên, approved: đã duyệt (chờ người dùng nhập OTP), rejected, cancelled, done: đã xóa
    status character varying(20) DEFAULT 'pending' NOT NULL
        CHECK (status IN ('pending', 'approved', 'rejected', 'cancelled', 'done')),
    admin_note character varying(500),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    decided_at timestamp with time zone,
    decided_by bigint,
    done_at timestamp with time zone
);
CREATE INDEX IF NOT EXISTS idx_deletion_requests_user ON identity.account_deletion_requests (user_id);
CREATE INDEX IF NOT EXISTS idx_deletion_requests_status ON identity.account_deletion_requests (status, created_at);

-- Email và số điện thoại của tài khoản đã xóa, lưu dạng SHA-256 (không đọc ngược ra được), để chặn đăng ký lại trong 90 ngày.
CREATE TABLE IF NOT EXISTS identity.deleted_accounts (
    id bigserial PRIMARY KEY,
    email_hash character(64) NOT NULL,
    phone_hash character(64),
    deleted_at timestamp with time zone NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_deleted_accounts_email ON identity.deleted_accounts (email_hash);
CREATE INDEX IF NOT EXISTS idx_deleted_accounts_phone ON identity.deleted_accounts (phone_hash);
