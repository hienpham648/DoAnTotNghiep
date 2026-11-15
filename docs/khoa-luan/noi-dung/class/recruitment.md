### Dịch vụ recruitment-service

#### Sơ đồ lớp

recruitment-service quản lý tin tuyển dụng, đơn ứng tuyển, việc đã lưu, danh mục ngành nghề và thành phố, gợi ý việc làm, tìm ứng viên cùng lời mời ứng tuyển và gói mở khóa xem hồ sơ. Tin tuyển dụng và đơn ứng tuyển nằm chung một dịch vụ để nhận ứng viên trong một transaction có khóa bản ghi (không nhận vượt số lượng cần tuyển). Dịch vụ có các thực thể sở hữu `Job`, `Application`, `SavedJob`, `Category`, `City` và hai lớp bản sao chỉ đọc `StudentProfile`, `Company` (cùng `Skill`), được cập nhật khi nhận sự kiện Kafka `identity.student`, `identity.company` từ identity-service (lớp `ReplicaConsumer`). Cột lưu mã người dùng như `reviewed_by`, `payment_id` chỉ là số, không có khóa ngoại sang schema khác.

Các bảng của gợi ý việc làm và tìm ứng viên (`job_preferences`, `job_interactions`, `job_embeddings`, `student_embeddings`, `candidate_views`, `candidate_invites`, `candidate_passes`) được các lớp dịch vụ truy cập bằng JdbcTemplate (`JobPreferences`, `JobInteractions`, `JobEmbeddings`, `CandidateService`, `CandidatePasses`) và không có lớp entity JPA. Các lớp của hai nhóm này trong sơ đồ là mô hình khái niệm của từng bảng, thuộc tính tương ứng với cột.

Để giữ sơ đồ dễ đọc, nhóm hiển thị bốn sơ đồ: tin tuyển dụng và danh mục, ứng tuyển và hồ sơ sinh viên, gợi ý việc làm và tương tác, tìm ứng viên cùng lời mời và gói mở khóa.

##### Sơ đồ lớp tin tuyển dụng và danh mục

![Sơ đồ lớp recruitment-service về tin tuyển dụng và danh mục](hinh/class-recruitment-tin)

##### Sơ đồ lớp ứng tuyển và hồ sơ sinh viên

![Sơ đồ lớp recruitment-service về ứng tuyển và hồ sơ sinh viên](hinh/class-recruitment-ungtuyen)

##### Sơ đồ lớp gợi ý việc làm và tương tác

![Sơ đồ lớp recruitment-service về gợi ý việc làm và tương tác](hinh/class-recruitment-goiy)

##### Sơ đồ lớp tìm ứng viên, lời mời và gói mở khóa

![Sơ đồ lớp recruitment-service về tìm ứng viên, lời mời và gói mở khóa](hinh/class-recruitment-timungvien)

#### Đặc tả các thực thể

##### Thực thể Job (bảng jobs)

