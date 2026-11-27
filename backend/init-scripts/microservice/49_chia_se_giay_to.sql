-- Chia sẻ hồ sơ giấy tờ cho nhà tuyển dụng (27/11/2026): nhà tuyển dụng đã nhận sinh viên thì gửi yêu cầu xem,
-- sinh viên đồng ý (chọn phần cho xem) hoặc từ chối. Quyền xem hết hạn sau 7 ngày, sinh viên thu hồi được.
--
-- CHẠY TRƯỚC KHI TRIỂN KHAI MÃ MỚI: script chỉ thêm bảng (mã cũ không đọc tới nên vẫn chạy bình thường), còn mã mới
-- đọc bảng này nên chạy sau sẽ lỗi. Chạy lại nhiều lần được.

BEGIN;

CREATE TABLE IF NOT EXISTS identity.dossier_shares (
    id              bigserial PRIMARY KEY,
    student_id      bigint NOT NULL REFERENCES identity.student_profiles(user_id) ON DELETE CASCADE,
    company_id      bigint NOT NULL REFERENCES identity.companies(user_id) ON DELETE CASCADE,
    requested_parts character varying(60) NOT NULL,
    granted_parts   character varying(60),
    status          character varying(10) NOT NULL DEFAULT 'requested'
                    CHECK (status IN ('requested', 'granted', 'declined', 'revoked')),
    requested_at    timestamp with time zone NOT NULL DEFAULT now(),
    responded_at    timestamp with time zone,
    expires_at      timestamp with time zone,
    viewed_at       timestamp with time zone,
    CONSTRAINT uq_dossier_shares_pair UNIQUE (student_id, company_id)
);
COMMENT ON TABLE identity.dossier_shares IS 'Quyền nhà tuyển dụng xem hồ sơ giấy tờ của sinh viên: mỗi cặp một dòng, yêu cầu mới ghi đè yêu cầu cũ';
CREATE INDEX IF NOT EXISTS idx_dossier_shares_company ON identity.dossier_shares (company_id);

-- Máy chủ cho mỗi dịch vụ một tài khoản database riêng (script 43): cấp quyền cho identity-service trên bảng mới
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'identity_app') THEN
        GRANT SELECT, INSERT, UPDATE, DELETE ON identity.dossier_shares TO identity_app;
        GRANT USAGE, SELECT ON SEQUENCE identity.dossier_shares_id_seq TO identity_app;
    END IF;
END $$;

COMMIT;
