# Thiết kế cơ sở dữ liệu

> Hệ quản trị: **PostgreSQL 18**, một database `viecsv`, mỗi dịch vụ một schema. Script, cách dựng database mới và
> cách tạo quản trị viên: [../backend/init-scripts/README.md](../backend/init-scripts/README.md). Sơ đồ ERD chi tiết từng dịch vụ nằm trong báo
> cáo khóa luận (`docs/khoa-luan/`, mục 3.5). Cấu trúc đầy đủ và mới nhất là file
> [../backend/init-scripts/microservice/schema.sql](../backend/init-scripts/microservice/schema.sql).

## Nguyên tắc

- **Mỗi dịch vụ sở hữu dữ liệu của mình** trong schema riêng và không truy vấn chéo schema của dịch vụ khác. Cần dữ liệu
  của nhau thì nhận sự kiện Kafka và giữ **bản sao** (ví dụ các bảng `student_profiles`, `companies` ở recruitment, chat,
  review, moderation là bản sao từ identity), hoặc gọi REST nội bộ.
- Khóa ngoại thật chỉ có **trong cùng một schema**. Giữa hai schema khác nhau chỉ lưu mã (ví dụ `review.works.source_id`
  là mã đơn ứng tuyển bên recruitment) và không có ràng buộc ở mức database.
- Toàn vẹn dữ liệu: transaction, ràng buộc UNIQUE (ví dụ chỉ một đơn ứng tuyển còn hiệu lực cho mỗi sinh viên và tin),
  khóa dòng `SELECT ... FOR UPDATE` khi nhận ứng viên để không vượt số lượng cần tuyển.
- Mật khẩu chỉ lưu mã băm BCrypt. Spring không tự tạo bảng (`ddl-auto: none`), cấu trúc nằm trong script SQL.

## Các schema và bảng

| Schema (dịch vụ) | Bảng |
|---|---|
| `identity` | `users`, `student_profiles`, `companies`, `admin_profiles`, `email_otps`, `refresh_tokens`, `cities`, `skills`, `student_skills`, `cv_drafts` |
| `recruitment` | `jobs`, `job_shifts`, `applications`, `saved_jobs`, `categories`, `cities`, `job_embeddings`, `student_embeddings`, `job_interactions`, `job_preferences`, `candidate_views`, `candidate_invites`, `candidate_passes`, và các bản sao `student_profiles`, `companies`, `skills`, `student_skills` |
| `chat` | `conversations`, `messages`, `support_threads`, `support_messages`, và các bản sao `users`, `student_profiles`, `companies`, `admin_profiles` |
| `notification` | `notifications`, `email_settings`, và bản sao `users` |
| `payment` | `payments` |
| `review` | `works`, `reviews`, và các bản sao `students`, `companies` |
| `moderation` | `job_reports`, `feedbacks`, và các bản sao `students`, `companies` |

Các bảng `student_posts`, `student_post_shifts`, `candidate_picks`, `student_availabilities` thuộc chức năng đã bỏ
(sinh viên đăng tin tìm việc, chốt ứng viên, lịch rảnh). Chúng còn trong database để mã hiện tại không lỗi, hệ thống
không còn ghi vào. Kiểu `review_direction` có giá trị `to_employer` là dữ liệu cũ, không còn hiển thị.

## Vai trò và trạng thái chính

| Kiểu | Giá trị |
|---|---|
| `user_role` | `student`, `employer`, `admin` |
| `user_status` | `unverified` (chưa xác thực email), `active`, `locked` |
| `verification_status` (doanh nghiệp) | `pending` (chờ duyệt), `verified`, `rejected` |
| Trạng thái tin | `pending` (chờ duyệt), `awaiting_payment` (chờ thanh toán), `approved`, `rejected`, `closed`. "Hết hạn" không phải một trạng thái, tính từ hạn nộp |
| Loại tin | `standard` (thường), `featured` (nổi bật), `urgent` (tuyển gấp) |
| Trạng thái thanh toán | `pending`, `paid`, `cancelled`, `expired` |
| Trạng thái đơn ứng tuyển | `pending`, `accepted`, `rejected`, `cancelled` |
| Ca làm việc | `morning` (sáng), `afternoon` (chiều), `evening` (tối), `night` (đêm) |

## Truy cập database

Dùng **HeidiSQL** (Network type PostgreSQL TCP/IP, cổng 5432, database `viecsv`) hoặc pgAdmin. Mật khẩu tài khoản
`postgres` đặt lúc cài PostgreSQL và ghi trong `backend/local.properties` (dòng `spring.datasource.password`).
