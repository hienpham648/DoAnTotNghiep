-- 12/11/2026, theo góp ý của cô.
-- 1. Ảnh đính kèm tin tuyển dụng: mỗi ảnh một mục "khóa file:số byte", cách nhau bằng dấu phẩy (tối đa 5 ảnh).
--    Dung lượng ảnh được tính vào phí đăng tin (phí = đơn giá mỗi ngày × số ngày hiển thị + phí ảnh vượt mức miễn phí).
-- 2. Ngành học phù hợp với tin (cách nhau bằng dấu phẩy, không bắt buộc), để gợi ý việc đúng chuyên ngành.
-- 3. Thêm ngành nghề đặc thù cho sinh viên một số chuyên ngành. Chạy lại nhiều lần không sao.
-- Chạy: psql -U postgres -d viecsv -f 36_phi_theo_ngay_anh_nganh_hoc.sql   (file lưu UTF-8)

SET client_encoding TO 'UTF8';
SET search_path = recruitment;

ALTER TABLE jobs ADD COLUMN IF NOT EXISTS image_keys character varying(1000);
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS target_majors character varying(300);

INSERT INTO categories (name)
SELECT v.name
FROM (VALUES
  ('Trợ lý nghiên cứu, phòng thí nghiệm'),
  ('Khảo sát, nghiên cứu thị trường'),
  ('Biên tập, viết nội dung'),
  ('Kế toán, tài chính'),
  ('Hỗ trợ y tế, chăm sóc sức khỏe')
) AS v(name)
WHERE NOT EXISTS (SELECT 1 FROM categories c WHERE lower(c.name) = lower(v.name));
