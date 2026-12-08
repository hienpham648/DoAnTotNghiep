-- Dựng mới toàn bộ cơ sở dữ liệu ViệcSV: mỗi dịch vụ có dữ liệu sở hữu một database riêng.
-- (assistant-service không lưu dữ liệu nên không có database.)
-- Chạy một lần trên máy chưa có database nào:
--   psql -U postgres -d postgres -v ON_ERROR_STOP=1 -f backend/init-scripts/microservice/tao-database.sql
-- Máy đã có database chung "viecsv" từ trước thì KHÔNG chạy file này, dùng deploy/tach_database.sh để giữ dữ liệu.
\set ON_ERROR_STOP on

\connect postgres
CREATE DATABASE viecsv_identity ENCODING 'UTF8' TEMPLATE template0;
\connect viecsv_identity
\ir database/identity.sql

\connect postgres
CREATE DATABASE viecsv_recruitment ENCODING 'UTF8' TEMPLATE template0;
\connect viecsv_recruitment
\ir database/recruitment.sql

\connect postgres
CREATE DATABASE viecsv_chat ENCODING 'UTF8' TEMPLATE template0;
\connect viecsv_chat
\ir database/chat.sql

\connect postgres
CREATE DATABASE viecsv_notification ENCODING 'UTF8' TEMPLATE template0;
\connect viecsv_notification
\ir database/notification.sql

\connect postgres
CREATE DATABASE viecsv_payment ENCODING 'UTF8' TEMPLATE template0;
\connect viecsv_payment
\ir database/payment.sql

\connect postgres
CREATE DATABASE viecsv_review ENCODING 'UTF8' TEMPLATE template0;
\connect viecsv_review
\ir database/review.sql

\connect postgres
CREATE DATABASE viecsv_moderation ENCODING 'UTF8' TEMPLATE template0;
\connect viecsv_moderation
\ir database/moderation.sql
