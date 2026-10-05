-- Chia dữ liệu cho ba dịch vụ. Chạy sau khi 01_tao_database.sh đã sao chép toàn bộ database cũ
-- vào ba schema identity, recruitment, communication của database viecsv.
-- Mỗi schema chỉ giữ bảng của dịch vụ đó và các bảng bản sao (chỉ đọc, cập nhật qua sự kiện Kafka).

-- ============================================================ identity
-- Sở hữu: users, hồ sơ sinh viên (kỹ năng, lịch rảnh), doanh nghiệp, quản trị viên, OTP, refresh token.
-- cities: danh mục tham chiếu, giữ một bản để kiểm tra thành phố trong hồ sơ.
SET search_path = identity;

DROP TABLE applications, saved_jobs, job_shifts, jobs, candidate_picks, student_post_shifts, student_posts,
           categories, messages, conversations, notifications, support_messages, support_threads CASCADE;
DROP TYPE application_status, job_status, salary_unit, job_shift;

-- ============================================================ recruitment
-- Sở hữu: categories, cities, jobs, job_shifts, applications, saved_jobs, student_posts, student_post_shifts,
--         candidate_picks.
-- Bản sao từ identity: companies, student_profiles, student_skills, skills, student_availabilities.
SET search_path = recruitment;

-- Bản sao cần email của tài khoản (trước đây lấy từ bảng users)
ALTER TABLE companies ADD COLUMN email VARCHAR(255);
UPDATE companies c SET email = u.email FROM users u WHERE u.id = c.user_id;
ALTER TABLE student_profiles ADD COLUMN email VARCHAR(255);
UPDATE student_profiles s SET email = u.email FROM users u WHERE u.id = s.user_id;

DROP TABLE email_otps, refresh_tokens, admin_profiles, messages, conversations, notifications,
           support_messages, support_threads CASCADE;
-- Bỏ bảng users kéo theo các khóa ngoại trỏ tới nó (companies, student_profiles, jobs.reviewed_by...):
-- người dùng thuộc về identity, ở đây chỉ còn mã người dùng
DROP TABLE users CASCADE;
DROP TYPE otp_purpose, user_status;

-- Bảng bản sao chỉ chép trạng thái từ identity, không tự suy ra các cột phụ (verified_at...),
-- nên bỏ các ràng buộc kiểm tra chéo cột; bản gốc bên identity vẫn giữ đủ ràng buộc
ALTER TABLE companies DROP CONSTRAINT chk_company_verified;
ALTER TABLE companies DROP CONSTRAINT chk_company_rejected;

-- ============================================================ communication
-- Sở hữu: conversations, messages, support_threads, support_messages, notifications.
-- Bản sao từ identity: users (không có mật khẩu), student_profiles, companies, admin_profiles.
SET search_path = communication;

DROP TABLE applications, saved_jobs, job_shifts, jobs, candidate_picks, student_post_shifts, student_posts,
           categories, email_otps, refresh_tokens, student_skills, skills, student_availabilities CASCADE;
DROP TABLE cities CASCADE;
DROP TYPE application_status, job_status, salary_unit, job_shift, otp_purpose, work_shift;

ALTER TABLE users DROP COLUMN password_hash;
-- Bản sao không có cột locked_at đầy đủ: bỏ ràng buộc "đã khóa thì phải có thời điểm khóa"
ALTER TABLE users DROP CONSTRAINT chk_users_locked;

-- Thông báo và tin nhắn có thể tới trước bản sao tài khoản (thứ tự sự kiện giữa các topic không đảm bảo),
-- nên không ràng buộc khóa ngoại tới bảng bản sao users
ALTER TABLE notifications DROP CONSTRAINT IF EXISTS notifications_user_id_fkey;
ALTER TABLE messages DROP CONSTRAINT IF EXISTS messages_sender_id_fkey;
ALTER TABLE support_messages DROP CONSTRAINT IF EXISTS support_messages_sender_id_fkey;
