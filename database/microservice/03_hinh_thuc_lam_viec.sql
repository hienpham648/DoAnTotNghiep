-- Hình thức làm việc của tin tuyển dụng: bán thời gian (làm lâu dài theo ca) hoặc thời vụ (làm ngắn hạn theo đợt).
-- Đề tài nêu hai hình thức này: "tuyển dụng nhân sự thời vụ hoặc bán thời gian".
-- Các tin đã có mặc định là bán thời gian; tin nào là thời vụ thì sửa lại bằng tay.
SET search_path = recruitment;

CREATE TYPE employment_type AS ENUM ('part_time', 'seasonal');

ALTER TABLE jobs ADD COLUMN employment_type employment_type NOT NULL DEFAULT 'part_time';

COMMENT ON COLUMN jobs.employment_type IS 'Hình thức làm việc: part_time = bán thời gian, seasonal = thời vụ';
