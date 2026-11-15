### Dịch vụ review-service

#### Sơ đồ lớp

review-service quản lý các lần làm việc và đánh giá sau khi làm việc. Đánh giá có hai chiều (`ReviewDirection`: `to_student` do nhà tuyển dụng viết, `to_employer` do sinh viên viết). Người bị đánh giá phản hồi một lần và báo cáo được đánh giá từ 3 sao trở xuống. Dịch vụ có hai thực thể sở hữu (`Work`, `Review`) và hai lớp bản sao chỉ đọc (`Student`, `Company`) được cập nhật khi nhận sự kiện Kafka `identity.student`, `identity.company`. Lần làm việc mới được tạo khi nhận sự kiện `recruitment.work` (nhà tuyển dụng nhận một hồ sơ). Lớp `ReviewVisibility` quyết định đánh giá nào được hiển thị và tính điểm trung bình, `ReviewStats` tổng hợp điểm cho danh sách ứng viên. Thuộc tính `disputeResult` của `Work` và `applicationId`, `pickId` của `Review` (đánh dấu "cũ") là dữ liệu của các chức năng đã bỏ.

![Sơ đồ lớp của review-service](hinh/class-review)

#### Đặc tả các thực thể

##### Thực thể Work (bảng works)

| STT | Tên cột | Kiểu dữ liệu | Ràng buộc và ghi chú |
|---|---|---|---|
| 1 | id | bigint | Khóa chính, tự sinh |
| 2 | kind | varchar(20) | NOT NULL, CHECK thuộc application hoặc pick (pick là dữ liệu cũ) |
| 3 | source_id | bigint | NOT NULL, mã đơn ứng tuyển bên recruitment-service, không có khóa ngoại |
| 3a | employment_type | varchar(20) | Hình thức làm việc lúc nhận hồ sơ (lưu để tham khảo, không còn quyết định mốc làm xong) |
| 4 | company_id | bigint | NOT NULL, khóa ngoại tới review.companies(user_id), ON DELETE CASCADE |
| 5 | student_id | bigint | NOT NULL, khóa ngoại tới review.students(user_id), ON DELETE CASCADE |
| 6 | context | varchar(300) | NOT NULL, tên tin tuyển dụng lúc nhận hồ sơ |
| 7 | since | timestamptz | NOT NULL, lúc nhà tuyển dụng nhận hồ sơ |
| 8 | employer_done_at | timestamptz | Lúc nhà tuyển dụng xác nhận làm xong, NULL là chưa xác nhận |
| 9 | student_done_at | timestamptz | Lúc sinh viên xác nhận làm xong, NULL là chưa xác nhận |
| 10 | dispute_result | varchar(20) | Dữ liệu cũ, CHECK worked hoặc not_worked, not_worked thì lần làm việc không được đánh giá |
| 11 | created_at | timestamptz | NOT NULL, mặc định now() |

Bảng: Đặc tả thực thể Work

Ghi chú: UNIQUE (kind, source_id) (uq_works_source). Mỗi bên bấm "Đã làm xong" khi nào cũng được. Bên bấm trước làm bên kia có 7 ngày (`CONFIRM_WAIT`) để bấm theo, quá hạn thì tự coi như đã bấm. Thời điểm làm xong (`doneAt`) là lúc bên sau bấm (hoặc hết hạn chờ), từ đó hai bên có 7 ngày (`REVIEW_WINDOW`) để đánh giá. Bảng còn các cột tranh chấp cũ (disputed_at, dispute_note, dispute_resolved_at, dispute_resolved_by, dispute_admin_note) mà lớp Java không ánh xạ.

<!-- NGUON: backend/review-service/.../work/Work.java; backend/init-scripts/microservice/23_tach_danh_gia.sql, 26_danh_gia_cong_bang.sql, 39_moc_lam_xong.sql, 40_hai_ben_xac_nhan.sql -->

##### Thực thể Review (bảng reviews)