| STT | Tên thuộc tính (cột) | Kiểu dữ liệu | Ràng buộc và ghi chú |
|---|---|---|---|
| 1 | id | bigint | Khóa chính, tự sinh |
| 2 | company_id | bigint | NOT NULL, khóa ngoại tới companies(user_id), ON DELETE CASCADE |
| 3 | category_id | int | NOT NULL, khóa ngoại tới categories(id) |
| 4 | title | varchar(200) | NOT NULL, tiêu đề tin |
| 5 | description | text | NOT NULL, mô tả công việc |
| 6 | requirements | text | Yêu cầu, mỗi dòng một ý |
| 7 | benefits | text | Quyền lợi, mỗi dòng một ý |
| 8 | city | varchar(100) | NOT NULL, khóa ngoại tới cities(name), ON UPDATE CASCADE |
| 9 | address | varchar(255) | NOT NULL, địa chỉ làm việc |
| 10 | salary_min | int | NOT NULL, CHECK salary_min > 0 |
| 11 | salary_max | int | NOT NULL, CHECK salary_max >= salary_min |
| 12 | salary_unit | salary_unit | NOT NULL, một trong hour (theo giờ), shift (theo ca), month (theo tháng) |
| 13 | slots | smallint | NOT NULL, CHECK từ 1 đến 500, số người cần tuyển |
| 14 | deadline | date | NOT NULL, hạn nộp hồ sơ |
| 15 | latitude, longitude | numeric(9,6) | Vị trí trên bản đồ, cùng có hoặc cùng trống (chk_jobs_location) |
| 16 | employment_type | employment_type | NOT NULL, mặc định part_time (bán thời gian) hoặc seasonal (thời vụ) |
| 17 | cv_required | boolean | NOT NULL, mặc định false, true là ứng viên phải có file CV |
| 18 | view_count | integer | NOT NULL, mặc định 0, số lượt xem trang chi tiết (lọc xem lại trong 30 phút) |
| 19 | tier | job_tier | NOT NULL, mặc định standard (1.000 đ mỗi ngày), featured (1.500 đ mỗi ngày), urgent (2.000 đ mỗi ngày) |
| 20 | free_post | boolean | NOT NULL, mặc định false, tin dùng lượt miễn phí, mỗi nhà tuyển dụng tối đa một tin (chỉ mục duy nhất uq_jobs_one_free_post) |
| 21 | paid_at | timestamptz | Lúc nhận tiền phí đăng tin |
| 22 | status | job_status | NOT NULL, mặc định pending, các giá trị pending, awaiting_payment, approved, rejected, closed |
| 23 | reject_reason | varchar(500) | Bắt buộc khi status là rejected (chk_jobs_rejected) |
| 24 | reviewed_by | bigint | Mã quản trị viên duyệt, không có khóa ngoại (người dùng thuộc identity-service) |
| 25 | reviewed_at | timestamptz | Lúc duyệt hoặc từ chối |
| 26 | previous_version | text | Nội dung tin (JSON) trước khi sửa, để quản trị viên đối chiếu khi duyệt lại |
| 27 | created_at, updated_at | timestamptz | NOT NULL, mặc định now() |
| 29 | image_keys | varchar(1000) | Khóa các ảnh đính kèm (tối đa 5, JPG, PNG, WebP), mỗi ảnh tính phí theo MB làm tròn lên |
| 30 | target_majors | varchar(300) | Ngành học phù hợp, cách nhau bằng dấu phẩy, dùng so với ngành của sinh viên |
| 31 | hours_per_shift | double | Số giờ mỗi ca (0,5 đến 12), bắt buộc khi trả lương theo giờ |
| 32 | days_min, days_max | smallint | Số buổi mỗi tuần (từ, đến, 1 đến 7), dùng ước tính thu nhập mỗi tuần |
| 33 | shifts | tập job_shift | Ca làm việc, lưu ở bảng phụ job_shifts(job_id, shift), khóa chính (job_id, shift), ON DELETE CASCADE, giá trị morning, afternoon, evening, night |

Bảng: Đặc tả thực thể Job

Phí đăng tin do `JobFees` tính: đơn giá mỗi ngày nhân số ngày hiển thị (tối đa 90 ngày) cộng phí ảnh (mỗi ảnh 1.000 đồng cho mỗi MB, làm tròn lên theo từng ảnh (ảnh dưới 1 MB tính 1 MB), không đăng ảnh thì không tính), thấp nhất 2.000 đồng. Tin đã tính phí bị khóa sửa (`JOB_FEE_LOCKED`), tin bị gỡ vì vi phạm chuyển sang `closed` và không hoàn phí (`removeForViolation`). `weeklyIncome()` trả mức thu nhập mỗi tuần thấp và cao. Phương thức chính: `isOpen(today)` (đã duyệt và còn hạn nộp), `isPaidFor()` (đã trả phí hoặc dùng lượt miễn phí), `update(...)`, `approve(adminId, now)`, `awaitPayment(adminId, now)`, `markPaid(now)`, `reject(adminId, reason, now)`, `resubmit()`, `close()`.

<!-- NGUON: backend/recruitment-service/.../job/Job.java, JobEnums.java; backend/init-scripts/microservice/schema.sql, 08_job_location.sql, 14_cities.sql; backend/init-scripts/microservice/03, 05, 08, 13, 14 -->

##### Thực thể Application (bảng applications)

