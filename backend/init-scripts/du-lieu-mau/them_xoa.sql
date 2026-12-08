-- Xóa phần dữ liệu thêm do tao_them_du_lieu.py tạo (tài khoản mã 2001-2167, tin 2001-2299). Không đụng dữ liệu cũ và tài khoản thật.
\connect viecsv_payment
SET client_encoding TO 'UTF8';
BEGIN;
DELETE FROM payment.payments WHERE company_id BETWEEN 2001 AND 2167;
COMMIT;
\connect viecsv_moderation
SET client_encoding TO 'UTF8';
BEGIN;
DELETE FROM moderation.students WHERE user_id BETWEEN 2001 AND 2167;
DELETE FROM moderation.companies WHERE user_id BETWEEN 2001 AND 2167;
COMMIT;
\connect viecsv_review
SET client_encoding TO 'UTF8';
BEGIN;
DELETE FROM review.students WHERE user_id BETWEEN 2001 AND 2167;
DELETE FROM review.companies WHERE user_id BETWEEN 2001 AND 2167;
COMMIT;
\connect viecsv_chat
SET client_encoding TO 'UTF8';
BEGIN;
DELETE FROM chat.student_profiles WHERE user_id BETWEEN 2001 AND 2167;
DELETE FROM chat.companies WHERE user_id BETWEEN 2001 AND 2167;
DELETE FROM chat.users WHERE id BETWEEN 2001 AND 2167;
COMMIT;
\connect viecsv_notification
SET client_encoding TO 'UTF8';
BEGIN;
DELETE FROM notification.notifications WHERE user_id BETWEEN 2001 AND 2167;
DELETE FROM notification.email_settings WHERE user_id BETWEEN 2001 AND 2167;
DELETE FROM notification.users WHERE id BETWEEN 2001 AND 2167;
COMMIT;
\connect viecsv_recruitment
SET client_encoding TO 'UTF8';
BEGIN;
DELETE FROM recruitment.jobs WHERE company_id BETWEEN 2001 AND 2167;
DELETE FROM recruitment.student_profiles WHERE user_id BETWEEN 2001 AND 2167;
DELETE FROM recruitment.companies WHERE user_id BETWEEN 2001 AND 2167;
COMMIT;
\connect viecsv_identity
SET client_encoding TO 'UTF8';
BEGIN;
DELETE FROM identity.account_deletion_requests WHERE user_id BETWEEN 2001 AND 2167;
DELETE FROM identity.users WHERE id BETWEEN 2001 AND 2167;
COMMIT;
