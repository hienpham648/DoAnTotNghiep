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

-- Ngành học và năm học chỉ có với tài khoản đăng ký bằng email trường (.edu.vn): bỏ ngành học, năm học của
-- sinh viên mẫu còn dùng email cá nhân (chỉ động tới tài khoản mẫu 1001-1030, không đụng tài khoản thật).
UPDATE identity.student_profiles SET major = NULL, study_year = NULL
WHERE user_id IN (SELECT id FROM identity.users WHERE id BETWEEN 1001 AND 1030 AND email NOT LIKE '%.edu.vn');
UPDATE recruitment.student_profiles SET major = NULL, study_year = NULL
WHERE user_id IN (SELECT id FROM identity.users WHERE id BETWEEN 1001 AND 1030 AND email NOT LIKE '%.edu.vn');
UPDATE chat.student_profiles SET major = NULL, study_year = NULL
WHERE user_id IN (SELECT id FROM identity.users WHERE id BETWEEN 1001 AND 1030 AND email NOT LIKE '%.edu.vn');

-- Loại tài khoản của sinh viên mẫu dùng email cá nhân: số lẻ là "Đã tốt nghiệp" (giữ trường, thêm năm tốt nghiệp),
-- số chẵn là "Tự do" (không có trường). Email trường (.edu.vn) là sinh viên, không đặt loại.
UPDATE identity.student_profiles SET profile_kind = 'graduate', graduation_year = 2022 + (user_id % 3)
WHERE user_id IN (SELECT id FROM identity.users WHERE id BETWEEN 1001 AND 1030 AND email NOT LIKE '%.edu.vn') AND user_id % 2 = 1;
UPDATE identity.student_profiles SET profile_kind = 'free', school = NULL, graduation_year = NULL
WHERE user_id IN (SELECT id FROM identity.users WHERE id BETWEEN 1001 AND 1030 AND email NOT LIKE '%.edu.vn') AND user_id % 2 = 0;
UPDATE recruitment.student_profiles r SET profile_kind = i.profile_kind, graduation_year = i.graduation_year, school = i.school
FROM identity.student_profiles i WHERE r.user_id = i.user_id AND r.user_id BETWEEN 1001 AND 1030 AND i.profile_kind IS NOT NULL;
UPDATE chat.student_profiles c SET school = i.school
FROM identity.student_profiles i WHERE c.user_id = i.user_id AND c.user_id BETWEEN 1001 AND 1030 AND i.profile_kind = 'free';

-- Sinh viên mẫu "Đã tốt nghiệp" có ngành đã học (bắt buộc với loại này)
UPDATE identity.student_profiles SET major = (ARRAY['Quản trị kinh doanh','Công nghệ thông tin','Marketing','Kế toán','Ngôn ngữ Anh'])[1 + (user_id % 5)] WHERE profile_kind = 'graduate' AND user_id BETWEEN 1001 AND 1030;
UPDATE recruitment.student_profiles SET major = (ARRAY['Quản trị kinh doanh','Công nghệ thông tin','Marketing','Kế toán','Ngôn ngữ Anh'])[1 + (user_id % 5)] WHERE profile_kind = 'graduate' AND user_id BETWEEN 1001 AND 1030;
