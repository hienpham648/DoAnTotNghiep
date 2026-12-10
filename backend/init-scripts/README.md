# Script database ViệcSV (PostgreSQL 18)

Mỗi dịch vụ có dữ liệu sở hữu **một database riêng** (database per service), chạy chung một máy chủ PostgreSQL:

| Dịch vụ | Database | Số bảng |
|---|---|---|
| identity-service | `viecsv_identity` | 17 |
| recruitment-service | `viecsv_recruitment` | 19 |
| chat-service | `viecsv_chat` | 8 |
| notification-service | `viecsv_notification` | 4 |
| payment-service | `viecsv_payment` | 2 |
| review-service | `viecsv_review` | 5 |
| moderation-service | `viecsv_moderation` | 6 |

assistant-service không lưu dữ liệu nên không có database. Trong mỗi database, bảng nằm trong schema cùng tên dịch vụ
(chọn bằng `currentSchema=...` trong `application.yml`). Không dịch vụ nào truy vấn được database của dịch vụ khác,
dữ liệu cần dùng chung được sao chép qua sự kiện Kafka. Spring không tự tạo bảng (`ddl-auto: none`), mọi thay đổi cấu
trúc phải viết thành script.

```
backend/init-scripts/
├── microservice/
│   ├── tao-database.sql        dựng mới cả bảy database
│   ├── database/<dịch vụ>.sql  cấu trúc đầy đủ của từng database (kèm dữ liệu danh mục ban đầu)
│   ├── tai-khoan-database.sql  mỗi dịch vụ một tài khoản, chỉ vào được database của mình (máy chủ thật)
│   ├── tao-admin.sql           biến một tài khoản đã đăng ký thành quản trị viên
│   ├── 50_outbox_va_chong_trung.sql  bảng cho luồng sự kiện; máy đã dựng database từ trước thì chạy file này một lần
│   └── 03_... đến 49_...       lịch sử nâng cấp của database chung `viecsv` trước khi tách, không chạy cho máy mới
└── du-lieu-mau/                dữ liệu để demo (không bắt buộc), xem README trong thư mục
```

## Dựng database mới

Chạy trong Git Bash ở thư mục gốc dự án, thay `<mật khẩu>` bằng mật khẩu tài khoản `postgres`:

```
PGPASSWORD=<mật khẩu> psql -U postgres -d postgres -v ON_ERROR_STOP=1 -f backend/init-scripts/microservice/tao-database.sql
```

## Máy đã có database chung `viecsv`

Tắt backend rồi chạy một lần, dữ liệu được chép sang bảy database mới và đối chiếu số dòng, database cũ giữ nguyên:

```
bash deploy/tach_database.sh --may-minh
```

PostgreSQL không nằm ở `Z:\AppLaptop\PostgreSQL` thì đặt thêm `PG_BIN=<thư mục bin>` trước lệnh. Trước khi tách,
database cũ phải đã chạy đủ các script nâng cấp đánh số.

## Bảng kỹ thuật cho sự kiện

Dịch vụ có phát sự kiện có thêm bảng `outbox_event` (Transactional Outbox): sự kiện được ghi cùng transaction với dữ liệu,
rồi mới gửi lên Kafka, nên Kafka ngừng hay dịch vụ sập thì không mất. notification-service có bảng `processed_event` để
sự kiện gửi lại không tạo thông báo, email lần nữa. Sự kiện bên nhận xử lý mãi không được thì nằm ở topic `<tên>.dlt`,
xem và phát lại bằng `deploy/phat_lai_su_kien_loi.sh`.

## Tạo quản trị viên

Trang đăng ký không tạo quản trị viên. Đăng ký một tài khoản thường trên web, sửa email ở dòng `v_email` trong
`microservice/tao-admin.sql`, chạy file trên database `viecsv_identity`, rồi **khởi động lại identity-service** để các
dịch vụ khác nhận vai trò mới.

## Thay đổi cấu trúc về sau

Viết một script mới đánh số tiếp theo (50, 51...) trong `microservice/`, ghi rõ chạy trên database nào, chạy trên
database đang dùng, cập nhật Entity tương ứng trong mã Java và file `database/<dịch vụ>.sql` (sinh lại bằng
`pg_dump --schema-only`). Một script chỉ được sửa database của một dịch vụ.
