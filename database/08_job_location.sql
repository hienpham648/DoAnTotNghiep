-- =====================================================================
-- Vị trí nơi làm việc trên bản đồ (chạy sau 01 → 07)
-- CSDL: PostgreSQL. Kết nối vào database datndatabase rồi chạy file này.
-- Chạy lại nhiều lần không sao, không mất dữ liệu.
-- =====================================================================

ALTER TABLE jobs ADD COLUMN IF NOT EXISTS latitude  NUMERIC(9, 6) NULL;
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS longitude NUMERIC(9, 6) NULL;

ALTER TABLE jobs DROP CONSTRAINT IF EXISTS chk_jobs_location;
ALTER TABLE jobs ADD CONSTRAINT chk_jobs_location CHECK (
  -- Có vĩ độ thì phải có kinh độ và ngược lại; giá trị nằm trong phạm vi hợp lệ
  (latitude IS NULL AND longitude IS NULL)
  OR (latitude BETWEEN -90 AND 90 AND longitude BETWEEN -180 AND 180)
);

-- Tìm việc gần: lọc nhanh theo khung vĩ độ / kinh độ trước khi tính khoảng cách chính xác
CREATE INDEX IF NOT EXISTS idx_jobs_location ON jobs (latitude, longitude) WHERE latitude IS NOT NULL;

COMMENT ON COLUMN jobs.latitude  IS 'Vĩ độ nơi làm việc (nhà tuyển dụng ghim trên bản đồ)';
COMMENT ON COLUMN jobs.longitude IS 'Kinh độ nơi làm việc';

-- Tọa độ gần đúng cho các tin mẫu trong du-lieu-mau/06_jobs_seed.sql (không có tin mẫu thì không cập nhật gì)
UPDATE jobs SET latitude = 16.070600, longitude = 108.221300 WHERE id IN (1, 8, 10); -- 45 Lê Lợi, Hải Châu, Đà Nẵng
UPDATE jobs SET latitude = 16.064500, longitude = 108.189000 WHERE id = 2;           -- Thanh Khê, Đà Nẵng
UPDATE jobs SET latitude = 10.780600, longitude = 106.695300 WHERE id = 3;           -- 88 Nguyễn Thị Minh Khai, Quận 3
UPDATE jobs SET latitude = 16.060100, longitude = 108.209800 WHERE id = 4;           -- 12 Nguyễn Văn Linh, Đà Nẵng
UPDATE jobs SET latitude = 10.777800, longitude = 106.686000 WHERE id = 5;           -- 210 Cách Mạng Tháng 8, Quận 10
UPDATE jobs SET latitude = 21.030600, longitude = 105.783300 WHERE id = 6;           -- 19 Duy Tân, Cầu Giấy, Hà Nội
UPDATE jobs SET latitude = 21.078000, longitude = 105.774000 WHERE id = 7;           -- KCN Nam Thăng Long, Hà Nội
UPDATE jobs SET latitude = 10.781300, longitude = 106.702000 WHERE id = 9;           -- Nhà văn hóa Thanh Niên, Quận 1
