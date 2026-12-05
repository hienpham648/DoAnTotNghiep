-- Xóa phần dữ liệu thêm do tao_them_du_lieu.py tạo (tài khoản mã 2001-2199, tin 2001-2299). Không đụng dữ liệu cũ và tài khoản thật.
SET client_encoding TO 'UTF8';
BEGIN;
DELETE FROM payment.payments WHERE company_id BETWEEN 2001 AND 2199;
DELETE FROM moderation.students WHERE user_id BETWEEN 2001 AND 2199;
DELETE FROM moderation.companies WHERE user_id BETWEEN 2001 AND 2199;
DELETE FROM review.students WHERE user_id BETWEEN 2001 AND 2199;
DELETE FROM review.companies WHERE user_id BETWEEN 2001 AND 2199;
DELETE FROM chat.student_profiles WHERE user_id BETWEEN 2001 AND 2199;
DELETE FROM chat.companies WHERE user_id BETWEEN 2001 AND 2199;
DELETE FROM chat.users WHERE id BETWEEN 2001 AND 2199;
DELETE FROM notification.notifications WHERE user_id BETWEEN 2001 AND 2199;
DELETE FROM notification.email_settings WHERE user_id BETWEEN 2001 AND 2199;
DELETE FROM notification.users WHERE id BETWEEN 2001 AND 2199;
DELETE FROM recruitment.jobs WHERE company_id BETWEEN 2001 AND 2199;
DELETE FROM recruitment.student_profiles WHERE user_id BETWEEN 2001 AND 2199;
DELETE FROM recruitment.companies WHERE user_id BETWEEN 2001 AND 2199;
DELETE FROM identity.users WHERE id BETWEEN 2001 AND 2199;
COMMIT;
