-- Xóa toàn bộ dữ liệu mẫu do tao_du_lieu_mau.py tạo (tài khoản mã 1001–1199, tin 1001–1099 và mọi thứ gắn với chúng).
-- Không đụng tới các tài khoản thật. Chạy xong nên xóa thêm thư mục CV mẫu: services/uploads/identity/cv/10xx
-- và services/uploads/identity/avatars của các mã đó (nếu có).
SET client_encoding TO 'UTF8';
BEGIN;
DELETE FROM payment.payments WHERE company_id BETWEEN 1001 AND 1199;
DELETE FROM moderation.job_reports WHERE job_id BETWEEN 1001 AND 1099 OR reporter_id BETWEEN 1001 AND 1199;
DELETE FROM moderation.feedbacks WHERE company_id BETWEEN 1001 AND 1199;
DELETE FROM moderation.students WHERE user_id BETWEEN 1001 AND 1199;
DELETE FROM moderation.companies WHERE user_id BETWEEN 1001 AND 1199;
DELETE FROM review.reviews WHERE company_id BETWEEN 1001 AND 1199 OR student_id BETWEEN 1001 AND 1199;
DELETE FROM review.works WHERE company_id BETWEEN 1001 AND 1199 OR student_id BETWEEN 1001 AND 1199;
DELETE FROM review.students WHERE user_id BETWEEN 1001 AND 1199;
DELETE FROM review.companies WHERE user_id BETWEEN 1001 AND 1199;
DELETE FROM chat.messages WHERE conversation_id IN (SELECT id FROM chat.conversations
    WHERE student_id BETWEEN 1001 AND 1199 OR company_id BETWEEN 1001 AND 1199);
DELETE FROM chat.conversations WHERE student_id BETWEEN 1001 AND 1199 OR company_id BETWEEN 1001 AND 1199;
DELETE FROM chat.student_profiles WHERE user_id BETWEEN 1001 AND 1199;
DELETE FROM chat.companies WHERE user_id BETWEEN 1001 AND 1199;
DELETE FROM chat.users WHERE id BETWEEN 1001 AND 1199;
DELETE FROM notification.notifications WHERE user_id BETWEEN 1001 AND 1199;
DELETE FROM notification.email_settings WHERE user_id BETWEEN 1001 AND 1199;
DELETE FROM notification.users WHERE id BETWEEN 1001 AND 1199;
-- recruitment: xóa tin và bản sao tài khoản, các bảng con (đơn, lượt xem, vector...) xóa dây chuyền
DELETE FROM recruitment.candidate_invites WHERE company_id BETWEEN 1001 AND 1199 OR student_id BETWEEN 1001 AND 1199;
DELETE FROM recruitment.candidate_views WHERE company_id BETWEEN 1001 AND 1199 OR student_id BETWEEN 1001 AND 1199;
DELETE FROM recruitment.jobs WHERE company_id BETWEEN 1001 AND 1199;
DELETE FROM recruitment.student_profiles WHERE user_id BETWEEN 1001 AND 1199;
DELETE FROM recruitment.companies WHERE user_id BETWEEN 1001 AND 1199;
-- identity: tài khoản, hồ sơ, bản nháp CV (xóa dây chuyền theo users)
DELETE FROM identity.users WHERE id BETWEEN 1001 AND 1199;
COMMIT;
