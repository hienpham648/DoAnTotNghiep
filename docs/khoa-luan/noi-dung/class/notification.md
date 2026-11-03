### Dịch vụ notification-service

#### Sơ đồ lớp

notification-service lưu thông báo ở cái chuông và lựa chọn nhận email của từng người dùng. Dịch vụ có hai thực thể sở hữu là `Notification` và `EmailSetting`, cùng lớp bản sao `User` (chỉ giữ email để gửi thư và vai trò để biết ai là quản trị viên), cập nhật khi nhận sự kiện Kafka `identity.user`. Cột `user_id` của thông báo chỉ lưu mã tài khoản, không có khóa ngoại.

![Sơ đồ lớp của notification-service](hinh/class-notification)

#### Đặc tả các thực thể

##### Thực thể Notification (bảng notifications)

| STT | Tên cột | Kiểu dữ liệu | Ràng buộc và ghi chú |
|---|---|---|---|
| 1 | id | bigint | Khóa chính, tự sinh |
| 2 | user_id | bigint | NOT NULL. Mã người nhận, không có khóa ngoại |
| 3 | type | varchar(40) | NOT NULL. Loại thông báo, ví dụ application_accepted, job_approved |
| 4 | title | varchar(200) | NOT NULL. Mã Java cắt bớt khi quá dài |
| 5 | body | varchar(500) | Nội dung |
| 6 | link | varchar(255) | Trang trên web mở khi bấm vào thông báo |
| 7 | read_at | timestamptz | NULL là chưa xem |
| 8 | created_at | timestamptz | NOT NULL, mặc định now() |

Bảng: Đặc tả thực thể Notification

Ghi chú: chỉ mục idx_notifications_user (user_id, id DESC) và chỉ mục một phần idx_notifications_unread (user_id) WHERE read_at IS NULL.

<!-- NGUON: services/notification-service/.../notification/Notification.java; database/13_notifications.sql; database/microservice/02_chia_schema.sql -->

##### Thực thể EmailSetting (bảng email_settings)

| STT | Tên cột | Kiểu dữ liệu | Ràng buộc và ghi chú |
|---|---|---|---|
| 1 | user_id | bigint | Khóa chính. Khóa ngoại tới notification.users(id), ON DELETE CASCADE |
| 2 | enabled | boolean | NOT NULL. Có nhận email khi có thông báo quan trọng |
| 3 | updated_at | timestamptz | NOT NULL, mặc định now() |

Bảng: Đặc tả thực thể EmailSetting

Ghi chú: chưa có dòng cho một người thì coi là có nhận email.

<!-- NGUON: services/notification-service/.../notification/EmailSetting.java; database/microservice/15_email_thong_bao.sql, 20_tach_thong_bao_chat.sql -->

##### Bản sao User (bảng users)

| STT | Tên cột | Kiểu dữ liệu | Ràng buộc và ghi chú |
|---|---|---|---|
| 1 | id | bigint | Khóa chính, trùng mã tài khoản bên identity-service |
| 2 | email | varchar(255) | NOT NULL |
| 3 | role | varchar(20) | NOT NULL. CHECK thuộc student, employer, admin |
| 4 | updated_at | timestamptz | NOT NULL, mặc định now() |

Bảng: Đặc tả thực thể User (bản sao)

<!-- NGUON: services/notification-service/.../user/User.java; database/microservice/20_tach_thong_bao_chat.sql -->
