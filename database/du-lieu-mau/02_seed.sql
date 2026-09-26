-- =====================================================================
-- Dữ liệu mẫu cho phần tài khoản (chạy sau 01_schema.sql)
-- CSDL: PostgreSQL. Khớp với dữ liệu mẫu trên giao diện web.
--
-- Mật khẩu của MỌI tài khoản mẫu: Matkhau@123
-- (cột password_hash là mã băm bcrypt của mật khẩu này)
-- =====================================================================

-- ---------------------------------------------------------------------
-- Tài khoản
-- ---------------------------------------------------------------------
INSERT INTO users (id, email, password_hash, role, status, email_verified_at, created_at) VALUES
  (1,  'admin@viecsv.vn',            '$2b$10$dWRdPFjwCjS3Za7rmo3/QOUNhsnRr3cOhd.KhD8QrGQEV0qwRsI9i', 'admin',    'active',     '2026-08-01 08:00:00+07', '2026-08-01 08:00:00+07'),
  (2,  'minhanh@sv.edu.vn',          '$2b$10$dWRdPFjwCjS3Za7rmo3/QOUNhsnRr3cOhd.KhD8QrGQEV0qwRsI9i', 'student',  'active',     '2026-09-01 20:15:00+07', '2026-09-01 20:10:00+07'),
  (3,  'hoangnam@sv.edu.vn',         '$2b$10$dWRdPFjwCjS3Za7rmo3/QOUNhsnRr3cOhd.KhD8QrGQEV0qwRsI9i', 'student',  'active',     '2026-08-20 09:05:00+07', '2026-08-20 09:00:00+07'),
  (4,  'thuha@sv.edu.vn',            '$2b$10$dWRdPFjwCjS3Za7rmo3/QOUNhsnRr3cOhd.KhD8QrGQEV0qwRsI9i', 'student',  'active',     '2026-09-10 14:32:00+07', '2026-09-10 14:30:00+07'),
  (5,  'quocbao@sv.edu.vn',          '$2b$10$dWRdPFjwCjS3Za7rmo3/QOUNhsnRr3cOhd.KhD8QrGQEV0qwRsI9i', 'student',  'unverified', NULL,                     '2026-09-23 22:40:00+07'),
  (6,  'tuyendung@moclan.vn',        '$2b$10$dWRdPFjwCjS3Za7rmo3/QOUNhsnRr3cOhd.KhD8QrGQEV0qwRsI9i', 'employer', 'active',     '2026-08-15 10:02:00+07', '2026-08-15 10:00:00+07'),
  (7,  'lienhe@trithuc.edu.vn',      '$2b$10$dWRdPFjwCjS3Za7rmo3/QOUNhsnRr3cOhd.KhD8QrGQEV0qwRsI9i', 'employer', 'active',     '2026-08-18 15:21:00+07', '2026-08-18 15:20:00+07'),
  (8,  'tuyendung@nhasachhoasen.vn', '$2b$10$dWRdPFjwCjS3Za7rmo3/QOUNhsnRr3cOhd.KhD8QrGQEV0qwRsI9i', 'employer', 'active',     '2026-08-22 09:11:00+07', '2026-08-22 09:10:00+07'),
  (9,  'hr@tienloi24h.vn',           '$2b$10$dWRdPFjwCjS3Za7rmo3/QOUNhsnRr3cOhd.KhD8QrGQEV0qwRsI9i', 'employer', 'active',     '2026-08-25 13:46:00+07', '2026-08-25 13:45:00+07'),
  (10, 'hr@songxanh.vn',             '$2b$10$dWRdPFjwCjS3Za7rmo3/QOUNhsnRr3cOhd.KhD8QrGQEV0qwRsI9i', 'employer', 'active',     '2026-09-24 11:01:00+07', '2026-09-24 11:00:00+07'),
  (11, 'kiemtien.nhanh@mail.com',    '$2b$10$dWRdPFjwCjS3Za7rmo3/QOUNhsnRr3cOhd.KhD8QrGQEV0qwRsI9i', 'employer', 'active',     '2026-09-12 23:06:00+07', '2026-09-12 23:05:00+07');

-- Tài khoản spam bị quản trị viên khóa
UPDATE users
SET status = 'locked', locked_at = '2026-09-13 08:30:00+07', locked_by = 1,
    lock_reason = 'Đăng tin tuyển dụng có dấu hiệu lừa đảo, yêu cầu nộp phí trước khi nhận việc'
WHERE id = 11;

-- ---------------------------------------------------------------------
-- Quản trị viên
-- ---------------------------------------------------------------------
INSERT INTO admin_profiles (user_id, full_name, phone) VALUES
  (1, 'Quản trị viên', '0236 3 888 999');

-- ---------------------------------------------------------------------
-- Sinh viên
-- ---------------------------------------------------------------------
INSERT INTO student_profiles
  (user_id, full_name, phone, date_of_birth, gender, school, major, study_year, city, bio, cv_url, cv_file_name) VALUES
  (2, 'Nguyễn Minh Anh', '0905123456', '2004-05-12', 'female', 'Đại học Bách khoa Đà Nẵng', 'Công nghệ thông tin', 3, 'Đà Nẵng',
      'Năng động, đúng giờ, từng làm phục vụ quán cà phê 6 tháng.', '/uploads/cv/2/CV_NguyenMinhAnh.pdf', 'CV_NguyenMinhAnh.pdf'),
  (3, 'Trần Hoàng Nam', '0935222111', '2003-11-02', 'male', 'Đại học Kinh tế Đà Nẵng', 'Quản trị kinh doanh', 4, 'Đà Nẵng',
      'Có kinh nghiệm pha chế và bán hàng.', NULL, NULL),
  (4, 'Lê Thu Hà', '0914555888', '2005-02-20', 'female', 'Đại học Sư phạm Đà Nẵng', 'Sư phạm Tiếng Anh', 2, 'Đà Nẵng',
      'IELTS 7.0, thích làm việc với trẻ em.', NULL, NULL),
  (5, 'Phạm Quốc Bảo', '0987654321', '2005-08-15', 'male', 'Đại học Duy Tân', 'Du lịch', 2, 'Đà Nẵng',
      NULL, NULL, NULL);

