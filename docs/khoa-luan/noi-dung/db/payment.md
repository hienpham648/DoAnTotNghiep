### Schema payment

Schema `payment` thuộc payment-service, chỉ có một bảng `payments`. Dịch vụ không đọc bảng của dịch vụ khác nên mỗi giao dịch lưu sẵn tên tin và tên công ty lúc tạo. Các cột job_id và company_id chỉ để tra cứu, không có khóa ngoại. Vì chỉ có một bảng nên sơ đồ không có đường nối.

![Sơ đồ cơ sở dữ liệu schema payment](hinh/erd-payment)

| Bảng | Mô tả |
|---|---|
| payments | Giao dịch phí đăng tin và gói mở khóa xem hồ sơ ứng viên 24 giờ qua payOS |

Bảng: Các bảng của schema payment

Ràng buộc và chỉ mục quan trọng:

- payments: UNIQUE order_code, CHECK amount lớn hơn 0, CHECK kind thuộc job_fee hoặc candidate_pass, CHECK tier thuộc standard, featured, urgent, CHECK status thuộc pending, paid, cancelled, expired, CHECK chk_payments_job_fee (job_fee bắt buộc có job_id và tier).
- Chỉ mục: idx_payments_job (job_id), idx_payments_company (company_id, created_at DESC), idx_payments_company_kind (company_id, kind, status).

<!-- NGUON: backend/init-scripts/microservice/05_thanh_toan.sql, 22_tach_thanh_toan.sql, 31_mo_khoa_xem_ho_so.sql; entity trong backend/payment-service -->
