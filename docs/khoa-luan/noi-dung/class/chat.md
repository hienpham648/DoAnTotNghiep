### Dịch vụ chat-service

#### Sơ đồ lớp

chat-service quản lý nhắn tin giữa sinh viên và nhà tuyển dụng, và hộp thư giải trình của tài khoản bị khóa với quản trị viên. Dịch vụ có bốn thực thể sở hữu (`Conversation`, `ChatMessage`, `SupportThread`, `SupportMessage`) và bốn lớp bản sao chỉ đọc (`User`, `StudentProfile`, `Company`, `AdminProfile`, đánh dấu «replica»). Các bản sao được cập nhật khi nhận sự kiện Kafka `identity.user`, `identity.student`, `identity.company` từ identity-service, dùng để hiển thị tên người trò chuyện và trạng thái khóa. Cột `senderId` của tin nhắn chỉ lưu mã tài khoản, không có khóa ngoại.

![Sơ đồ lớp của chat-service](hinh/class-chat)

#### Đặc tả các thực thể

##### Thực thể Conversation (bảng conversations)

| STT | Tên cột | Kiểu dữ liệu | Ràng buộc và ghi chú |
|---|---|---|---|
| 1 | id | bigint | Khóa chính, tự sinh |
| 2 | student_id | bigint | NOT NULL, khóa ngoại tới chat.student_profiles(user_id), ON DELETE CASCADE |
| 3 | company_id | bigint | NOT NULL, khóa ngoại tới chat.companies(user_id), ON DELETE CASCADE. Chỉ mục idx_conversations_company |
| 4 | topic | varchar(255) | NOT NULL. Lý do mở cuộc trò chuyện, ví dụ "Ứng tuyển: Nhân viên phục vụ" |
| 5 | student_last_read_id | bigint | NOT NULL, mặc định 0. Mã tin nhắn cuối sinh viên đã đọc |
| 6 | company_last_read_id | bigint | NOT NULL, mặc định 0. Mã tin nhắn cuối nhà tuyển dụng đã đọc |
| 7 | last_message_at | timestamptz | Thời điểm tin nhắn cuối |
| 8 | created_at | timestamptz | NOT NULL, mặc định now() |

Bảng: Đặc tả thực thể Conversation

Ghi chú: UNIQUE (student_id, company_id) (uq_conversations_pair), mỗi cặp sinh viên và nhà tuyển dụng một cuộc trò chuyện.

<!-- NGUON: backend/chat-service/.../chat/Conversation.java; backend/init-scripts/microservice/schema.sql -->

##### Thực thể ChatMessage (bảng messages)

| STT | Tên cột | Kiểu dữ liệu | Ràng buộc và ghi chú |
|---|---|---|---|
| 1 | id | bigint | Khóa chính, tự sinh |
| 2 | conversation_id | bigint | NOT NULL, khóa ngoại tới conversations(id), ON DELETE CASCADE |
| 3 | sender_id | bigint | NOT NULL. Mã tài khoản gửi (không có khóa ngoại, đã bỏ khi tách dịch vụ) |
| 4 | content | varchar(2000) | NOT NULL. CHECK nội dung sau khi cắt khoảng trắng không rỗng |
| 5 | created_at | timestamptz | NOT NULL, mặc định now() |

Bảng: Đặc tả thực thể ChatMessage

Ghi chú: chỉ mục idx_messages_conversation (conversation_id, id).

<!-- NGUON: backend/chat-service/.../chat/ChatMessage.java; backend/init-scripts/microservice/schema.sql -->

##### Thực thể SupportThread (bảng support_threads)

| STT | Tên cột | Kiểu dữ liệu | Ràng buộc và ghi chú |
|---|---|---|---|
| 1 | id | bigint | Khóa chính, tự sinh |
| 2 | user_id | bigint | NOT NULL, UNIQUE (uq_support_threads_user), khóa ngoại tới chat.users(id), ON DELETE CASCADE |
| 3 | user_last_read_id | bigint | NOT NULL, mặc định 0 |
| 4 | admin_last_read_id | bigint | NOT NULL, mặc định 0. Hộp thư chung nên chỉ một mốc cho phía quản trị |
| 5 | last_message_at | timestamptz | |
| 6 | created_at | timestamptz | NOT NULL, mặc định now() |

