-- Tìm ứng viên (27/10/2026): nhà tuyển dụng đã xác minh tìm hồ sơ sinh viên và mời ứng tuyển.
-- Sinh viên bật / tắt "Cho phép nhà tuyển dụng tìm thấy hồ sơ" ở trang Hồ sơ (mặc định bật).
-- Chạy lại nhiều lần được.

BEGIN;

-- Bản gốc: lựa chọn của sinh viên
ALTER TABLE identity.student_profiles ADD COLUMN IF NOT EXISTS searchable BOOLEAN NOT NULL DEFAULT TRUE;

-- Bản sao ở recruitment-service: true khi sinh viên bật và tài khoản đang hoạt động (identity-service tính sẵn,
-- gửi trong sự kiện identity.student)
ALTER TABLE recruitment.student_profiles ADD COLUMN IF NOT EXISTS searchable BOOLEAN NOT NULL DEFAULT FALSE;
UPDATE recruitment.student_profiles r SET searchable = (p.searchable AND u.status = 'active')
FROM identity.student_profiles p JOIN identity.users u ON u.id = p.user_id
WHERE p.user_id = r.user_id;

-- Nhà tuyển dụng đã mở hồ sơ chi tiết của sinh viên qua mục Tìm ứng viên (lần mở gần nhất);
-- sinh viên thấy ở mục "Lượt xem hồ sơ"
CREATE TABLE IF NOT EXISTS recruitment.candidate_views (
    company_id  BIGINT NOT NULL REFERENCES recruitment.companies(user_id) ON DELETE CASCADE,
    student_id  BIGINT NOT NULL REFERENCES recruitment.student_profiles(user_id) ON DELETE CASCADE,
    first_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    viewed_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (company_id, student_id)
);
CREATE INDEX IF NOT EXISTS idx_candidate_views_student ON recruitment.candidate_views (student_id, viewed_at DESC);

-- Lời mời ứng tuyển: mỗi sinh viên được mời vào một tin tối đa một lần
CREATE TABLE IF NOT EXISTS recruitment.candidate_invites (
    id          BIGSERIAL PRIMARY KEY,
    company_id  BIGINT NOT NULL REFERENCES recruitment.companies(user_id) ON DELETE CASCADE,
    student_id  BIGINT NOT NULL REFERENCES recruitment.student_profiles(user_id) ON DELETE CASCADE,
    job_id      BIGINT NOT NULL REFERENCES recruitment.jobs(id) ON DELETE CASCADE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (job_id, student_id)
);
CREATE INDEX IF NOT EXISTS idx_candidate_invites_student ON recruitment.candidate_invites (student_id, created_at DESC);

COMMIT;