| STT | Tên thuộc tính (cột) | Kiểu dữ liệu | Ràng buộc và ghi chú |
|---|---|---|---|
| 1 | id | bigint | Khóa chính, tự sinh |
| 2 | job_id | bigint | NOT NULL, khóa ngoại tới jobs(id), ON DELETE CASCADE |
| 3 | student_id | bigint | NOT NULL, khóa ngoại tới student_profiles(user_id), ON DELETE CASCADE |
| 4 | message | text | Lời nhắn của sinh viên gửi nhà tuyển dụng |
| 5 | cv_file_key | varchar(500) | Khóa file bản chụp CV lúc ứng tuyển, không đổi khi sinh viên đổi CV, bị xóa khi rút hồ sơ |
| 6 | cv_file_name | varchar(255) | Tên file CV gửi kèm |
| 7 | status | application_status | NOT NULL, mặc định pending, các giá trị pending, accepted, rejected, cancelled |
| 8 | feedback | text | Phản hồi của nhà tuyển dụng khi nhận hoặc từ chối |
| 9 | reviewed_at | timestamptz | Lúc nhà tuyển dụng quyết định |
| 10 | viewed_at | timestamptz | Lần đầu nhà tuyển dụng mở hồ sơ, dùng cho mục Lượt xem hồ sơ |
| 11 | stage | varchar(20) | CHECK reviewed hoặc interviewed, trạng thái gắn khi hồ sơ còn chờ, trống là chưa gắn |
| 12 | stage_at | timestamptz | Lúc gắn trạng thái |
| 13 | interview_invited_at | timestamptz | Lần gần nhất gửi email mời phỏng vấn |
| 14 | cancelled_at | timestamptz | Lúc sinh viên rút hồ sơ |
| 15 | cancel_reason | varchar(200) | Lý do rút hồ sơ |
| 16 | created_at, updated_at | timestamptz | NOT NULL, mặc định now() |

Bảng: Đặc tả thực thể Application

Ghi chú: chỉ mục duy nhất từng phần uq_applications_active (job_id, student_id) khi status khác cancelled, nên một sinh viên không có hai đơn đang hiệu lực vào cùng một tin nhưng được nộp lại sau khi rút. Còn cột employer_done_at là phần còn lại của lần xác nhận làm xong trước khi tách review-service và không còn được mã sử dụng. Phương thức chính: `review(decision, feedback, now)`, `cancel(reason, now)`, `markViewed(now)`, `changeStage(stage, now)`, `markInterviewInvited(now)`.

<!-- NGUON: backend/recruitment-service/.../job/Application.java; backend/init-scripts/microservice/schema.sql, 09_cv_files.sql; backend/init-scripts/microservice/25_phong_van.sql, 32_rut_ho_so.sql -->

##### Thực thể SavedJob (bảng saved_jobs)

| STT | Tên thuộc tính (cột) | Kiểu dữ liệu | Ràng buộc và ghi chú |
|---|---|---|---|
| 1 | student_id | bigint | Khóa chính (thành phần), khóa ngoại tới student_profiles(user_id), ON DELETE CASCADE |
| 2 | job_id | bigint | Khóa chính (thành phần), khóa ngoại tới jobs(id), ON DELETE CASCADE |
| 3 | created_at | timestamptz | NOT NULL, mặc định now() |

Bảng: Đặc tả thực thể SavedJob

<!-- NGUON: backend/recruitment-service/.../job/SavedJob.java; backend/init-scripts/microservice/schema.sql -->

##### Thực thể Category (bảng categories)

| STT | Tên thuộc tính (cột) | Kiểu dữ liệu | Ràng buộc và ghi chú |
|---|---|---|---|
| 1 | id | int | Khóa chính, tự sinh |
| 2 | name | varchar(100) | NOT NULL, duy nhất không phân biệt hoa thường (chỉ mục uq_categories_name trên lower(name)) |
| 3 | created_at | timestamptz | NOT NULL, mặc định now() |

Bảng: Đặc tả thực thể Category

Ghi chú: ngành nghề đang có tin dùng thì không xóa được (jobs.category_id không có ON DELETE), chỉ đổi tên (`rename(name)`).

<!-- NGUON: backend/recruitment-service/.../job/Category.java; backend/init-scripts/microservice/schema.sql -->

##### Thực thể City (bảng cities)

| STT | Tên thuộc tính (cột) | Kiểu dữ liệu | Ràng buộc và ghi chú |
|---|---|---|---|
| 1 | id | int | Khóa chính, tự sinh |
| 2 | name | varchar(100) | NOT NULL, UNIQUE (uq_cities_name), các bảng khác tham chiếu theo tên |
| 3 | sort_order | smallint | NOT NULL, mặc định 0, thứ tự hiển thị trong ô chọn |
| 4 | created_at | timestamptz | NOT NULL, mặc định now() |

Bảng: Đặc tả thực thể City

