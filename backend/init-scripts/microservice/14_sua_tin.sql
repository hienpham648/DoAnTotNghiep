-- Sửa tin tuyển dụng. Tin đã hiển thị mà được sửa thì phải duyệt lại; khi duyệt lại, tin đã trả phí
-- (paid_at có giá trị) hoặc dùng lượt miễn phí thì hiển thị ngay, không thu phí lần nữa.
-- Các tin đăng từ trước khi có thu phí được coi là đã thanh toán: ghi paid_at cho chúng để quy tắc trên áp dụng đúng.
SET search_path = recruitment;

UPDATE jobs
SET paid_at = coalesce(reviewed_at, created_at)
WHERE paid_at IS NULL AND NOT free_post AND status IN ('approved', 'closed');

-- Nội dung của tin ngay trước khi nhà tuyển dụng sửa (dạng JSON), để quản trị viên thấy những mục đã đổi
-- khi kiểm duyệt lại. NULL: tin chưa bị sửa kể từ lần quản trị viên xem gần nhất.
ALTER TABLE jobs ADD COLUMN previous_version TEXT NULL;
