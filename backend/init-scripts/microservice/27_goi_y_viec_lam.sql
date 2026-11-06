-- Gợi ý việc làm thông minh (23/10/2026): chấm điểm theo hồ sơ (lọc theo nội dung) kết hợp hành vi của sinh viên
-- (xem, lưu, ứng tuyển). Hai bảng mới trong schema recruitment. Chạy lại nhiều lần được.

BEGIN;

-- Tùy chỉnh gợi ý của sinh viên (không bắt buộc): ca muốn làm
CREATE TABLE IF NOT EXISTS recruitment.job_preferences (
    student_id  BIGINT PRIMARY KEY REFERENCES recruitment.student_profiles(user_id) ON DELETE CASCADE,
    -- Các ca cách nhau bằng dấu phẩy: morning,afternoon,evening,night; null là không chọn
    shifts      VARCHAR(50),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Hành vi của sinh viên với từng tin, mỗi (sinh viên, tin, loại) một dòng:
-- view: mở trang chi tiết; dismiss: bấm "Không quan tâm" trên gợi ý;
-- rec_shown: tin được đưa vào danh sách gợi ý; rec_click: bấm vào tin từ danh sách gợi ý.
-- Lưu tin và ứng tuyển lấy thẳng từ bảng saved_jobs, applications.
CREATE TABLE IF NOT EXISTS recruitment.job_interactions (
    student_id  BIGINT NOT NULL REFERENCES recruitment.student_profiles(user_id) ON DELETE CASCADE,
    job_id      BIGINT NOT NULL REFERENCES recruitment.jobs(id) ON DELETE CASCADE,
    kind        VARCHAR(20) NOT NULL CHECK (kind IN ('view', 'dismiss', 'rec_shown', 'rec_click')),
    times       INTEGER NOT NULL DEFAULT 1,
    first_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    last_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (student_id, job_id, kind)
);
CREATE INDEX IF NOT EXISTS idx_job_interactions_kind ON recruitment.job_interactions (kind, first_at);

COMMIT;
