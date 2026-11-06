-- Thêm ngành nghề phổ biến với việc làm bán thời gian của sinh viên (08/10/2026).
-- Bốn ngành đầu do nhóm yêu cầu, các ngành sau bổ sung theo những việc sinh viên hay làm.
-- Chạy lại nhiều lần không sao: ngành nào đã có (không phân biệt hoa thường) thì bỏ qua.
-- Chạy: psql -U postgres -d viecsv -f 17_them_nganh_nghe.sql   (file lưu UTF-8)

SET client_encoding TO 'UTF8';
SET search_path = recruitment;

INSERT INTO categories (name)
SELECT v.name
FROM (VALUES
  ('Giao hàng'),
  ('Chăm sóc khách hàng'),
  ('Chụp và chỉnh sửa ảnh'),
  ('Chỉnh sửa video'),
  ('Thu ngân'),
  ('Pha chế'),
  ('Tiếp thị, phát tờ rơi'),
  ('Nhập liệu'),
  ('Thiết kế đồ họa'),
  ('Lập trình, IT'),
  ('Marketing, mạng xã hội'),
  ('Livestream, bán hàng online'),
  ('Dịch thuật, ngoại ngữ'),
  ('Dọn dẹp, giúp việc theo giờ'),
  ('Bảo vệ, trông giữ xe')
) AS v(name)
WHERE NOT EXISTS (SELECT 1 FROM categories c WHERE lower(c.name) = lower(v.name));
