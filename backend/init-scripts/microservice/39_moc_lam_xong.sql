-- Mốc tự coi là làm xong theo hình thức làm việc của tin: thời vụ 7 ngày, bán thời gian 30 ngày sau khi nhận.
-- Lần làm việc có trước (cột trống) giữ mốc 14 ngày như cũ.
ALTER TABLE review.works ADD COLUMN IF NOT EXISTS employment_type varchar(20);
