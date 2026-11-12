-- Đổi email của khoảng hai phần ba sinh viên mẫu sang email trường (đuôi .edu.vn) để demo huy hiệu "Sinh viên".
-- Sinh viên có mã chia hết cho 3 giữ email cá nhân (@viecsv.test) nên không có huy hiệu.
-- Email thông báo của sinh viên mẫu đã tắt (notification.email_settings) nên không gửi thư thật tới các địa chỉ này.
-- Chạy: psql -U postgres -d viecsv -f mau_3_email_truong.sql (an toàn khi chạy lại)
WITH map(school, domain) AS (VALUES
  ('Đại học Tôn Đức Thắng', 'student.tdtu.edu.vn'),
  ('Đại học Khoa học Xã hội và Nhân văn TP.HCM', 'hcmussh.edu.vn'),
  ('Đại học Sư phạm TP.HCM', 'student.hcmue.edu.vn'),
  ('Đại học Kinh tế TP.HCM', 'st.ueh.edu.vn'),
  ('Đại học Bách khoa TP.HCM', 'hcmut.edu.vn'),
  ('Đại học Kinh tế Quốc dân', 'st.neu.edu.vn'),
  ('Học viện Báo chí và Tuyên truyền', 'ajc.edu.vn'),
  ('Học viện Ngân hàng', 'hub.edu.vn'),
  ('Đại học Hà Nội', 'hanu.edu.vn'),
  ('Đại học Sư phạm Hà Nội', 'hnue.edu.vn'),
  ('Đại học Duy Tân', 'dtu.edu.vn')
), target AS (
  SELECT u.id, split_part(u.email, '@', 1) || '@' || m.domain AS new_email
  FROM identity.users u
  JOIN identity.student_profiles s ON s.user_id = u.id
  JOIN map m ON m.school = s.school
  WHERE u.id BETWEEN 1001 AND 1030 AND u.id % 3 <> 0 AND u.email LIKE '%@viecsv.test'
), upd AS (
  UPDATE identity.users u SET email = t.new_email FROM target t WHERE u.id = t.id RETURNING u.id, u.email
)
UPDATE recruitment.student_profiles r SET email = upd.email FROM upd WHERE r.user_id = upd.id;