INSERT INTO skills (id, name) VALUES
  (1, 'Giao tiếp'), (2, 'Tin học văn phòng'), (3, 'Tiếng Anh giao tiếp'), (4, 'Pha chế'),
  (5, 'Bán hàng'), (6, 'Chăm sóc khách hàng'), (7, 'Viết nội dung'), (8, 'Dạy kèm');

INSERT INTO student_skills (student_id, skill_id) VALUES
  (2, 1), (2, 2), (2, 3),
  (3, 4), (3, 5), (3, 6),
  (4, 3), (4, 8),
  (5, 1);

-- 1 = Thứ Hai ... 7 = Chủ nhật
INSERT INTO student_availabilities (student_id, day_of_week, shift) VALUES
  (2, 1, 'evening'), (2, 3, 'evening'), (2, 5, 'evening'),
  (2, 6, 'morning'), (2, 6, 'afternoon'), (2, 7, 'morning'), (2, 7, 'afternoon'),
  (3, 1, 'morning'), (3, 2, 'morning'), (3, 3, 'morning'), (3, 4, 'morning'), (3, 5, 'evening'),
  (4, 2, 'afternoon'), (4, 4, 'afternoon'), (4, 6, 'evening'), (4, 7, 'evening'),
  (5, 6, 'morning'), (5, 7, 'morning');

-- ---------------------------------------------------------------------
-- Nhà tuyển dụng
-- ---------------------------------------------------------------------
INSERT INTO companies
  (user_id, company_name, tax_code, industry, company_size, contact_name, phone, address, city, description,
   verification_status, verified_at, verified_by, reject_reason) VALUES
  (6, 'Cà phê Mộc Lan', '0401234567', 'Phục vụ, F&B', '10-49', 'Võ Thị Lan', '0236 3 812 345',
      '45 Lê Lợi, Hải Châu', 'Đà Nẵng',
      'Chuỗi 3 quán cà phê tại Đà Nẵng, thường xuyên tuyển sinh viên làm ca linh hoạt, có đào tạo pha chế từ đầu.',
      'verified', '2026-08-16 09:00:00+07', 1, NULL),
  (7, 'Trung tâm Gia sư Tri Thức', '0402345678', 'Gia sư, trợ giảng', '10-49', 'Đặng Văn Trí', '0236 3 745 678',
      '12 Nguyễn Văn Linh, Thanh Khê', 'Đà Nẵng',
      'Kết nối gia sư sinh viên với học sinh cấp 2, cấp 3. Hỗ trợ giáo án và theo dõi tiến độ học.',
      'verified', '2026-08-19 10:30:00+07', 1, NULL),
  (8, 'Nhà sách Hoa Sen', '0313456789', 'Bán hàng', '50-199', 'Ngô Thanh Tâm', '028 3 930 1234',
      '88 Nguyễn Thị Minh Khai, Quận 3', 'TP. Hồ Chí Minh',
      'Nhà sách và văn phòng phẩm, tuyển nhân viên bán hàng cuối tuần và mùa cao điểm năm học.',
      'verified', '2026-08-23 08:45:00+07', 1, NULL),
  (9, 'Chuỗi cửa hàng Tiện Lợi 24h', '0314567890', 'Bán hàng', '200+', 'Huỳnh Minh Khoa', '028 3 865 4321',
      '210 Cách Mạng Tháng 8, Quận 10', 'TP. Hồ Chí Minh',
      'Hệ thống cửa hàng tiện lợi mở cửa 24/7, nhiều ca làm phù hợp lịch học của sinh viên.',
      'verified', '2026-08-26 14:00:00+07', 1, NULL),
  (10, 'Truyền thông Sóng Xanh', '0105678901', 'Văn phòng, nội dung', '10-49', 'Bùi Thu Trang', '024 3 795 1111',
      '19 Duy Tân, Cầu Giấy', 'Hà Nội',
      'Agency nội dung số, tuyển cộng tác viên viết bài và hỗ trợ tổ chức sự kiện.',
      'pending', NULL, NULL, NULL),
  (11, 'Việc Nhẹ Lương Cao', NULL, 'Khác', '1-9', NULL, NULL,
      NULL, 'TP. Hồ Chí Minh',
      'Việc nhẹ lương cao, làm tại nhà, thu nhập 10 triệu/tuần.',
      'rejected', NULL, NULL, 'Không cung cấp mã số thuế và địa chỉ kinh doanh');

-- ---------------------------------------------------------------------
-- Dữ liệu mẫu tự đặt id, nên phải đẩy bộ đếm id lên sau số lớn nhất.
-- Nếu thiếu bước này, lần thêm tài khoản mới đầu tiên sẽ bị trùng id = 1.
-- ---------------------------------------------------------------------
SELECT setval(pg_get_serial_sequence('users', 'id'),  (SELECT MAX(id) FROM users));
SELECT setval(pg_get_serial_sequence('skills', 'id'), (SELECT MAX(id) FROM skills));
