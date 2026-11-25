-- Bỏ hẳn dữ liệu và bảng của hai chức năng đã bỏ (25/11/2026): sinh viên đăng tin tìm việc, và nhà tuyển dụng chốt
-- ứng viên từ tin đó. Chạy SAU KHI đã triển khai mã mới (mã cũ còn đọc cột review.reviews.pick_id nên chạy trước sẽ lỗi).
-- Chạy trong một giao dịch, lỗi giữa chừng thì không đổi gì. Chạy lại nhiều lần được.
--
-- Nên xem trước số dòng sẽ mất:
--   SELECT count(*) FROM recruitment.student_posts;                 -- tin tìm việc
--   SELECT count(*) FROM recruitment.candidate_picks;               -- lần chốt ứng viên
--   SELECT count(*) FROM review.works WHERE kind = 'pick';          -- lần làm việc từ lần chốt
--   SELECT count(*) FROM review.reviews WHERE pick_id IS NOT NULL;  -- đánh giá gắn với lần chốt (bị xóa theo)

BEGIN;

-- Lần làm việc từ lần chốt ứng viên, kèm đánh giá của nó (reviews.work_id có ON DELETE CASCADE)
DELETE FROM review.works WHERE kind = 'pick';

-- Bảng của hai chức năng đã bỏ (candidate_picks trỏ tới student_posts nên xóa trước)
DROP TABLE IF EXISTS recruitment.candidate_picks;
DROP TABLE IF EXISTS recruitment.student_post_shifts;
DROP TABLE IF EXISTS recruitment.student_posts;

-- Đánh giá chỉ còn gắn với đơn ứng tuyển: bỏ cột pick_id và các ràng buộc liên quan
DROP INDEX IF EXISTS review.uq_reviews_pick;
ALTER TABLE review.reviews DROP CONSTRAINT IF EXISTS chk_reviews_one_source;
ALTER TABLE review.reviews DROP COLUMN IF EXISTS pick_id;

-- Lần làm việc chỉ còn một loại
ALTER TABLE review.works DROP CONSTRAINT IF EXISTS works_kind_check;
ALTER TABLE review.works ADD CONSTRAINT works_kind_check CHECK (kind::text = 'application'::text);

COMMENT ON TABLE identity.cities IS 'Danh mục thành phố / tỉnh dùng cho tin tuyển dụng và hồ sơ';
COMMENT ON TABLE recruitment.cities IS 'Danh mục thành phố / tỉnh dùng cho tin tuyển dụng và hồ sơ';

COMMIT;