Ghi chú: jobs.city, companies.city, student_profiles.city có khóa ngoại tới cities(name) với ON UPDATE CASCADE, nên đổi tên thành phố thì mọi bản ghi đổi theo. Mỗi thay đổi danh mục phát sự kiện `recruitment.city` để identity-service và các dịch vụ khác cập nhật bản sao.

<!-- NGUON: backend/recruitment-service/.../job/City.java; backend/init-scripts/microservice/schema.sql; backend/init-scripts/microservice/07_dia_diem.sql -->

##### Thực thể StudentProfile (bảng student_profiles, bản sao)

| STT | Tên thuộc tính (cột) | Kiểu dữ liệu | Ràng buộc và ghi chú |
|---|---|---|---|
| 1 | user_id | bigint | Khóa chính, mã tài khoản (bản gốc ở identity-service) |
| 2 | role | user_role | NOT NULL, luôn là student |
| 3 | full_name | varchar(100) | NOT NULL |
| 4 | phone | varchar(20) | Chỉ để nhà tuyển dụng liên hệ |
| 5 | email | varchar(255) | Email đăng nhập, thêm khi tạo bản sao |
| 6 | date_of_birth | date | |
| 7 | school | varchar(200) | Trường (loại student, graduate) |
| 8 | major | varchar(150) | Ngành học, dùng để gợi ý việc làm. Loại free để trống, khi đó so bằng kỹ năng và giới thiệu bản thân |
| 9 | study_year | smallint | CHECK từ 1 đến 7, chỉ loại student |
| 10 | city | varchar(100) | Khóa ngoại tới cities(name), ON UPDATE CASCADE |
| 11 | bio | text | Giới thiệu bản thân |
| 12 | cv_url | varchar(500) | Khóa file CV hiện tại trong kho lưu trữ |
| 13 | cv_file_name | varchar(255) | Tên file CV hiển thị |
| 14 | cv_uploaded_at | timestamptz | Lúc tải CV |
| 15 | profile_kind, graduation_year | varchar(10), smallint | Loại hồ sơ student, graduate, free và năm tốt nghiệp (loại graduate), sao từ identity-service |
| 16 | searchable | boolean | NOT NULL, mặc định false trong bản sao, đúng khi sinh viên bật cho nhà tuyển dụng tìm thấy và tài khoản đang hoạt động (identity-service tính sẵn) |
| 17 | skills | tập Skill | Bảng nối student_skills(student_id, skill_id), khóa chính kép, ON DELETE CASCADE |

Bảng: Đặc tả thực thể StudentProfile

Ghi chú: bản sao chỉ được cập nhật bởi `ReplicaConsumer` khi nhận sự kiện `identity.student`. Phương thức `missingForApplying()` trả về danh sách mục còn thiếu (số điện thoại, trường, ngành học, năm học, thành phố đang ở) để chặn ứng tuyển khi hồ sơ chưa đủ (mã `PROFILE_INCOMPLETE`). Bảng student_availabilities còn tồn tại nhưng không còn được sử dụng.

<!-- NGUON: backend/recruitment-service/.../user/StudentProfile.java, replica/ReplicaConsumer.java; backend/init-scripts/microservice/schema.sql, 09_cv_files.sql; backend/init-scripts/microservice/schema.sql, 30_tim_ung_vien.sql -->

##### Thực thể Skill (bảng skills)

| STT | Tên thuộc tính (cột) | Kiểu dữ liệu | Ràng buộc và ghi chú |
|---|---|---|---|
| 1 | id | int | Khóa chính, tự sinh |
| 2 | name | varchar(100) | NOT NULL, duy nhất không phân biệt hoa thường (uq_skills_name) |

Bảng: Đặc tả thực thể Skill

<!-- NGUON: backend/recruitment-service/.../user/Skill.java; backend/init-scripts/microservice/schema.sql -->

##### Thực thể Company (bảng companies, bản sao)

