-- Quản trị viên quản lý danh mục thành phố (địa điểm); nhà tuyển dụng đề xuất địa điểm mới qua mục Góp ý.
-- Bảng cities đã có sẵn ở schema identity và recruitment; file này chỉ thêm loại góp ý "city".
SET search_path = recruitment;

-- city: đề xuất thêm một địa điểm (thành phố) mới vào danh mục
ALTER TYPE feedback_kind ADD VALUE IF NOT EXISTS 'city';

-- Góp ý đề xuất ngành nghề hoặc địa điểm đều phải có tên đề xuất
ALTER TABLE feedbacks DROP CONSTRAINT chk_feedbacks_category_name;
ALTER TABLE feedbacks ADD CONSTRAINT chk_feedbacks_suggested_name
  CHECK (kind::text = 'other' OR suggested_name IS NOT NULL);
