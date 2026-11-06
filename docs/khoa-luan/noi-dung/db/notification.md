### Schema notification

Schema `notification` thuộc notification-service, gồm ba bảng: thông báo ở cái chuông, cài đặt nhận email và bản sao tài khoản. Bảng notifications không có khóa ngoại tới users vì thông báo có thể tới trước bản sao tài khoản. Schema không có khóa ngoại tới schema khác.

![Sơ đồ cơ sở dữ liệu schema notification](hinh/erd-notification)

| Bảng | Mô tả |
|---|---|
| notifications | Thông báo gửi tới người dùng, read_at NULL là chưa xem |
| email_settings | Lựa chọn nhận email thông báo quan trọng của từng người |
| users | Bản sao tài khoản (mã, email, vai trò), đồng bộ qua Kafka |

Bảng: Các bảng của schema notification

Ràng buộc và chỉ mục quan trọng:

- notifications: chỉ mục idx_notifications_user (user_id, id DESC). Chỉ mục một phần idx_notifications_unread (user_id) WHERE read_at IS NULL để đếm nhanh thông báo chưa xem.
- email_settings: khóa chính user_id, khóa ngoại tới users(id) ON DELETE CASCADE.
- users: CHECK role thuộc student, employer, admin.

<!-- NGUON: backend/init-scripts/microservice/schema.sql; backend/init-scripts/microservice/15_email_thong_bao.sql, 20_tach_thong_bao_chat.sql; entity trong backend/notification-service -->