| STT | Tên cột | Kiểu dữ liệu | Ràng buộc và ghi chú |
|---|---|---|---|
| 1 | id | bigint | Khóa chính, tự sinh |
| 2 | direction | varchar(20) | NOT NULL, CHECK to_student hoặc to_employer. to_student do nhà tuyển dụng viết, to_employer do sinh viên viết |
| 3 | company_id | bigint | NOT NULL, khóa ngoại tới review.companies(user_id), ON DELETE CASCADE |
| 4 | student_id | bigint | NOT NULL, khóa ngoại tới review.students(user_id), ON DELETE CASCADE |
| 5 | work_id | bigint | NOT NULL, khóa ngoại tới works(id), ON DELETE CASCADE |
| 6 | application_id | bigint | Mã đơn ứng tuyển bên recruitment-service, không có khóa ngoại |
| 7 | pick_id | bigint | Dữ liệu cũ (lần chốt ứng viên, đã bỏ) |
| 8 | rating | smallint | NOT NULL, CHECK từ 1 đến 5 |
| 9 | comment | varchar(1000) | Nhận xét, chấm 1 hoặc 2 sao phải từ 30 ký tự |
| 10 | criterion1 | smallint | CHECK từ 1 đến 5, tiêu chí đúng giờ |
| 11 | criterion2 | smallint | CHECK từ 1 đến 5, tiêu chí thái độ |
| 12 | reply | varchar(500) | Phản hồi của người bị đánh giá, viết một lần |
| 13 | replied_at | timestamptz | Lúc phản hồi |
| 14 | hidden | boolean | NOT NULL, mặc định false, true là quản trị viên đã gỡ |
| 15 | hidden_reason | varchar(500) | Lý do gỡ |
| 16 | hidden_by | bigint | Mã quản trị viên gỡ |
| 17 | hidden_at | timestamptz | Lúc gỡ |
| 18 | report_reason | varchar(1000) | Phần tường thuật khi người bị đánh giá báo cáo |
| 19 | reported_at | timestamptz | Lúc báo cáo |
| 20 | report_kept_at | timestamptz | Lúc quản trị viên quyết định giữ lại đánh giá |
| 21 | report_note | varchar(500) | Ghi chú của quản trị viên khi giữ lại |
| 22 | report_images | varchar(700) | Khóa các ảnh minh chứng của người báo cáo (tối đa 3) |
| 23 | evidence_images | varchar(700) | Khóa các ảnh minh chứng đi kèm đánh giá thấp (tối đa 3). Ảnh công khai cùng đánh giá |
| 24 | created_at | timestamptz | NOT NULL, mặc định now() |

Bảng: Đặc tả thực thể Review

Ghi chú: UNIQUE (direction, work_id) (uq_reviews_work), mỗi lần làm việc một đánh giá cho mỗi chiều. CHECK chk_reviews_one_source: đúng một trong hai cột application_id, pick_id khác NULL. Chỉ mục idx_reviews_student (student_id, direction), idx_reviews_company (company_id, direction), idx_reviews_reported (reported_at) có điều kiện reported_at khác NULL. Chỉ đánh giá từ 3 sao trở xuống mới báo cáo được (mã lỗi REPORT_NOT_ALLOWED). Đánh giá ẩn với người bị đánh giá và công chúng cho tới khi cả hai bên cùng viết, hoặc hết hạn 7 ngày thì hiện đánh giá của bên đã viết (`ReviewVisibility.published`). Chấm 1 hoặc 2 sao thì bắt buộc nhận xét từ 30 ký tự và 1 đến 3 ảnh minh chứng ở cả hai bên.

<!-- NGUON: backend/review-service/.../review/Review.java, ReviewService.java; backend/init-scripts/microservice/10_danh_gia.sql, 11_bao_cao_danh_gia.sql, 16_minh_chung_bao_cao.sql, 23_tach_danh_gia.sql, 26_danh_gia_cong_bang.sql, 33_minh_chung_danh_gia_thap.sql, 40_hai_ben_xac_nhan.sql -->

##### Bản sao Student (bảng students)

| STT | Tên cột | Kiểu dữ liệu | Ràng buộc và ghi chú |
|---|---|---|---|
| 1 | user_id | bigint | Khóa chính, trùng mã tài khoản bên identity-service |
| 2 | full_name | varchar(100) | NOT NULL |
| 3 | updated_at | timestamptz | NOT NULL, mặc định now() |

Bảng: Đặc tả thực thể Student (bản sao)

<!-- NGUON: backend/review-service/.../user/Student.java; backend/init-scripts/microservice/23_tach_danh_gia.sql -->

##### Bản sao Company (bảng companies)

| STT | Tên cột | Kiểu dữ liệu | Ràng buộc và ghi chú |
|---|---|---|---|
| 1 | user_id | bigint | Khóa chính, trùng mã tài khoản bên identity-service |
| 2 | company_name | varchar(200) | NOT NULL |
| 3 | updated_at | timestamptz | NOT NULL, mặc định now() |

Bảng: Đặc tả thực thể Company (bản sao)

<!-- NGUON: backend/review-service/.../user/Company.java; backend/init-scripts/microservice/23_tach_danh_gia.sql -->
