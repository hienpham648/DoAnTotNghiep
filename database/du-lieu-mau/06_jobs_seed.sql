-- =====================================================================
-- Dữ liệu mẫu tin tuyển dụng, đơn ứng tuyển (chạy sau 05_jobs.sql)
-- Nhà tuyển dụng: 6 Cà phê Mộc Lan, 7 Gia sư Tri Thức, 8 Nhà sách Hoa Sen,
--                 9 Tiện Lợi 24h, 10 Truyền thông Sóng Xanh (xem 02_seed.sql)
-- Sinh viên: 2 Minh Anh, 3 Hoàng Nam, 4 Thu Hà, 5 Quốc Bảo
-- =====================================================================

-- Ngành nghề id 1-6 đã có sẵn từ 05_jobs.sql (thêm theo đúng thứ tự nên id trùng khớp)

INSERT INTO jobs (id, company_id, category_id, title, description, requirements, benefits, city, address,
                  salary_min, salary_max, salary_unit, slots, deadline, status, reviewed_by, reviewed_at, created_at) VALUES
  (1, 6, 1, 'Nhân viên phục vụ ca tối',
      'Order, phục vụ đồ uống, dọn bàn và hỗ trợ thu ngân khi đông khách. Ca tối từ 18h00 đến 22h30.',
      E'Sinh viên từ năm 1 trở lên\nLàm tối thiểu 3 ca/tuần\nGiao tiếp vui vẻ, nhanh nhẹn',
      E'Được đào tạo pha chế\nThưởng doanh thu cuối tháng\nMiễn phí đồ uống trong ca',
      'Đà Nẵng', '45 Lê Lợi, Hải Châu', 25000, 28000, 'hour', 4, '2026-10-15', 'approved', 1, '2026-09-20 10:00+07', '2026-09-20 09:00+07'),
  (2, 7, 3, 'Gia sư Toán lớp 8',
      'Dạy kèm Toán lớp 8 tại nhà học sinh, 3 buổi/tuần, mỗi buổi 2 giờ.',
      E'Sinh viên khối ngành Sư phạm, Kỹ thuật hoặc Kinh tế\nĐiểm Toán THPT từ 8.0\nCó phương tiện đi lại',
      E'Được hỗ trợ giáo án\nNhận lương theo tuần',
      'Đà Nẵng', 'Thanh Khê, Đà Nẵng', 150000, 180000, 'shift', 2, '2026-10-05', 'approved', 1, '2026-09-22 10:00+07', '2026-09-22 08:30+07'),
  (3, 8, 2, 'Nhân viên bán hàng cuối tuần',
      'Tư vấn sách, sắp xếp kệ hàng và hỗ trợ khách tìm sản phẩm vào thứ Bảy, Chủ nhật.',
      E'Làm đủ 2 ngày cuối tuần\nYêu thích sách là một lợi thế',
      E'Giảm 20% khi mua sách\nPhụ cấp gửi xe',
      'TP. Hồ Chí Minh', '88 Nguyễn Thị Minh Khai, Quận 3', 24000, 26000, 'hour', 6, '2026-10-20', 'approved', 1, '2026-09-18 10:00+07', '2026-09-18 09:00+07'),
  (4, 7, 3, 'Trợ giảng tiếng Anh thiếu nhi',
      'Hỗ trợ giáo viên chính trong lớp tiếng Anh cho trẻ 6–10 tuổi: quản lý lớp, chấm bài, tổ chức trò chơi.',
      E'IELTS 6.0 hoặc tương đương\nKiên nhẫn, yêu trẻ',
      E'Được đào tạo phương pháp giảng dạy\nCó giấy xác nhận kinh nghiệm',
      'Đà Nẵng', '12 Nguyễn Văn Linh, Thanh Khê', 30000, 35000, 'hour', 3, '2026-10-10', 'approved', 1, '2026-09-23 10:00+07', '2026-09-23 09:00+07'),
  (5, 9, 2, 'Thu ngân cửa hàng tiện lợi ca sáng',
      'Tính tiền, kiểm hàng và giữ cửa hàng gọn gàng trong ca 6h00–12h00.',
      E'Trung thực, cẩn thận\nLàm tối thiểu 4 ca/tuần',
      E'Thưởng chuyên cần\nĐồng phục miễn phí',
      'TP. Hồ Chí Minh', '210 Cách Mạng Tháng 8, Quận 10', 23000, 25000, 'hour', 2, '2026-10-01', 'approved', 1, '2026-09-15 10:00+07', '2026-09-15 09:00+07'),
  (6, 10, 5, 'Cộng tác viên viết nội dung',
      'Viết bài blog và mạng xã hội theo đề bài có sẵn, làm việc từ xa, họp nhóm online mỗi tuần.',
      E'Viết tiếng Việt tốt, đúng chính tả\nNộp 2 bài viết mẫu khi ứng tuyển',
      E'Làm việc từ xa\nĐược góp ý bởi biên tập viên',
      'Hà Nội', '19 Duy Tân, Cầu Giấy', 3000000, 5000000, 'month', 3, '2026-10-25', 'approved', 1, '2026-09-24 10:00+07', '2026-09-24 09:00+07'),
  (7, 9, 4, 'Nhân viên kho đóng gói đơn hàng',
      'Đóng gói, dán nhãn và phân loại đơn hàng thương mại điện tử.',
      E'Sức khỏe tốt\nLàm được ca 14h00–22h00',
      E'Tăng lương theo năng suất\nHỗ trợ bữa tối',
      'Hà Nội', 'KCN Nam Thăng Long, Bắc Từ Liêm', 25000, 30000, 'hour', 10, '2026-10-12', 'approved', 1, '2026-09-21 10:00+07', '2026-09-21 09:00+07'),
  (8, 6, 1, 'Phụ bếp ca trưa',
      'Sơ chế nguyên liệu, chuẩn bị bánh ngọt và phụ bếp chính trong ca 10h00–14h00.',
      E'Có giấy khám sức khỏe\nƯu tiên người từng làm bếp',
      E'Bao bữa trưa',
      'Đà Nẵng', '45 Lê Lợi, Hải Châu', 24000, 26000, 'hour', 2, '2026-10-30', 'pending', NULL, NULL, '2026-09-25 09:00+07'),
  (9, 10, 6, 'Nhân viên hỗ trợ sự kiện',
      'Check-in khách mời, hướng dẫn chỗ ngồi và hỗ trợ hậu cần cho hội thảo cuối tuần.',
      E'Ngoại hình gọn gàng\nCó mặt đúng giờ',
      E'Được cấp áo sự kiện\nNhận lương ngay sau sự kiện',
      'TP. Hồ Chí Minh', 'Nhà văn hóa Thanh Niên, Quận 1', 300000, 350000, 'shift', 15, '2026-10-08', 'pending', NULL, NULL, '2026-09-25 10:00+07'),
  (10, 6, 1, 'Barista ca sáng',
      'Pha chế cà phê và đồ uống theo công thức của quán, ca 6h30–11h30.',
      E'Đã có kinh nghiệm pha chế',
      E'Thưởng theo đánh giá của khách',
      'Đà Nẵng', '45 Lê Lợi, Hải Châu', 26000, 30000, 'hour', 2, '2026-09-10', 'closed', 1, '2026-08-25 10:00+07', '2026-08-25 09:00+07');

