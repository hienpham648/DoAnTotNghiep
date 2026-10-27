-- Gợi ý việc làm dùng AI (23/10/2026): Gemini biến nội dung tin tuyển dụng và hồ sơ sinh viên thành vector số
-- (embedding) để so độ gần về nghĩa. Mỗi tin / hồ sơ chỉ tính một lần, lưu ở đây; tính lại khi nội dung đổi
-- (so bằng text_hash). Gợi ý rút gọn còn 3 tiêu chí nên bỏ cột lương mong muốn. Chạy lại nhiều lần được.

BEGIN;

ALTER TABLE recruitment.job_preferences DROP COLUMN IF EXISTS min_hourly;

CREATE TABLE IF NOT EXISTS recruitment.job_embeddings (
    job_id      BIGINT PRIMARY KEY REFERENCES recruitment.jobs(id) ON DELETE CASCADE,
    model       VARCHAR(60) NOT NULL,
    -- SHA-256 của đoạn chữ đã gửi cho Gemini: nội dung tin đổi thì tính lại
    text_hash   CHAR(64) NOT NULL,
    -- Vector đã chuẩn hóa độ dài 1, nên độ gần (cosine) chỉ là tích vô hướng
    vector      REAL[] NOT NULL,
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS recruitment.student_embeddings (
    student_id  BIGINT PRIMARY KEY REFERENCES recruitment.student_profiles(user_id) ON DELETE CASCADE,
    model       VARCHAR(60) NOT NULL,
    text_hash   CHAR(64) NOT NULL,
    vector      REAL[] NOT NULL,
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMIT;
