-- Lượt xem của tin tuyển dụng, để nhà tuyển dụng theo dõi tin của mình thu hút tới đâu.
-- Mỗi lần có người mở trang chi tiết tin thì tăng 1 (một người xem lại trong 30 phút chỉ tính một lượt,
-- việc lọc trùng làm bằng Redis; chủ tin và quản trị viên xem thì không tính).
SET search_path = recruitment;

ALTER TABLE jobs ADD COLUMN view_count INTEGER NOT NULL DEFAULT 0;

COMMENT ON COLUMN jobs.view_count IS 'Số lượt xem trang chi tiết tin (đã lọc xem lại trong 30 phút)';