INSERT INTO job_shifts (job_id, shift) VALUES
  (1, 'evening'),
  (2, 'evening'),
  (3, 'morning'), (3, 'afternoon'),
  (4, 'afternoon'),
  (5, 'morning'),
  (6, 'afternoon'), (6, 'evening'),
  (7, 'afternoon'), (7, 'evening'),
  (8, 'morning'), (8, 'afternoon'),
  (9, 'morning'), (9, 'afternoon'),
  (10, 'morning');

INSERT INTO applications (id, job_id, student_id, message, status, feedback, reviewed_at, created_at) VALUES
  (1, 1, 2, 'Em có thể làm 4 ca tối mỗi tuần và cả ngày Chủ nhật.', 'pending', NULL, NULL, '2026-09-22 20:00+07'),
  (2, 3, 2, NULL, 'accepted', 'Mời bạn đến nhận việc lúc 8h00 thứ Bảy tuần này.', '2026-09-20 15:00+07', '2026-09-19 19:00+07'),
  (3, 5, 2, NULL, 'rejected', 'Cửa hàng cần người làm đủ 4 ca sáng mỗi tuần.', '2026-09-17 09:00+07', '2026-09-16 21:00+07'),
  (4, 1, 3, NULL, 'accepted', NULL, '2026-09-22 09:00+07', '2026-09-21 18:00+07'),
  (5, 1, 4, 'Em từng làm phục vụ 6 tháng ở quán trà sữa.', 'pending', NULL, NULL, '2026-09-23 12:00+07'),
  (6, 1, 5, NULL, 'pending', NULL, NULL, '2026-09-24 22:00+07'),
  (7, 10, 3, NULL, 'accepted', NULL, '2026-08-29 10:00+07', '2026-08-28 20:00+07');

INSERT INTO saved_jobs (student_id, job_id) VALUES (2, 2), (2, 6);

-- Dữ liệu mẫu tự đặt id: đẩy bộ đếm lên để bản ghi thêm sau không bị trùng id
SELECT setval(pg_get_serial_sequence('jobs', 'id'),         (SELECT MAX(id) FROM jobs));
SELECT setval(pg_get_serial_sequence('applications', 'id'), (SELECT MAX(id) FROM applications));
