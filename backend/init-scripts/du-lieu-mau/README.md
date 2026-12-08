# Dữ liệu mẫu (không bắt buộc)

Mỗi dịch vụ một database, nên các file `.sql` ở đây tự chuyển database bằng `\connect`. Chạy bằng `psql` (không chạy
được trong ô truy vấn của pgAdmin): `psql -U postgres -d postgres -v ON_ERROR_STOP=1 -f <tên file>`.

## Dữ liệu mẫu (27/10/2026)

Dữ liệu để demo và chụp ảnh báo cáo: 30 sinh viên, 10 nhà tuyển dụng đã xác minh, 40 tin tuyển dụng (đủ loại tin và
trạng thái), 124 đơn ứng tuyển, 28 lần làm việc, 24 đánh giá của nhà tuyển dụng về sinh viên (có phản hồi, một đánh giá bị báo cáo), thanh toán, báo xấu, góp ý,
tin nhắn, lượt xem tin, việc đã lưu. Ngày tháng rải trong khoảng 3 tháng trước 27/10/2026.

- Email đuôi `@viecsv.test` (không có thật, đã tắt gửi email cho các tài khoản này), mật khẩu chung `tram0147x`.
- Mã cố định: sinh viên 1001–1030, nhà tuyển dụng 1101–1110, tin 1001–1040, đơn ứng tuyển 10001 trở đi.
  Danh sách tài khoản: `mau_tai_khoan.tsv`.

Cách tạo (hệ thống đang chạy):

1. `python tao_du_lieu_mau.py`: sinh lại `mau_1_tai_khoan.sql`, `mau_2_du_lieu.sql`, `mau_tai_khoan.tsv` (cố định
   nhờ seed ngẫu nhiên, chạy lại ra y hệt).
2. Chạy `mau_1_tai_khoan.sql` (database `viecsv_identity`), rồi **khởi động lại identity-service**: lúc khởi động nó phát lại mọi
   tài khoản qua Kafka để các dịch vụ khác tạo bản sao. Chờ tới khi `recruitment.student_profiles` có đủ 30 sinh viên mẫu.
3. Chạy `mau_2_du_lieu.sql`.
4. `python tao_cv_mau.py`: tạo CV cho 15 sinh viên bằng chức năng Tạo CV và gắn vào đơn ứng tuyển của họ.
5. Chạy `mau_3_email_truong.sql` (email trường, loại tài khoản Đã tốt nghiệp / Tự do) và `mau_4_uoc_tinh_thu_nhap.sql`
   (số giờ mỗi ca, số buổi mỗi tuần của tin mẫu để có dòng ước tính thu nhập mỗi tuần). Sau `mau_3` khởi động lại
   identity-service để các dịch vụ khác nhận hồ sơ mới.

Xóa: `xoa_du_lieu_mau.sql` (không đụng tài khoản thật), rồi xóa thư mục `backend/uploads/identity/cv/10xx`.

Ảnh minh chứng cho các đánh giá mẫu 1-2 sao và đánh giá bị báo cáo (ảnh tin nhắn, bảng chấm công, biên lai giả lập trong `anh-minh-chung/`, tạo bằng `anh-minh-chung/tao_anh.cjs`): chạy `python gan_anh_minh_chung.py` sau khi nạp dữ liệu mẫu. Script chép ảnh vào `backend/uploads` và ghi khóa ảnh vào `review.reviews`, chạy lại nhiều lần được.

Đánh giá dịch vụ mẫu (mục Phản hồi dịch vụ của quản trị viên): chạy `python tao_danh_gia_dich_vu.py` khi hệ thống đang bật. Script dùng nhà tuyển dụng mẫu 1101-1110 (phí đăng tin theo giao dịch đã thanh toán, trợ lý AI) và sinh viên mẫu 1001-1030 (gợi ý việc làm, trợ lý AI), gọi đúng API, có cả đánh giá thấp kèm lý do, rồi rải ngày trong 30 ngày gần nhất. Chạy lại thì xóa đánh giá cũ của tài khoản mẫu rồi tạo lại.

## Dữ liệu thêm (02/12/2026)

Bộ thứ hai bổ sung cho trang Việc làm và Tìm ứng viên: 90 sinh viên (38 email trường, 25 Đã tốt nghiệp, 27 Tự do), 67 nhà tuyển dụng đã xác minh, 107 tin tuyển dụng
(93 đang tuyển, 7 chờ duyệt, 5 đã đóng, 2 bị từ chối), 47 giao dịch phí đăng tin. Tên người, tên đơn vị, mã số thuế đều tự bịa. Mã: sinh viên 2001-2090, nhà tuyển dụng 2101-2167, tin 2001-2299.
Nhà tuyển dụng email `@viecsv.test`, sinh viên email trường hoặc email cá nhân, mật khẩu chung `tram0147x`, đã tắt gửi thư. Danh sách: `them_tai_khoan.tsv`.

1. `python tao_them_du_lieu.py` sinh `them_1_tai_khoan.sql`, `them_2_tin.sql`, `them_xoa.sql` (cố định nhờ seed ngẫu nhiên).
2. Chạy `them_1_tai_khoan.sql`, khởi động lại identity-service, chờ recruitment có đủ bản sao tài khoản mã 2001-2167.
3. Chạy `them_2_tin.sql`.

Xóa: `them_xoa.sql` (chỉ động tới mã 2001-2167 và tin của các tài khoản đó).
