### Dịch vụ moderation-service

#### Sơ đồ lớp

moderation-service xử lý báo xấu tin tuyển dụng của sinh viên và góp ý của nhà tuyển dụng (đề xuất ngành nghề, địa điểm, góp ý khác). Dịch vụ còn nhận đánh giá dịch vụ dùng chung (`ServiceRating`). Dịch vụ có ba thực thể sở hữu (`JobReport`, `Feedback`, `ServiceRating`) và hai lớp bản sao chỉ đọc (`Student`, `Company`) cập nhật qua sự kiện Kafka `identity.student`, `identity.company`. Thông tin tin tuyển dụng, việc gỡ tin và việc thêm ngành nghề, địa điểm vào danh mục thuộc recruitment-service nên được gọi qua `RecruitmentClient` (REST nội bộ). Kết quả xử lý được báo cho người dùng bằng sự kiện `notification.requested` do lớp `Notifications` phát. Cột `job_id` của báo xấu chỉ lưu mã tin, không có khóa ngoại.

![Sơ đồ lớp của moderation-service](hinh/class-moderation)

#### Đặc tả các thực thể

##### Thực thể JobReport (bảng job_reports)

| STT | Tên cột | Kiểu dữ liệu | Ràng buộc và ghi chú |
|---|---|---|---|
| 1 | id | bigint | Khóa chính, tự sinh |
| 2 | job_id | bigint | NOT NULL, mã tin bị báo, không có khóa ngoại |
| 3 | reporter_id | bigint | NOT NULL, khóa ngoại tới moderation.students(user_id), ON DELETE CASCADE |
| 4 | reason | varchar(1000) | NOT NULL, lý do báo xấu |
| 5 | status | varchar(20) | NOT NULL, mặc định pending, CHECK thuộc pending, resolved, dismissed |
| 6 | admin_note | varchar(500) | Ghi chú của quản trị viên |
| 7 | handled_by | bigint | Mã quản trị viên xử lý |
| 8 | handled_at | timestamptz | Lúc xử lý |
| 9 | created_at | timestamptz | NOT NULL, mặc định now() |
| 10 | image_keys | varchar(700) | Khóa các ảnh minh chứng sinh viên gửi kèm (tối đa 3), cách nhau bằng dấu phẩy. Chỉ quản trị viên xem được (`GET /api/admin/reports/{id}/images/{thứ tự}`) |

Bảng: Đặc tả thực thể JobReport

Ghi chú: UNIQUE (job_id, reporter_id) (uq_job_reports_job_reporter), mỗi sinh viên báo một tin một lần. Chỉ mục idx_job_reports_status (status, created_at). resolved là đã gỡ tin, dismissed là bỏ qua.

<!-- NGUON: backend/moderation-service/.../report/JobReport.java, ReportService.java; backend/init-scripts/microservice/04_bao_xau.sql, 24_tach_kiem_duyet.sql -->

##### Thực thể Feedback (bảng feedbacks)

| STT | Tên cột | Kiểu dữ liệu | Ràng buộc và ghi chú |
|---|---|---|---|
| 1 | id | bigint | Khóa chính, tự sinh |
| 2 | company_id | bigint | NOT NULL, khóa ngoại tới moderation.companies(user_id), ON DELETE CASCADE |
| 3 | kind | varchar(20) | NOT NULL, CHECK thuộc category, city, other |
| 4 | suggested_name | varchar(100) | Tên ngành nghề hoặc địa điểm đề xuất, bắt buộc khi kind khác other |
| 5 | content | varchar(1000) | NOT NULL, nội dung góp ý |
| 6 | status | varchar(20) | NOT NULL, mặc định pending, CHECK thuộc pending, accepted, declined |
| 7 | admin_note | varchar(500) | Phản hồi của quản trị viên |
| 8 | handled_by | bigint | Mã quản trị viên xử lý |
| 9 | handled_at | timestamptz | Lúc xử lý |
| 10 | created_at | timestamptz | NOT NULL, mặc định now() |

Bảng: Đặc tả thực thể Feedback

Ghi chú: CHECK chk_feedbacks_suggested_name (kind là other hoặc suggested_name khác NULL). Chỉ mục idx_feedbacks_status (status, created_at), idx_feedbacks_company (company_id, created_at DESC).

<!-- NGUON: backend/moderation-service/.../feedback/Feedback.java, FeedbackService.java; backend/init-scripts/microservice/06_gop_y.sql, 07_dia_diem.sql, 24_tach_kiem_duyet.sql -->

##### Thực thể ServiceRating (bảng service_ratings)

| STT | Tên cột | Kiểu dữ liệu | Ràng buộc và ghi chú |
|---|---|---|---|
| 1 | id | bigint | Khóa chính, tự sinh |
| 2 | user_id | bigint | NOT NULL, mã người đánh giá (identity-service), không có khóa ngoại |
| 3 | user_role | varchar(20) | NOT NULL, CHECK thuộc student hoặc employer |
| 4 | service | varchar(30) | NOT NULL, dịch vụ được đánh giá: job_fee (đăng tin trả phí), candidate_pass (mở khóa xem hồ sơ), assistant (trợ lý AI), recommendation (gợi ý việc làm) |
| 5 | ref_key | varchar(60) | NOT NULL, xác định lần dùng: mã giao dịch với job_fee và candidate_pass, ngày với assistant và recommendation, mỗi người đánh giá một lần cho mỗi ref_key |
| 6 | rating | smallint | NOT NULL, CHECK từ 1 đến 5 |
| 7 | comment | varchar(1000) | Nhận xét, chấm 1 hoặc 2 sao phải có từ 10 ký tự (chk_service_rating_comment) |
| 8 | created_at | timestamptz | NOT NULL, mặc định now() |

Bảng: Đặc tả thực thể ServiceRating

Ghi chú: `ServiceRatingService` kiểm tra vai trò được phép đánh giá từng dịch vụ và chặn đánh giá trùng. Quản trị viên xem điểm trung bình, số đánh giá và số đánh giá thấp (từ 2 sao trở xuống) của từng dịch vụ ở mục Phản hồi dịch vụ (`GET /api/admin/service-ratings`).

<!-- NGUON: backend/moderation-service/.../rating/ServiceRating.java, ServiceRatingService.java, ServiceRatingController.java; backend/init-scripts/microservice/35_danh_gia_dich_vu.sql -->

##### Bản sao Student (bảng students)

| STT | Tên cột | Kiểu dữ liệu | Ràng buộc và ghi chú |
|---|---|---|---|
| 1 | user_id | bigint | Khóa chính, trùng mã tài khoản bên identity-service |
| 2 | full_name | varchar(100) | NOT NULL |
| 3 | email | varchar(255) | Email người báo |
| 4 | updated_at | timestamptz | NOT NULL, mặc định now() |

Bảng: Đặc tả thực thể Student (bản sao)

<!-- NGUON: backend/moderation-service/.../user/Student.java; backend/init-scripts/microservice/24_tach_kiem_duyet.sql -->

##### Bản sao Company (bảng companies)

| STT | Tên cột | Kiểu dữ liệu | Ràng buộc và ghi chú |
|---|---|---|---|
| 1 | user_id | bigint | Khóa chính, trùng mã tài khoản bên identity-service |
| 2 | company_name | varchar(200) | NOT NULL |
| 3 | updated_at | timestamptz | NOT NULL, mặc định now() |

Bảng: Đặc tả thực thể Company (bản sao)

<!-- NGUON: backend/moderation-service/.../user/Company.java; backend/init-scripts/microservice/24_tach_kiem_duyet.sql -->
