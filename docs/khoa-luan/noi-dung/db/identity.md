### Schema identity

Schema `identity` thuộc identity-service, gồm 13 bảng: tài khoản và ba bảng hồ sơ theo vai trò, danh mục kỹ năng và thành phố, mã OTP, phiên đăng nhập, bản nháp CV, yêu cầu xóa tài khoản và mã băm của tài khoản đã xóa. Mỗi bảng hồ sơ có khóa ngoại kép (user_id, role) tới users(id, role) để cơ sở dữ liệu tự chặn việc gắn hồ sơ sai vai trò. Schema này không có khóa ngoại tới schema của dịch vụ khác. Các dịch vụ khác chỉ giữ mã người dùng (users.id) và bản sao dữ liệu cập nhật qua Kafka. Hình thứ nhất mô tả tài khoản và hồ sơ, hình thứ hai mô tả xác thực và CV nháp.

![Sơ đồ cơ sở dữ liệu schema identity: tài khoản và hồ sơ](hinh/erd-identity-1)

Ghi chú: để gọn, hình chỉ giữ các cột khóa và cột quan trọng. Danh sách đầy đủ ở phần đặc tả thực thể.

![Sơ đồ cơ sở dữ liệu schema identity: xác thực và CV nháp](hinh/erd-identity-2)

| Bảng | Mô tả |
|---|---|
| users | Tài khoản đăng nhập chung cho ba vai trò |
| student_profiles | Hồ sơ sinh viên (1-1 với users) |
| companies | Hồ sơ nhà tuyển dụng và trạng thái xác minh |
| admin_profiles | Hồ sơ quản trị viên |
| skills | Danh mục kỹ năng |
| student_skills | Kỹ năng của sinh viên (nhiều-nhiều) |
| student_availabilities | Lịch rảnh trong tuần (còn trong cơ sở dữ liệu, hệ thống hiện không dùng) |
| cities | Bản sao danh mục thành phố, đồng bộ qua Kafka |
| email_otps | Mã OTP gửi qua email |
| refresh_tokens | Phiên đăng nhập, mỗi thiết bị một dòng |
| cv_drafts | Bản nháp CV trực tuyến dạng JSON |
| account_deletion_requests | Lý do và thời điểm xóa tài khoản (dòng trạng thái done), quản trị viên xem ở mục Tài khoản đã xóa |
| deleted_accounts | Mã băm SHA-256 của email và số điện thoại đã xóa, dùng chặn đăng ký lại trong 90 ngày |

Bảng: Các bảng của schema identity

Ràng buộc và chỉ mục quan trọng:

- users: UNIQUE email (uq_users_email). CHECK email là chữ thường. UNIQUE (id, role) (uq_users_id_role). CHECK trạng thái khóa phải có locked_at. Chỉ mục idx_users_role_status (role, status).
- student_profiles, companies, admin_profiles: khóa ngoại (user_id, role) tới users(id, role) ON DELETE CASCADE. CHECK role cố định theo bảng. Student_profiles có CHECK study_year từ 1 đến 7.
- companies: UNIQUE tax_code. CHECK verified thì có verified_at, rejected thì có reject_reason. Chỉ mục idx_companies_verification, idx_companies_city.
- student_profiles.city và companies.city: khóa ngoại tới cities(name) ON UPDATE CASCADE.
- skills: UNIQUE trên lower(name) (uq_skills_name). Student_skills: khóa chính kép (student_id, skill_id), chỉ mục idx_student_skills_skill.
- student_availabilities: khóa chính (student_id, day_of_week, shift), CHECK day_of_week từ 1 đến 7.
- email_otps: CHECK attempts từ 0 đến 5, CHECK expires_at > created_at. Chỉ mục idx_email_otps_user_purpose (user_id, purpose, created_at DESC).
- refresh_tokens: UNIQUE token_hash (uq_refresh_tokens_hash). CHECK expires_at > created_at. Chỉ mục idx_refresh_tokens_user.
- cv_drafts: khóa chính student_id. CHECK template thuộc classic, modern, photo.
- cities: UNIQUE name (uq_cities_name).
- users: cột terms_accepted_at, terms_version ghi lúc đồng ý Điều khoản, cột deleted_at đánh dấu tài khoản đã xóa (ẩn danh, email đổi thành deleted-<mã>@viecsv.invalid).
- student_profiles: cột profile_kind (student, graduate, free) và graduation_year (năm tốt nghiệp của loại Đã tốt nghiệp). Loại student suy ra từ đuôi email trường (.edu.vn, .udn.vn).
- account_deletion_requests: khóa ngoại user_id tới users, CHECK status thuộc pending, approved, rejected, cancelled, done (luồng hiện tại chỉ ghi done), chỉ mục idx_deletion_requests_user, idx_deletion_requests_status.
- deleted_accounts: chỉ mục idx_deleted_accounts_email, idx_deleted_accounts_phone, không lưu email hay số điện thoại gốc.

<!-- NGUON: backend/init-scripts/microservice/schema.sql, 09_anh_dai_dien.sql, 18_avatar_ngau_nhien.sql, 29_tao_cv.sql, 30_tim_ung_vien.sql, 34_dong_y_dieu_khoan.sql, 37_loai_tai_khoan.sql, 41_xoa_tai_khoan.sql; entity trong backend/identity-service -->
