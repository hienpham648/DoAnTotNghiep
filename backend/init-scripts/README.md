# Script database ViệcSV (PostgreSQL 18)

Một database tên `viecsv`, mỗi dịch vụ một schema: `identity`, `recruitment`, `chat`, `notification`, `payment`,
`review`, `moderation` (assistant-service không có database). Dịch vụ chỉ đọc ghi schema của mình, chọn bằng
`currentSchema=...` trong `application.yml`. Spring không tự tạo bảng (`ddl-auto: none`), mọi thay đổi cấu trúc
phải viết thành script.

```
backend/init-scripts/
├── microservice/
│   ├── schema.sql              cấu trúc đầy đủ hiện tại (7 schema, 53 bảng), dùng để dựng database mới
│   ├── du-lieu-danh-muc.sql    dữ liệu ban đầu: 3 thành phố và 26 ngành nghề
│   ├── tao-admin.sql           biến một tài khoản đã đăng ký thành quản trị viên
│   ├── 03_... đến 34_...       lịch sử nâng cấp từng bước, chỉ dùng cho database đã tạo trước đó
│   └── 21_kafka_nhom_doc.sh    đặt vị trí đọc Kafka của các nhóm dịch vụ (khi nâng cấp từ bản cũ)
└── du-lieu-mau/                dữ liệu để demo (không bắt buộc), xem README trong thư mục
```

## Dựng database mới

Chạy trong Git Bash, thay `<mật khẩu>` bằng mật khẩu tài khoản `postgres`:

```
PGPASSWORD=<mật khẩu> psql -U postgres -c "CREATE DATABASE viecsv ENCODING 'UTF8' TEMPLATE template0"
PGPASSWORD=<mật khẩu> psql -U postgres -d viecsv -f backend/init-scripts/microservice/schema.sql
PGPASSWORD=<mật khẩu> psql -U postgres -d viecsv -f backend/init-scripts/microservice/du-lieu-danh-muc.sql
```

Khi dùng `schema.sql` thì **không chạy** các script đánh số 03 đến 36, vì file này đã gồm kết quả của chúng.

## Tạo quản trị viên

Trang đăng ký không tạo quản trị viên. Đăng ký một tài khoản thường trên web, sửa email ở dòng `v_email` trong
`microservice/tao-admin.sql`, chạy file, rồi **khởi động lại identity-service** để các dịch vụ khác nhận vai trò mới.

## Thay đổi cấu trúc về sau

Viết một script mới đánh số tiếp theo (35, 36...) trong `microservice/`, chạy trên database đang dùng, và cập nhật
Entity tương ứng trong mã Java. Khi cần bản `schema.sql` mới thì sinh lại bằng `pg_dump --schema-only`.