Bảng: Đặc tả thực thể SupportThread

<!-- NGUON: backend/chat-service/.../support/SupportThread.java; backend/init-scripts/microservice/schema.sql -->

##### Thực thể SupportMessage (bảng support_messages)

| STT | Tên cột | Kiểu dữ liệu | Ràng buộc và ghi chú |
|---|---|---|---|
| 1 | id | bigint | Khóa chính, tự sinh |
| 2 | thread_id | bigint | NOT NULL, khóa ngoại tới support_threads(id), ON DELETE CASCADE |
| 3 | sender_id | bigint | Mã tài khoản gửi, cho phép NULL. Không có khóa ngoại |
| 4 | from_admin | boolean | NOT NULL. True là quản trị viên gửi |
| 5 | content | varchar(2000) | NOT NULL. CHECK nội dung không rỗng |
| 6 | created_at | timestamptz | NOT NULL, mặc định now() |

Bảng: Đặc tả thực thể SupportMessage

Ghi chú: chỉ mục idx_support_messages_thread (thread_id, id).

<!-- NGUON: backend/chat-service/.../support/SupportMessage.java; backend/init-scripts/microservice/schema.sql -->

##### Bản sao User (bảng users)

| STT | Tên cột | Kiểu dữ liệu | Ràng buộc và ghi chú |
|---|---|---|---|
| 1 | id | bigint | Khóa chính, trùng mã tài khoản bên identity-service (không tự sinh) |
| 2 | email | varchar(255) | NOT NULL, UNIQUE |
| 3 | role | user_role | NOT NULL |
| 4 | status | user_status | NOT NULL, mặc định unverified |
| 5 | lock_reason | varchar(500) | Lý do khóa tài khoản |
| 6 | chat_locked_at | timestamptz | Khác NULL là bị khóa tin nhắn với quản trị viên |
| 7 | chat_lock_reason | varchar(500) | |

Bảng: Đặc tả thực thể User (bản sao)

Ghi chú: bảng được tạo từ bản sao cấu trúc của schema gốc nên còn các cột khác (email_verified_at, last_login_at, locked_at, locked_by, chat_locked_by, avatar_key, created_at, updated_at...) mà lớp Java không ánh xạ. Cột password_hash đã bị xóa.

<!-- NGUON: backend/chat-service/.../user/User.java; backend/init-scripts/microservice/schema.sql -->

##### Bản sao StudentProfile (bảng student_profiles)

| STT | Tên cột | Kiểu dữ liệu | Ràng buộc và ghi chú |
|---|---|---|---|
| 1 | user_id | bigint | Khóa chính |
| 2 | full_name | varchar(100) | NOT NULL |
| 3 | school | varchar(200) | |
| 4 | major | varchar(150) | |

Bảng: Đặc tả thực thể StudentProfile (bản sao)

Ghi chú: các cột còn lại của bảng (phone, city, cv_url...) không được ánh xạ. Bảng giữ khóa ngoại (user_id, role) tới users(id, role).

<!-- NGUON: backend/chat-service/.../user/StudentProfile.java; backend/init-scripts/microservice/schema.sql -->

##### Bản sao Company (bảng companies)

| STT | Tên cột | Kiểu dữ liệu | Ràng buộc và ghi chú |
|---|---|---|---|
| 1 | user_id | bigint | Khóa chính |
| 2 | company_name | varchar(200) | NOT NULL |
| 3 | city | varchar(100) | Khóa ngoại tới danh mục thành phố đã bị bỏ khi tách schema |

Bảng: Đặc tả thực thể Company (bản sao)

<!-- NGUON: backend/chat-service/.../user/Company.java; backend/init-scripts/microservice/schema.sql -->

##### Bản sao AdminProfile (bảng admin_profiles)

| STT | Tên cột | Kiểu dữ liệu | Ràng buộc và ghi chú |
|---|---|---|---|
| 1 | user_id | bigint | Khóa chính |
| 2 | full_name | varchar(100) | NOT NULL. Để hiển thị tên quản trị viên trả lời |

Bảng: Đặc tả thực thể AdminProfile (bản sao)

<!-- NGUON: backend/chat-service/.../user/AdminProfile.java -->
