### Schema chat

Schema `chat` thuộc chat-service, gồm bốn bảng sở hữu (conversations, messages, support_threads, support_messages) và bốn bảng bản sao chỉ đọc (users, student_profiles, companies, admin_profiles) lấy từ identity-service qua Kafka. Cột `sender_id` ở hai bảng tin nhắn chỉ lưu mã tài khoản và không có khóa ngoại, vì tin nhắn có thể tới trước bản sao tài khoản (thứ tự sự kiện giữa các topic không được đảm bảo). Schema không có khóa ngoại tới schema khác.

![Sơ đồ cơ sở dữ liệu schema chat](hinh/erd-chat)

Ghi chú: các bảng bản sao chỉ vẽ các cột được lớp Java ánh xạ.

| Bảng | Mô tả |
|---|---|
| conversations | Cuộc trò chuyện giữa một sinh viên và một nhà tuyển dụng |
| messages | Tin nhắn trong cuộc trò chuyện |
| support_threads | Hộp thư giải trình của một tài khoản với quản trị viên |
| support_messages | Tin nhắn trong hộp thư giải trình |
| users | Bản sao tài khoản (không có mật khẩu) |
| student_profiles | Bản sao hồ sơ sinh viên (tên, trường, ngành) |
| companies | Bản sao hồ sơ doanh nghiệp (tên, thành phố) |
| admin_profiles | Bản sao tên quản trị viên |

Bảng: Các bảng của schema chat

Ràng buộc và chỉ mục quan trọng:

- conversations: UNIQUE (student_id, company_id) (uq_conversations_pair). Chỉ mục idx_conversations_company (company_id).
- messages: chỉ mục idx_messages_conversation (conversation_id, id). CHECK nội dung không rỗng (chk_messages_content).
- support_threads: UNIQUE user_id (uq_support_threads_user).
- support_messages: chỉ mục idx_support_messages_thread (thread_id, id). CHECK nội dung không rỗng.
- Khóa ngoại nội bộ: messages.conversation_id, conversations.student_id, conversations.company_id, support_messages.thread_id, support_threads.user_id, đều ON DELETE CASCADE.

<!-- NGUON: database/11_chat.sql; 12_support.sql; database/microservice/02_chia_schema.sql, 20_tach_thong_bao_chat.sql; entity trong services/chat-service -->