| STT | Tên thuộc tính (cột) | Kiểu dữ liệu | Ràng buộc và ghi chú |
|---|---|---|---|
| 1 | user_id | bigint | Khóa chính, mã tài khoản nhà tuyển dụng |
| 2 | role | user_role | NOT NULL, luôn là employer |
| 3 | company_name | varchar(200) | NOT NULL |
| 4 | tax_code | varchar(20) | UNIQUE (uq_companies_tax_code), mã số thuế hoặc số CCCD |
| 5 | industry | varchar(100) | Lĩnh vực |
| 6 | company_size | company_size | Quy mô, các giá trị như '1-9', '200+' |
| 7 | contact_name | varchar(100) | Người phụ trách tuyển dụng |
| 8 | contact_email | varchar(255) | |
| 9 | phone | varchar(20) | |
| 10 | email | varchar(255) | Email đăng nhập, thêm khi tạo bản sao |
| 11 | website | varchar(255) | |
| 12 | address | varchar(255) | |
| 13 | city | varchar(100) | Khóa ngoại tới cities(name), ON UPDATE CASCADE |
| 14 | description | text | |
| 15 | verification_status | verification_status | NOT NULL, mặc định pending, các giá trị pending, verified, rejected |
| 16 | verified_at | timestamptz | Lúc xác minh |
| 17 | verified_by | bigint | Mã quản trị viên, không có khóa ngoại |
| 18 | reject_reason | varchar(500) | Lý do từ chối xác minh |

Bảng: Đặc tả thực thể Company

Ghi chú: bản sao cập nhật bằng `sync(...)` khi nhận sự kiện `identity.company`. Phương thức `isProfileComplete()` kiểm tra đủ mã số thuế, địa chỉ, thành phố, người phụ trách, số điện thoại.

<!-- NGUON: backend/recruitment-service/.../user/Company.java, VerificationStatus.java; backend/init-scripts/microservice/schema.sql, 07_company_contact.sql; backend/init-scripts/microservice/schema.sql -->

##### Thực thể JobPreference (bảng job_preferences)

| STT | Tên thuộc tính (cột) | Kiểu dữ liệu | Ràng buộc và ghi chú |
|---|---|---|---|
| 1 | student_id | bigint | Khóa chính, khóa ngoại tới student_profiles(user_id), ON DELETE CASCADE |
| 2 | shifts | varchar(50) | Các ca muốn làm cách nhau bằng dấu phẩy (morning, afternoon, evening, night), trống là không chọn |
| 3 | updated_at | timestamptz | NOT NULL, mặc định now() |

Bảng: Đặc tả thực thể JobPreference

<!-- NGUON: backend/recruitment-service/.../student/JobPreferences.java; backend/init-scripts/microservice/27_goi_y_viec_lam.sql, 28_goi_y_ai.sql -->

##### Thực thể JobInteraction (bảng job_interactions)

| STT | Tên thuộc tính (cột) | Kiểu dữ liệu | Ràng buộc và ghi chú |
|---|---|---|---|
| 1 | student_id | bigint | Khóa chính (thành phần), khóa ngoại tới student_profiles(user_id), ON DELETE CASCADE |
| 2 | job_id | bigint | Khóa chính (thành phần), khóa ngoại tới jobs(id), ON DELETE CASCADE |
| 3 | kind | varchar(20) | Khóa chính (thành phần), CHECK view, dismiss, rec_shown, rec_click |
| 4 | times | integer | NOT NULL, mặc định 1, số lần |
| 5 | first_at | timestamptz | NOT NULL, mặc định now() |
| 6 | last_at | timestamptz | NOT NULL, mặc định now() |

Bảng: Đặc tả thực thể JobInteraction

Ghi chú: chỉ mục idx_job_interactions_kind (kind, first_at) phục vụ thống kê chất lượng gợi ý.

<!-- NGUON: backend/recruitment-service/.../student/JobInteractions.java; backend/init-scripts/microservice/27_goi_y_viec_lam.sql -->

##### Thực thể JobEmbedding (bảng job_embeddings)

| STT | Tên thuộc tính (cột) | Kiểu dữ liệu | Ràng buộc và ghi chú |
|---|---|---|---|
| 1 | job_id | bigint | Khóa chính, khóa ngoại tới jobs(id), ON DELETE CASCADE |
| 2 | model | varchar(60) | NOT NULL, tên model embedding của Gemini |
| 3 | text_hash | char(64) | NOT NULL, SHA-256 của đoạn chữ đã gửi, nội dung tin đổi thì tính lại |
| 4 | vector | real[] | NOT NULL, vector đã chuẩn hóa độ dài 1 |
| 5 | updated_at | timestamptz | NOT NULL, mặc định now() |

Bảng: Đặc tả thực thể JobEmbedding

<!-- NGUON: backend/recruitment-service/.../student/JobEmbeddings.java, GeminiEmbeddings.java; backend/init-scripts/microservice/28_goi_y_ai.sql -->

##### Thực thể StudentEmbedding (bảng student_embeddings)

