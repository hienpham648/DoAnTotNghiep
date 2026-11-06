-- Tạo CV trực tuyến (24/10/2026): bản nháp CV sinh viên soạn trên web, lưu để vào sửa tiếp.
-- Nội dung (họ tên, mục tiêu, học vấn, kinh nghiệm, hoạt động, chứng chỉ, kỹ năng) để dạng JSON vì gồm nhiều danh sách
-- dài ngắn khác nhau và chỉ identity-service đọc. File PDF tạo ra lưu như CV tải lên (identity.student_profiles.cv_url).
-- Chạy lại nhiều lần được.

BEGIN;

CREATE TABLE IF NOT EXISTS identity.cv_drafts (
    student_id  BIGINT PRIMARY KEY REFERENCES identity.users(id) ON DELETE CASCADE,
    -- Mẫu CV: classic (cổ điển), modern (hiện đại, cột màu bên trái), photo (có ảnh đại diện)
    template    VARCHAR(20) NOT NULL DEFAULT 'classic' CHECK (template IN ('classic', 'modern', 'photo')),
    content     JSONB NOT NULL,
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMIT;
