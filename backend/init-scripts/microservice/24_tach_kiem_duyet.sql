-- Tách báo xấu tin tuyển dụng và góp ý của nhà tuyển dụng ra moderation-service (23/10/2026), schema "moderation".
-- Bảng job_reports, feedbacks được chuyển schema, dữ liệu giữ nguyên. moderation-service giữ bản sao tên, email
-- sinh viên và tên công ty (cập nhật qua sự kiện identity.student, identity.company); thông tin tin tuyển dụng
-- thì hỏi recruitment-service khi cần (REST nội bộ), nên bỏ khóa ngoại sang recruitment.jobs.
-- Chạy một lần, khi các dịch vụ đang tắt:
--   psql -U postgres -d viecsv -f 24_tach_kiem_duyet.sql

BEGIN;

CREATE SCHEMA IF NOT EXISTS moderation;

CREATE TABLE moderation.students (
    user_id    BIGINT PRIMARY KEY,
    full_name  VARCHAR(100) NOT NULL,
    email      VARCHAR(255),
    updated_at TIMESTAMPTZ  NOT NULL DEFAULT now()
);
INSERT INTO moderation.students (user_id, full_name, email)
SELECT user_id, full_name, email FROM recruitment.student_profiles;

CREATE TABLE moderation.companies (
    user_id      BIGINT PRIMARY KEY,
    company_name VARCHAR(200) NOT NULL,
    updated_at   TIMESTAMPTZ  NOT NULL DEFAULT now()
);
INSERT INTO moderation.companies (user_id, company_name)
SELECT user_id, company_name FROM recruitment.companies;

-- Báo xấu tin tuyển dụng
ALTER TABLE recruitment.job_reports
    DROP CONSTRAINT job_reports_job_id_fkey,
    DROP CONSTRAINT job_reports_reporter_id_fkey;
ALTER TABLE recruitment.job_reports ALTER COLUMN status DROP DEFAULT;
ALTER TABLE recruitment.job_reports ALTER COLUMN status TYPE VARCHAR(20) USING status::text;
ALTER TABLE recruitment.job_reports
    ALTER COLUMN status SET DEFAULT 'pending',
    ADD CONSTRAINT job_reports_status_check CHECK (status IN ('pending', 'resolved', 'dismissed'));
ALTER TABLE recruitment.job_reports SET SCHEMA moderation;
ALTER TABLE moderation.job_reports
    ADD CONSTRAINT job_reports_reporter_id_fkey FOREIGN KEY (reporter_id) REFERENCES moderation.students (user_id) ON DELETE CASCADE;

-- Góp ý của nhà tuyển dụng
ALTER TABLE recruitment.feedbacks DROP CONSTRAINT feedbacks_company_id_fkey;
ALTER TABLE recruitment.feedbacks DROP CONSTRAINT chk_feedbacks_suggested_name;
ALTER TABLE recruitment.feedbacks ALTER COLUMN status DROP DEFAULT;
ALTER TABLE recruitment.feedbacks
    ALTER COLUMN kind TYPE VARCHAR(20) USING kind::text,
    ALTER COLUMN status TYPE VARCHAR(20) USING status::text;
ALTER TABLE recruitment.feedbacks
    ALTER COLUMN status SET DEFAULT 'pending',
    ADD CONSTRAINT feedbacks_kind_check CHECK (kind IN ('category', 'city', 'other')),
    ADD CONSTRAINT feedbacks_status_check CHECK (status IN ('pending', 'accepted', 'declined')),
    ADD CONSTRAINT chk_feedbacks_suggested_name CHECK (kind = 'other' OR suggested_name IS NOT NULL);
ALTER TABLE recruitment.feedbacks SET SCHEMA moderation;
ALTER TABLE moderation.feedbacks
    ADD CONSTRAINT feedbacks_company_id_fkey FOREIGN KEY (company_id) REFERENCES moderation.companies (user_id) ON DELETE CASCADE;

COMMIT;
