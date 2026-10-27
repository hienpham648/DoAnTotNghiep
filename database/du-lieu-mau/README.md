# Dữ liệu mẫu (không bắt buộc)

## Bản hiện tại: microservice (27/10/2026)

Dữ liệu để demo và chụp ảnh báo cáo: 30 sinh viên, 10 nhà tuyển dụng đã xác minh, 40 tin tuyển dụng (đủ loại tin và
trạng thái), 124 đơn ứng tuyển, 28 lần làm việc, 43 đánh giá (có báo cáo, tranh chấp), thanh toán, báo xấu, góp ý,
tin nhắn, lượt xem tin, việc đã lưu. Ngày tháng rải trong khoảng 3 tháng trước 27/10/2026.

- Email đuôi `@viecsv.test` (không có thật, đã tắt gửi email cho các tài khoản này), mật khẩu chung `tram0147x`.
- Mã cố định: sinh viên 1001–1030, nhà tuyển dụng 1101–1110, tin 1001–1040, đơn ứng tuyển 10001 trở đi.
  Danh sách tài khoản: `mau_tai_khoan.tsv`.

Cách tạo (hệ thống đang chạy):

1. `python tao_du_lieu_mau.py`: sinh lại `mau_1_tai_khoan.sql`, `mau_2_du_lieu.sql`, `mau_tai_khoan.tsv` (cố định
   nhờ seed ngẫu nhiên, chạy lại ra y hệt).
2. Chạy `mau_1_tai_khoan.sql` (schema identity), rồi **khởi động lại identity-service**: lúc khởi động nó phát lại mọi
   tài khoản qua Kafka để các dịch vụ khác tạo bản sao. Chờ tới khi `recruitment.student_profiles` có đủ 30 sinh viên mẫu.
3. Chạy `mau_2_du_lieu.sql`.
4. `python tao_cv_mau.py`: tạo CV cho 15 sinh viên bằng chức năng Tạo CV và gắn vào đơn ứng tuyển của họ.

Xóa: `xoa_du_lieu_mau.sql` (không đụng tài khoản thật), rồi xóa thư mục `services/uploads/identity/cv/10xx`.

## Bản cũ: monolith

- `02_seed.sql`: 11 tài khoản mẫu (mật khẩu chung `Matkhau@123`), chạy ngay sau `01_schema.sql`.
- `06_jobs_seed.sql`: tin tuyển dụng, đơn ứng tuyển mẫu, chạy ngay sau `05_jobs.sql`.

Muốn dùng thì phải chạy trên database mới, xen đúng vị trí trên (vì các file sau như 08, 10 dựa vào dữ liệu đã có).
