### Dịch vụ payment-service

#### Sơ đồ lớp

payment-service quản lý giao dịch thanh toán qua payOS: phí đăng tin (`job_fee`) và gói mở khóa xem hồ sơ ứng viên 24 giờ (`candidate_pass`). Dịch vụ chỉ có một thực thể `Payment`. Giao tiếp với cổng thanh toán qua interface `PaymentGateway` do lớp `PayOsGateway` cài đặt, nên đổi nhà cung cấp chỉ cần viết lớp mới. `RecruitmentClient` hỏi recruitment-service giá, trạng thái xác minh và gói đang có qua REST nội bộ. Khi tiền về, dịch vụ phát sự kiện Kafka `payment.paid` để recruitment-service cho tin hiển thị hoặc ghi gói mở khóa. Tin tuyển dụng và công ty thuộc dịch vụ khác nên `Payment` chỉ giữ mã, cùng tên tin và tên công ty lúc tạo giao dịch.

![Sơ đồ lớp của payment-service](hinh/class-payment)

#### Đặc tả các thực thể

##### Thực thể Payment (bảng payments)

| STT | Tên cột | Kiểu dữ liệu | Ràng buộc và ghi chú |
|---|---|---|---|
| 1 | id | bigint | Khóa chính, tự sinh |
| 2 | kind | varchar(20) | NOT NULL, mặc định job_fee, CHECK thuộc job_fee hoặc candidate_pass |
| 3 | job_id | bigint | Mã tin tuyển dụng, NULL với candidate_pass, không có khóa ngoại |
| 4 | job_title | varchar(200) | NOT NULL, tên tin lúc tạo giao dịch (với candidate_pass là tên gói) |
| 5 | company_id | bigint | NOT NULL, mã nhà tuyển dụng, không có khóa ngoại |
| 6 | company_name | varchar(200) | NOT NULL, tên công ty lúc tạo giao dịch |
| 7 | tier | varchar(20) | CHECK thuộc standard, featured, urgent, NULL với candidate_pass |
| 8 | amount | integer | NOT NULL, CHECK lớn hơn 0, số tiền (đồng) |
| 9 | order_code | bigint | NOT NULL, UNIQUE, mã đơn gửi payOS |
| 10 | status | varchar(20) | NOT NULL, mặc định pending, CHECK thuộc pending, paid, cancelled, expired |
| 11 | description | varchar(50) | NOT NULL, nội dung chuyển khoản |
| 12 | payment_link_id | varchar(100) | Mã liên kết thanh toán của payOS |
| 13 | checkout_url | text | Trang thanh toán của payOS |
| 14 | qr_code | text | Chuỗi mã VietQR để web vẽ mã QR |
| 15 | account_name | varchar(200) | Tên chủ tài khoản nhận tiền |
| 16 | account_number | varchar(50) | Số tài khoản nhận tiền |
| 17 | expires_at | timestamptz | NOT NULL, hạn của mã thanh toán |
| 18 | paid_at | timestamptz | Lúc tiền về |
| 19 | created_at | timestamptz | NOT NULL, mặc định now() |

Bảng: Đặc tả thực thể Payment

Ghi chú: CHECK chk_payments_job_fee, giao dịch job_fee bắt buộc có job_id và tier. Chỉ mục idx_payments_job (job_id), idx_payments_company (company_id, created_at DESC), idx_payments_company_kind (company_id, kind, status).

<!-- NGUON: backend/payment-service/.../payment/Payment.java, PaymentService.java, PaymentGateway.java; backend/init-scripts/microservice/05_thanh_toan.sql, 22_tach_thanh_toan.sql, 31_mo_khoa_xem_ho_so.sql -->