| STT | Tên thuộc tính (cột) | Kiểu dữ liệu | Ràng buộc và ghi chú |
|---|---|---|---|
| 1 | student_id | bigint | Khóa chính, khóa ngoại tới student_profiles(user_id), ON DELETE CASCADE |
| 2 | model | varchar(60) | NOT NULL |
| 3 | text_hash | char(64) | NOT NULL, SHA-256 của ngành học và kỹ năng đã gửi |
| 4 | vector | real[] | NOT NULL |
| 5 | updated_at | timestamptz | NOT NULL, mặc định now() |

Bảng: Đặc tả thực thể StudentEmbedding

<!-- NGUON: backend/recruitment-service/.../student/JobEmbeddings.java; backend/init-scripts/microservice/28_goi_y_ai.sql -->

##### Thực thể CandidateView (bảng candidate_views)

| STT | Tên thuộc tính (cột) | Kiểu dữ liệu | Ràng buộc và ghi chú |
|---|---|---|---|
| 1 | company_id | bigint | Khóa chính (thành phần), khóa ngoại tới companies(user_id), ON DELETE CASCADE |
| 2 | student_id | bigint | Khóa chính (thành phần), khóa ngoại tới student_profiles(user_id), ON DELETE CASCADE |
| 3 | first_at | timestamptz | NOT NULL, mặc định now(), lần đầu mở hồ sơ |
| 4 | viewed_at | timestamptz | NOT NULL, mặc định now(), lần mở gần nhất |

Bảng: Đặc tả thực thể CandidateView

Ghi chú: chỉ mục idx_candidate_views_student (student_id, viewed_at DESC) phục vụ mục Lượt xem hồ sơ của sinh viên. Số hồ sơ mở mới mỗi ngày (giới hạn 10) được đếm bằng Redis, không lưu ở bảng này.

<!-- NGUON: backend/recruitment-service/.../candidate/CandidateService.java; backend/init-scripts/microservice/30_tim_ung_vien.sql -->

##### Thực thể CandidateInvite (bảng candidate_invites)

| STT | Tên thuộc tính (cột) | Kiểu dữ liệu | Ràng buộc và ghi chú |
|---|---|---|---|
| 1 | id | bigint | Khóa chính, bigserial |
| 2 | company_id | bigint | NOT NULL, khóa ngoại tới companies(user_id), ON DELETE CASCADE |
| 3 | student_id | bigint | NOT NULL, khóa ngoại tới student_profiles(user_id), ON DELETE CASCADE |
| 4 | job_id | bigint | NOT NULL, khóa ngoại tới jobs(id), ON DELETE CASCADE |
| 5 | created_at | timestamptz | NOT NULL, mặc định now() |

Bảng: Đặc tả thực thể CandidateInvite

Ghi chú: UNIQUE (job_id, student_id), mỗi sinh viên được mời vào một tin một lần. Mỗi nhà tuyển dụng gửi tối đa 30 lời mời mỗi ngày (mã `INVITE_LIMIT`). Chỉ mục idx_candidate_invites_student (student_id, created_at DESC).

<!-- NGUON: backend/recruitment-service/.../candidate/CandidateService.java; backend/init-scripts/microservice/30_tim_ung_vien.sql -->

##### Thực thể CandidatePass (bảng candidate_passes)

| STT | Tên thuộc tính (cột) | Kiểu dữ liệu | Ràng buộc và ghi chú |
|---|---|---|---|
| 1 | id | bigint | Khóa chính, bigserial |
| 2 | company_id | bigint | NOT NULL, khóa ngoại tới companies(user_id), ON DELETE CASCADE |
| 3 | payment_id | bigint | NOT NULL, UNIQUE, mã giao dịch ở payment-service (không có khóa ngoại), nhận trùng sự kiện không tạo hai gói |
| 4 | starts_at | timestamptz | NOT NULL, lúc tiền về |
| 5 | expires_at | timestamptz | NOT NULL, bằng starts_at cộng 24 giờ |
| 6 | created_at | timestamptz | NOT NULL, mặc định now() |

Bảng: Đặc tả thực thể CandidatePass

Ghi chú: chỉ mục idx_candidate_passes_company (company_id, expires_at DESC). Gói được ghi khi nhận sự kiện `payment.paid` loại candidate_pass từ payment-service (lớp `PaymentEventConsumer`), phí 10.000 đ.

<!-- NGUON: backend/recruitment-service/.../candidate/CandidatePasses.java, billing/PaymentEventConsumer.java; backend/init-scripts/microservice/31_mo_khoa_xem_ho_so.sql -->
