-- Xóa toàn bộ dữ liệu mẫu do tao_du_lieu_mau.py tạo (tài khoản mã 1001-1110, tin 1001-1040 và mọi thứ gắn với chúng).
-- Không đụng tới các tài khoản thật. Chạy xong nên xóa thêm thư mục CV mẫu: backend/uploads/identity/cv/10xx
-- và backend/uploads/identity/avatars của các mã đó (nếu có).
-- Chạy: psql -U postgres -d postgres -f xoa_du_lieu_mau.sql
\connect viecsv_payment
SET client_encoding TO 'UTF8';
BEGIN;
DELETE FROM payment.payments WHERE company_id BETWEEN 1001 AND 1110;
COMMIT;
\connect viecsv_moderation
SET client_encoding TO 'UTF8';
BEGIN;
DELETE FROM moderation.job_reports WHERE job_id BETWEEN 1001 AND 1040 OR reporter_id BETWEEN 1001 AND 1110;
DELETE FROM moderation.feedbacks WHERE company_id BETWEEN 1001 AND 1110;
DELETE FROM moderation.students WHERE user_id BETWEEN 1001 AND 1110;
DELETE FROM moderation.companies WHERE user_id BETWEEN 1001 AND 1110;
COMMIT;
\connect viecsv_review
SET client_encoding TO 'UTF8';
BEGIN;
DELETE FROM review.reviews WHERE company_id BETWEEN 1001 AND 1110 OR student_id BETWEEN 1001 AND 1110;
DELETE FROM review.works WHERE company_id BETWEEN 1001 AND 1110 OR student_id BETWEEN 1001 AND 1110;
DELETE FROM review.students WHERE user_id BETWEEN 1001 AND 1110;
DELETE FROM review.companies WHERE user_id BETWEEN 1001 AND 1110;
COMMIT;
\connect viecsv_chat
SET client_encoding TO 'UTF8';
BEGIN;
DELETE FROM chat.messages WHERE conversation_id IN (SELECT id FROM chat.conversations
    WHERE student_id BETWEEN 1001 AND 1110 OR company_id BETWEEN 1001 AND 1110);
DELETE FROM chat.conversations WHERE student_id BETWEEN 1001 AND 1110 OR company_id BETWEEN 1001 AND 1110;
DELETE FROM chat.student_profiles WHERE user_id BETWEEN 1001 AND 1110;
DELETE FROM chat.companies WHERE user_id BETWEEN 1001 AND 1110;
DELETE FROM chat.users WHERE id BETWEEN 1001 AND 1110;
COMMIT;
\connect viecsv_notification
SET client_encoding TO 'UTF8';
BEGIN;
DELETE FROM notification.notifications WHERE user_id BETWEEN 1001 AND 1110;
DELETE FROM notification.email_settings WHERE user_id BETWEEN 1001 AND 1110;
DELETE FROM notification.users WHERE id BETWEEN 1001 AND 1110;
COMMIT;
\connect viecsv_recruitment
SET client_encoding TO 'UTF8';
BEGIN;
-- recruitment: xóa tin và bản sao tài khoản, các bảng con (đơn, lượt xem, vector...) xóa dây chuyền
DELETE FROM recruitment.candidate_invites WHERE company_id BETWEEN 1001 AND 1110 OR student_id BETWEEN 1001 AND 1110;
DELETE FROM recruitment.candidate_views WHERE company_id BETWEEN 1001 AND 1110 OR student_id BETWEEN 1001 AND 1110;
DELETE FROM recruitment.jobs WHERE company_id BETWEEN 1001 AND 1110;
DELETE FROM recruitment.student_profiles WHERE user_id BETWEEN 1001 AND 1110;
DELETE FROM recruitment.companies WHERE user_id BETWEEN 1001 AND 1110;
COMMIT;
\connect viecsv_identity
SET client_encoding TO 'UTF8';
BEGIN;
-- identity: tài khoản, hồ sơ, bản nháp CV (xóa dây chuyền theo users)
DELETE FROM identity.account_deletion_requests WHERE user_id BETWEEN 1001 AND 1110;
DELETE FROM identity.users WHERE id BETWEEN 1001 AND 1110;
COMMIT;
