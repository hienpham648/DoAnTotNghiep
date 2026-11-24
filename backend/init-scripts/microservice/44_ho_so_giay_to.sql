-- Hồ sơ giấy tờ của sinh viên (24/11/2026): lý lịch bổ sung, văn bằng, CCCD, giấy khám sức khỏe.
-- Chỉ chính sinh viên xem được; sinh viên tự xuất ra PDF, Word hoặc file nén. Chạy lại nhiều lần được.
-- Ảnh, PDF lưu trong kho file (S3 riêng tư), bảng này chỉ giữ khóa file.

CREATE TABLE IF NOT EXISTS identity.student_dossiers (
    student_id        bigint PRIMARY KEY REFERENCES identity.student_profiles(user_id) ON DELETE CASCADE,
    gender            character varying(10),
    ethnicity         character varying(50),
    hometown          character varying(200),
    current_address   character varying(250),
    permanent_address character varying(250),
    id_number         character varying(20),
    emergency_name    character varying(100),
    emergency_phone   character varying(20),
    health_exam_date  date,
    updated_at        timestamp with time zone NOT NULL DEFAULT now()
);
COMMENT ON TABLE identity.student_dossiers IS 'Lý lịch bổ sung của sinh viên (chỉ chính chủ xem)';

CREATE TABLE IF NOT EXISTS identity.student_documents (
    id           bigserial PRIMARY KEY,
    student_id   bigint NOT NULL REFERENCES identity.student_profiles(user_id) ON DELETE CASCADE,
    kind         character varying(12) NOT NULL CHECK (kind IN ('degree', 'id_front', 'id_back', 'health')),
    title        character varying(150),
    issuer       character varying(150),
    issued_year  smallint,
    file_key     character varying(300) NOT NULL,
    file_name    character varying(150) NOT NULL,
    content_type character varying(20) NOT NULL,
    size_bytes   integer NOT NULL,
    created_at   timestamp with time zone NOT NULL DEFAULT now()
);
COMMENT ON TABLE identity.student_documents IS 'Giấy tờ sinh viên tải lên: văn bằng (nhiều), CCCD hai mặt, giấy khám sức khỏe (mỗi loại một)';

-- CCCD hai mặt và giấy khám sức khỏe mỗi loại chỉ một file; văn bằng thì nhiều
CREATE UNIQUE INDEX IF NOT EXISTS uq_student_documents_single
    ON identity.student_documents (student_id, kind) WHERE kind <> 'degree';
CREATE INDEX IF NOT EXISTS idx_student_documents_student ON identity.student_documents (student_id);
