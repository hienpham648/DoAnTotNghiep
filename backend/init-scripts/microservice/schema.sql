-- =====================================================================
-- SCHEMA ĐẦY ĐỦ của database "viecsv" (kiến trúc microservice, mỗi dịch vụ một schema)
--
-- Dùng để dựng database MỚI từ đầu. File này đã gồm mọi thay đổi của các script đánh số 03_ đến 36_
-- cùng thư mục, nên khi dùng file này thì KHÔNG chạy các script đánh số. Các script đánh số chỉ là
-- lịch sử nâng cấp từng bước, dùng cho database đã tạo trước đó.
--
-- Cách chạy (Git Bash, thay mật khẩu postgres):
--   PGPASSWORD=... psql -U postgres -c "CREATE DATABASE viecsv ENCODING 'UTF8' TEMPLATE template0"
--   PGPASSWORD=... psql -U postgres -d viecsv -f schema.sql
--   PGPASSWORD=... psql -U postgres -d viecsv -f du-lieu-danh-muc.sql
--   rồi tạo quản trị viên theo hướng dẫn trong tao-admin.sql
--
-- Sinh bằng pg_dump --schema-only từ database đang chạy. Có 7 schema: identity, recruitment, chat,
-- notification, payment, review, moderation (assistant-service không có database).
-- Một số bảng cũ (student_posts, candidate_picks, student_availabilities...) của chức năng đã bỏ vẫn còn
-- để mã hiện tại không lỗi, hệ thống không còn ghi vào chúng.
-- =====================================================================

--
-- PostgreSQL database dump
--

\restrict q5ucngQplhKqG204eN5Y7gYbPYgbiMOv6IfdIOOqHuRACsUtQyhL8Ngeg4aJagf

-- Dumped from database version 18.6
-- Dumped by pg_dump version 18.6

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: chat; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA chat;


--
-- Name: identity; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA identity;


--
-- Name: SCHEMA identity; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON SCHEMA identity IS 'standard public schema';


--
-- Name: moderation; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA moderation;


--
-- Name: notification; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA notification;


--
-- Name: payment; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA payment;


--
-- Name: recruitment; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA recruitment;


--
-- Name: review; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA review;


--
-- Name: company_size; Type: TYPE; Schema: chat; Owner: -
--

CREATE TYPE chat.company_size AS ENUM (
    '1-9',
    '10-49',
    '50-199',
    '200+'
);


--
-- Name: gender; Type: TYPE; Schema: chat; Owner: -
--

CREATE TYPE chat.gender AS ENUM (
    'male',
    'female',
    'other'
);


--
-- Name: user_role; Type: TYPE; Schema: chat; Owner: -
--

CREATE TYPE chat.user_role AS ENUM (
    'student',
    'employer',
    'admin'
);


--
-- Name: user_status; Type: TYPE; Schema: chat; Owner: -
--

CREATE TYPE chat.user_status AS ENUM (
    'unverified',
    'active',
    'locked'
);


--
-- Name: verification_status; Type: TYPE; Schema: chat; Owner: -
--

CREATE TYPE chat.verification_status AS ENUM (
    'pending',
    'verified',
    'rejected'
);


--
-- Name: company_size; Type: TYPE; Schema: identity; Owner: -
--

CREATE TYPE identity.company_size AS ENUM (
    '1-9',
    '10-49',
    '50-199',
    '200+'
);


--
-- Name: gender; Type: TYPE; Schema: identity; Owner: -
--

CREATE TYPE identity.gender AS ENUM (
    'male',
    'female',
    'other'
);


--
-- Name: otp_purpose; Type: TYPE; Schema: identity; Owner: -
--

CREATE TYPE identity.otp_purpose AS ENUM (
    'verify_email',
    'reset_password'
);


--
-- Name: user_role; Type: TYPE; Schema: identity; Owner: -
--

CREATE TYPE identity.user_role AS ENUM (
    'student',
    'employer',
    'admin'
);


--
-- Name: user_status; Type: TYPE; Schema: identity; Owner: -
--

CREATE TYPE identity.user_status AS ENUM (
    'unverified',
    'active',
    'locked'
);


--
-- Name: verification_status; Type: TYPE; Schema: identity; Owner: -
--

CREATE TYPE identity.verification_status AS ENUM (
    'pending',
    'verified',
    'rejected'
);


--
-- Name: work_shift; Type: TYPE; Schema: identity; Owner: -
--

CREATE TYPE identity.work_shift AS ENUM (
    'morning',
    'afternoon',
    'evening',
    'night'
);


--
-- Name: application_status; Type: TYPE; Schema: recruitment; Owner: -
--

CREATE TYPE recruitment.application_status AS ENUM (
    'pending',
    'accepted',
    'rejected',
    'cancelled'
);


--
-- Name: company_size; Type: TYPE; Schema: recruitment; Owner: -
--

CREATE TYPE recruitment.company_size AS ENUM (
    '1-9',
    '10-49',
    '50-199',
    '200+'
);


--
-- Name: employment_type; Type: TYPE; Schema: recruitment; Owner: -
--

CREATE TYPE recruitment.employment_type AS ENUM (
    'part_time',
    'seasonal'
);


--
-- Name: feedback_kind; Type: TYPE; Schema: recruitment; Owner: -
--

CREATE TYPE recruitment.feedback_kind AS ENUM (
    'category',
    'other',
    'city'
);


--
-- Name: feedback_status; Type: TYPE; Schema: recruitment; Owner: -
--

CREATE TYPE recruitment.feedback_status AS ENUM (
    'pending',
    'accepted',
    'declined'
);


--
-- Name: gender; Type: TYPE; Schema: recruitment; Owner: -
--

CREATE TYPE recruitment.gender AS ENUM (
    'male',
    'female',
    'other'
);


--
-- Name: job_shift; Type: TYPE; Schema: recruitment; Owner: -
--

CREATE TYPE recruitment.job_shift AS ENUM (
    'morning',
    'afternoon',
    'evening',
    'night'
);


--
-- Name: job_status; Type: TYPE; Schema: recruitment; Owner: -
--

CREATE TYPE recruitment.job_status AS ENUM (
    'pending',
    'approved',
    'rejected',
    'closed',
    'awaiting_payment'
);


--
-- Name: job_tier; Type: TYPE; Schema: recruitment; Owner: -
--

CREATE TYPE recruitment.job_tier AS ENUM (
    'standard',
    'featured',
    'urgent'
);


--
-- Name: payment_status; Type: TYPE; Schema: recruitment; Owner: -
--

CREATE TYPE recruitment.payment_status AS ENUM (
    'pending',
    'paid',
    'cancelled',
    'expired'
);


--
-- Name: report_status; Type: TYPE; Schema: recruitment; Owner: -
--

CREATE TYPE recruitment.report_status AS ENUM (
    'pending',
    'resolved',
    'dismissed'
);


--
-- Name: review_direction; Type: TYPE; Schema: recruitment; Owner: -
--

CREATE TYPE recruitment.review_direction AS ENUM (
    'to_student',
    'to_employer'
);


--
-- Name: salary_unit; Type: TYPE; Schema: recruitment; Owner: -
--

CREATE TYPE recruitment.salary_unit AS ENUM (
    'hour',
    'shift',
    'month'
);


--
-- Name: user_role; Type: TYPE; Schema: recruitment; Owner: -
--

CREATE TYPE recruitment.user_role AS ENUM (
    'student',
    'employer',
    'admin'
);


--
-- Name: verification_status; Type: TYPE; Schema: recruitment; Owner: -
--

CREATE TYPE recruitment.verification_status AS ENUM (
    'pending',
    'verified',
    'rejected'
);


--
-- Name: work_shift; Type: TYPE; Schema: recruitment; Owner: -
--

CREATE TYPE recruitment.work_shift AS ENUM (
    'morning',
    'afternoon',
    'evening',
    'night'
);


--
-- Name: set_updated_at(); Type: FUNCTION; Schema: chat; Owner: -
--

CREATE FUNCTION chat.set_updated_at() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;


--
-- Name: set_updated_at(); Type: FUNCTION; Schema: identity; Owner: -
--

CREATE FUNCTION identity.set_updated_at() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;


--
-- Name: set_updated_at(); Type: FUNCTION; Schema: recruitment; Owner: -
--

CREATE FUNCTION recruitment.set_updated_at() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: admin_profiles; Type: TABLE; Schema: chat; Owner: -
--

CREATE TABLE chat.admin_profiles (
    user_id bigint NOT NULL,
    role chat.user_role DEFAULT 'admin'::chat.user_role NOT NULL,
    full_name character varying(100) NOT NULL,
    phone character varying(20),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_admin_role CHECK ((role = 'admin'::chat.user_role))
);


--
-- Name: TABLE admin_profiles; Type: COMMENT; Schema: chat; Owner: -
--

COMMENT ON TABLE chat.admin_profiles IS 'Hồ sơ quản trị viên';


--
-- Name: companies; Type: TABLE; Schema: chat; Owner: -
--

CREATE TABLE chat.companies (
    user_id bigint NOT NULL,
    role chat.user_role DEFAULT 'employer'::chat.user_role NOT NULL,
    company_name character varying(200) NOT NULL,
    tax_code character varying(20),
    industry character varying(100),
    company_size chat.company_size,
    contact_name character varying(100),
    phone character varying(20),
    website character varying(255),
    address character varying(255),
    city character varying(100),
    description text,
    logo_url character varying(500),
    verification_status chat.verification_status DEFAULT 'pending'::chat.verification_status NOT NULL,
    verified_at timestamp with time zone,
    verified_by bigint,
    reject_reason character varying(500),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    contact_email character varying(255),
    CONSTRAINT chk_company_rejected CHECK (((verification_status <> 'rejected'::chat.verification_status) OR (reject_reason IS NOT NULL))),
    CONSTRAINT chk_company_role CHECK ((role = 'employer'::chat.user_role)),
    CONSTRAINT chk_company_verified CHECK (((verification_status <> 'verified'::chat.verification_status) OR (verified_at IS NOT NULL)))
);


--
-- Name: TABLE companies; Type: COMMENT; Schema: chat; Owner: -
--

COMMENT ON TABLE chat.companies IS 'Hồ sơ nhà tuyển dụng';


--
-- Name: COLUMN companies.tax_code; Type: COMMENT; Schema: chat; Owner: -
--

COMMENT ON COLUMN chat.companies.tax_code IS 'Mã số thuế, dùng khi xác minh';


--
-- Name: COLUMN companies.contact_name; Type: COMMENT; Schema: chat; Owner: -
--

COMMENT ON COLUMN chat.companies.contact_name IS 'Người phụ trách tuyển dụng';


--
-- Name: COLUMN companies.verification_status; Type: COMMENT; Schema: chat; Owner: -
--

COMMENT ON COLUMN chat.companies.verification_status IS 'Quản trị viên xác minh trước khi được đăng tin';


--
-- Name: COLUMN companies.verified_by; Type: COMMENT; Schema: chat; Owner: -
--

COMMENT ON COLUMN chat.companies.verified_by IS 'Quản trị viên đã xác minh';


--
-- Name: COLUMN companies.contact_email; Type: COMMENT; Schema: chat; Owner: -
--

COMMENT ON COLUMN chat.companies.contact_email IS 'Email liên hệ tuyển dụng hiển thị công khai, có thể khác email đăng nhập';


--
-- Name: conversations; Type: TABLE; Schema: chat; Owner: -
--

CREATE TABLE chat.conversations (
    id bigint NOT NULL,
    student_id bigint NOT NULL,
    company_id bigint NOT NULL,
    topic character varying(255) NOT NULL,
    student_last_read_id bigint DEFAULT 0 NOT NULL,
    company_last_read_id bigint DEFAULT 0 NOT NULL,
    last_message_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: TABLE conversations; Type: COMMENT; Schema: chat; Owner: -
--

COMMENT ON TABLE chat.conversations IS 'Cuộc trò chuyện giữa sinh viên và nhà tuyển dụng';


--
-- Name: COLUMN conversations.topic; Type: COMMENT; Schema: chat; Owner: -
--

COMMENT ON COLUMN chat.conversations.topic IS 'Lý do mở cuộc trò chuyện, ví dụ: Ứng tuyển: Nhân viên phục vụ';


--
-- Name: conversations_id_seq; Type: SEQUENCE; Schema: chat; Owner: -
--

ALTER TABLE chat.conversations ALTER COLUMN id ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME chat.conversations_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: messages; Type: TABLE; Schema: chat; Owner: -
--

CREATE TABLE chat.messages (
    id bigint NOT NULL,
    conversation_id bigint NOT NULL,
    sender_id bigint NOT NULL,
    content character varying(2000) NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_messages_content CHECK ((length(btrim((content)::text)) > 0))
);


--
-- Name: TABLE messages; Type: COMMENT; Schema: chat; Owner: -
--

COMMENT ON TABLE chat.messages IS 'Tin nhắn trong cuộc trò chuyện';


--
-- Name: messages_id_seq; Type: SEQUENCE; Schema: chat; Owner: -
--

ALTER TABLE chat.messages ALTER COLUMN id ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME chat.messages_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: student_profiles; Type: TABLE; Schema: chat; Owner: -
--

CREATE TABLE chat.student_profiles (
    user_id bigint NOT NULL,
    role chat.user_role DEFAULT 'student'::chat.user_role NOT NULL,
    full_name character varying(100) NOT NULL,
    phone character varying(20),
    date_of_birth date,
    gender chat.gender,
    school character varying(200),
    major character varying(150),
    study_year smallint,
    city character varying(100),
    bio text,
    avatar_url character varying(500),
    cv_url character varying(500),
    cv_file_name character varying(255),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    cv_uploaded_at timestamp with time zone,
    CONSTRAINT chk_student_role CHECK ((role = 'student'::chat.user_role)),
    CONSTRAINT chk_student_year CHECK (((study_year >= 1) AND (study_year <= 7)))
);


--
-- Name: TABLE student_profiles; Type: COMMENT; Schema: chat; Owner: -
--

COMMENT ON TABLE chat.student_profiles IS 'Hồ sơ sinh viên';


--
-- Name: COLUMN student_profiles.phone; Type: COMMENT; Schema: chat; Owner: -
--

COMMENT ON COLUMN chat.student_profiles.phone IS 'Chỉ để nhà tuyển dụng liên hệ, không dùng đăng nhập';


--
-- Name: COLUMN student_profiles.study_year; Type: COMMENT; Schema: chat; Owner: -
--

COMMENT ON COLUMN chat.student_profiles.study_year IS 'Sinh viên năm mấy';


--
-- Name: COLUMN student_profiles.cv_url; Type: COMMENT; Schema: chat; Owner: -
--

COMMENT ON COLUMN chat.student_profiles.cv_url IS 'Khóa file CV hiện tại trong kho lưu trữ';


--
-- Name: COLUMN student_profiles.cv_file_name; Type: COMMENT; Schema: chat; Owner: -
--

COMMENT ON COLUMN chat.student_profiles.cv_file_name IS 'Tên file gốc sinh viên tải lên, để hiển thị';


--
-- Name: COLUMN student_profiles.cv_uploaded_at; Type: COMMENT; Schema: chat; Owner: -
--

COMMENT ON COLUMN chat.student_profiles.cv_uploaded_at IS 'Thời điểm tải CV hiện tại lên';


--
-- Name: support_messages; Type: TABLE; Schema: chat; Owner: -
--

CREATE TABLE chat.support_messages (
    id bigint NOT NULL,
    thread_id bigint NOT NULL,
    sender_id bigint,
    from_admin boolean NOT NULL,
    content character varying(2000) NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_support_messages_content CHECK ((length(btrim((content)::text)) > 0))
);


--
-- Name: TABLE support_messages; Type: COMMENT; Schema: chat; Owner: -
--

COMMENT ON TABLE chat.support_messages IS 'Tin nhắn giữa người dùng và quản trị viên';


--
-- Name: COLUMN support_messages.sender_id; Type: COMMENT; Schema: chat; Owner: -
--

COMMENT ON COLUMN chat.support_messages.sender_id IS 'Tài khoản gửi (để biết quản trị viên nào trả lời)';


--
-- Name: COLUMN support_messages.from_admin; Type: COMMENT; Schema: chat; Owner: -
--

COMMENT ON COLUMN chat.support_messages.from_admin IS 'true: quản trị viên gửi; false: người dùng gửi';


--
-- Name: support_messages_id_seq; Type: SEQUENCE; Schema: chat; Owner: -
--

ALTER TABLE chat.support_messages ALTER COLUMN id ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME chat.support_messages_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: support_threads; Type: TABLE; Schema: chat; Owner: -
--

CREATE TABLE chat.support_threads (
    id bigint NOT NULL,
    user_id bigint NOT NULL,
    user_last_read_id bigint DEFAULT 0 NOT NULL,
    admin_last_read_id bigint DEFAULT 0 NOT NULL,
    last_message_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: TABLE support_threads; Type: COMMENT; Schema: chat; Owner: -
--

COMMENT ON TABLE chat.support_threads IS 'Cuộc trò chuyện giữa một người dùng và quản trị viên (hộp thư chung)';


--
-- Name: support_threads_id_seq; Type: SEQUENCE; Schema: chat; Owner: -
--

ALTER TABLE chat.support_threads ALTER COLUMN id ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME chat.support_threads_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: users; Type: TABLE; Schema: chat; Owner: -
--

CREATE TABLE chat.users (
    id bigint NOT NULL,
    email character varying(255) NOT NULL,
    role chat.user_role NOT NULL,
    status chat.user_status DEFAULT 'unverified'::chat.user_status NOT NULL,
    email_verified_at timestamp with time zone,
    last_login_at timestamp with time zone,
    locked_at timestamp with time zone,
    locked_by bigint,
    lock_reason character varying(500),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    chat_locked_at timestamp with time zone,
    chat_locked_by bigint,
    chat_lock_reason character varying(500),
    CONSTRAINT chk_users_email_lower CHECK (((email)::text = lower((email)::text)))
);


--
-- Name: TABLE users; Type: COMMENT; Schema: chat; Owner: -
--

COMMENT ON TABLE chat.users IS 'Tài khoản người dùng';


--
-- Name: COLUMN users.status; Type: COMMENT; Schema: chat; Owner: -
--

COMMENT ON COLUMN chat.users.status IS 'unverified: chưa xác thực email; locked: bị quản trị viên khóa';


--
-- Name: COLUMN users.locked_by; Type: COMMENT; Schema: chat; Owner: -
--

COMMENT ON COLUMN chat.users.locked_by IS 'Quản trị viên thực hiện khóa';


--
-- Name: COLUMN users.chat_locked_at; Type: COMMENT; Schema: chat; Owner: -
--

COMMENT ON COLUMN chat.users.chat_locked_at IS 'Thời điểm bị khóa nhắn tin với quản trị viên (NULL = không bị khóa)';


--
-- Name: COLUMN users.chat_locked_by; Type: COMMENT; Schema: chat; Owner: -
--

COMMENT ON COLUMN chat.users.chat_locked_by IS 'Quản trị viên khóa tin nhắn';


--
-- Name: COLUMN users.chat_lock_reason; Type: COMMENT; Schema: chat; Owner: -
--

COMMENT ON COLUMN chat.users.chat_lock_reason IS 'Lý do khóa tin nhắn';


--
-- Name: users_id_seq; Type: SEQUENCE; Schema: chat; Owner: -
--

ALTER TABLE chat.users ALTER COLUMN id ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME chat.users_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: admin_profiles; Type: TABLE; Schema: identity; Owner: -
--

CREATE TABLE identity.admin_profiles (
    user_id bigint NOT NULL,
    role identity.user_role DEFAULT 'admin'::identity.user_role NOT NULL,
    full_name character varying(100) NOT NULL,
    phone character varying(20),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_admin_role CHECK ((role = 'admin'::identity.user_role))
);


--
-- Name: TABLE admin_profiles; Type: COMMENT; Schema: identity; Owner: -
--

COMMENT ON TABLE identity.admin_profiles IS 'Hồ sơ quản trị viên';


--
-- Name: cities; Type: TABLE; Schema: identity; Owner: -
--

CREATE TABLE identity.cities (
    id integer NOT NULL,
    name character varying(100) NOT NULL,
    sort_order smallint DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: TABLE cities; Type: COMMENT; Schema: identity; Owner: -
--

COMMENT ON TABLE identity.cities IS 'Danh mục thành phố / tỉnh dùng cho tin tuyển dụng, tin tìm việc, hồ sơ';


--
-- Name: COLUMN cities.sort_order; Type: COMMENT; Schema: identity; Owner: -
--

COMMENT ON COLUMN identity.cities.sort_order IS 'Thứ tự hiển thị trong ô chọn';


--
-- Name: cities_id_seq; Type: SEQUENCE; Schema: identity; Owner: -
--

ALTER TABLE identity.cities ALTER COLUMN id ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME identity.cities_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: companies; Type: TABLE; Schema: identity; Owner: -
--

CREATE TABLE identity.companies (
    user_id bigint NOT NULL,
    role identity.user_role DEFAULT 'employer'::identity.user_role NOT NULL,
    company_name character varying(200) NOT NULL,
    tax_code character varying(20),
    industry character varying(100),
    company_size identity.company_size,
    contact_name character varying(100),
    phone character varying(20),
    website character varying(255),
    address character varying(255),
    city character varying(100),
    description text,
    logo_url character varying(500),
    verification_status identity.verification_status DEFAULT 'pending'::identity.verification_status NOT NULL,
    verified_at timestamp with time zone,
    verified_by bigint,
    reject_reason character varying(500),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    contact_email character varying(255),
    CONSTRAINT chk_company_rejected CHECK (((verification_status <> 'rejected'::identity.verification_status) OR (reject_reason IS NOT NULL))),
    CONSTRAINT chk_company_role CHECK ((role = 'employer'::identity.user_role)),
    CONSTRAINT chk_company_verified CHECK (((verification_status <> 'verified'::identity.verification_status) OR (verified_at IS NOT NULL)))
);


--
-- Name: TABLE companies; Type: COMMENT; Schema: identity; Owner: -
--

COMMENT ON TABLE identity.companies IS 'Hồ sơ nhà tuyển dụng';


--
-- Name: COLUMN companies.tax_code; Type: COMMENT; Schema: identity; Owner: -
--

COMMENT ON COLUMN identity.companies.tax_code IS 'Mã số thuế, dùng khi xác minh';


--
-- Name: COLUMN companies.contact_name; Type: COMMENT; Schema: identity; Owner: -
--

COMMENT ON COLUMN identity.companies.contact_name IS 'Người phụ trách tuyển dụng';


--
-- Name: COLUMN companies.verification_status; Type: COMMENT; Schema: identity; Owner: -
--

COMMENT ON COLUMN identity.companies.verification_status IS 'Quản trị viên xác minh trước khi được đăng tin';


--
-- Name: COLUMN companies.verified_by; Type: COMMENT; Schema: identity; Owner: -
--

COMMENT ON COLUMN identity.companies.verified_by IS 'Quản trị viên đã xác minh';


--
-- Name: COLUMN companies.contact_email; Type: COMMENT; Schema: identity; Owner: -
--

COMMENT ON COLUMN identity.companies.contact_email IS 'Email liên hệ tuyển dụng hiển thị công khai, có thể khác email đăng nhập';


--
-- Name: cv_drafts; Type: TABLE; Schema: identity; Owner: -
--

CREATE TABLE identity.cv_drafts (
    student_id bigint NOT NULL,
    template character varying(20) DEFAULT 'classic'::character varying NOT NULL,
    content jsonb NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT cv_drafts_template_check CHECK (((template)::text = ANY ((ARRAY['classic'::character varying, 'modern'::character varying, 'photo'::character varying])::text[])))
);


--
-- Name: email_otps; Type: TABLE; Schema: identity; Owner: -
--

CREATE TABLE identity.email_otps (
    id bigint NOT NULL,
    user_id bigint NOT NULL,
    purpose identity.otp_purpose NOT NULL,
    code_hash character varying(255) NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    attempts smallint DEFAULT 0 NOT NULL,
    used_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_otp_attempts CHECK (((attempts >= 0) AND (attempts <= 5))),
    CONSTRAINT chk_otp_expiry CHECK ((expires_at > created_at))
);


--
-- Name: TABLE email_otps; Type: COMMENT; Schema: identity; Owner: -
--

COMMENT ON TABLE identity.email_otps IS 'Mã OTP gửi qua email (xác thực email, đặt lại mật khẩu)';


--
-- Name: COLUMN email_otps.code_hash; Type: COMMENT; Schema: identity; Owner: -
--

COMMENT ON COLUMN identity.email_otps.code_hash IS 'Mã OTP đã băm bằng BCrypt, không lưu mã gốc';


--
-- Name: COLUMN email_otps.attempts; Type: COMMENT; Schema: identity; Owner: -
--

COMMENT ON COLUMN identity.email_otps.attempts IS 'Số lần nhập sai, tối đa 5 thì mã bị vô hiệu';


--
-- Name: COLUMN email_otps.used_at; Type: COMMENT; Schema: identity; Owner: -
--

COMMENT ON COLUMN identity.email_otps.used_at IS 'Thời điểm dùng mã; khác NULL nghĩa là mã đã dùng, không dùng lại được';


--
-- Name: email_otps_id_seq; Type: SEQUENCE; Schema: identity; Owner: -
--

ALTER TABLE identity.email_otps ALTER COLUMN id ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME identity.email_otps_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: refresh_tokens; Type: TABLE; Schema: identity; Owner: -
--

CREATE TABLE identity.refresh_tokens (
    id bigint NOT NULL,
    user_id bigint NOT NULL,
    token_hash character(64) NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    revoked_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_refresh_expiry CHECK ((expires_at > created_at))
);


--
-- Name: TABLE refresh_tokens; Type: COMMENT; Schema: identity; Owner: -
--

COMMENT ON TABLE identity.refresh_tokens IS 'Phiên đăng nhập (refresh token), mỗi thiết bị một dòng';


--
-- Name: COLUMN refresh_tokens.token_hash; Type: COMMENT; Schema: identity; Owner: -
--

COMMENT ON COLUMN identity.refresh_tokens.token_hash IS 'SHA-256 (dạng hex) của refresh token, không lưu token gốc';


--
-- Name: COLUMN refresh_tokens.revoked_at; Type: COMMENT; Schema: identity; Owner: -
--

COMMENT ON COLUMN identity.refresh_tokens.revoked_at IS 'Thời điểm thu hồi (đăng xuất, đổi token); khác NULL là không dùng được nữa';


--
-- Name: refresh_tokens_id_seq; Type: SEQUENCE; Schema: identity; Owner: -
--

ALTER TABLE identity.refresh_tokens ALTER COLUMN id ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME identity.refresh_tokens_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: skills; Type: TABLE; Schema: identity; Owner: -
--

CREATE TABLE identity.skills (
    id integer NOT NULL,
    name character varying(100) NOT NULL
);


--
-- Name: TABLE skills; Type: COMMENT; Schema: identity; Owner: -
--

COMMENT ON TABLE identity.skills IS 'Danh mục kỹ năng';


--
-- Name: skills_id_seq; Type: SEQUENCE; Schema: identity; Owner: -
--

ALTER TABLE identity.skills ALTER COLUMN id ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME identity.skills_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: student_availabilities; Type: TABLE; Schema: identity; Owner: -
--

CREATE TABLE identity.student_availabilities (
    student_id bigint NOT NULL,
    day_of_week smallint NOT NULL,
    shift identity.work_shift NOT NULL,
    CONSTRAINT chk_sa_day CHECK (((day_of_week >= 1) AND (day_of_week <= 7)))
);


--
-- Name: TABLE student_availabilities; Type: COMMENT; Schema: identity; Owner: -
--

COMMENT ON TABLE identity.student_availabilities IS 'Lịch rảnh của sinh viên';


--
-- Name: COLUMN student_availabilities.day_of_week; Type: COMMENT; Schema: identity; Owner: -
--

COMMENT ON COLUMN identity.student_availabilities.day_of_week IS '1 = Thứ Hai ... 7 = Chủ nhật';


--
-- Name: COLUMN student_availabilities.shift; Type: COMMENT; Schema: identity; Owner: -
--

COMMENT ON COLUMN identity.student_availabilities.shift IS 'morning: sáng, afternoon: chiều, evening: tối, night: đêm';


--
-- Name: student_profiles; Type: TABLE; Schema: identity; Owner: -
--

CREATE TABLE identity.student_profiles (
    user_id bigint NOT NULL,
    role identity.user_role DEFAULT 'student'::identity.user_role NOT NULL,
    full_name character varying(100) NOT NULL,
    phone character varying(20),
    date_of_birth date,
    gender identity.gender,
    school character varying(200),
    major character varying(150),
    study_year smallint,
    city character varying(100),
    bio text,
    avatar_url character varying(500),
    cv_url character varying(500),
    cv_file_name character varying(255),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    cv_uploaded_at timestamp with time zone,
    searchable boolean DEFAULT true NOT NULL,
    CONSTRAINT chk_student_role CHECK ((role = 'student'::identity.user_role)),
    CONSTRAINT chk_student_year CHECK (((study_year >= 1) AND (study_year <= 7)))
);


--
-- Name: TABLE student_profiles; Type: COMMENT; Schema: identity; Owner: -
--

COMMENT ON TABLE identity.student_profiles IS 'Hồ sơ sinh viên';


--
-- Name: COLUMN student_profiles.phone; Type: COMMENT; Schema: identity; Owner: -
--

COMMENT ON COLUMN identity.student_profiles.phone IS 'Chỉ để nhà tuyển dụng liên hệ, không dùng đăng nhập';


--
-- Name: COLUMN student_profiles.study_year; Type: COMMENT; Schema: identity; Owner: -
--

COMMENT ON COLUMN identity.student_profiles.study_year IS 'Sinh viên năm mấy';


--
-- Name: COLUMN student_profiles.cv_url; Type: COMMENT; Schema: identity; Owner: -
--

COMMENT ON COLUMN identity.student_profiles.cv_url IS 'Khóa file CV hiện tại trong kho lưu trữ';


--
-- Name: COLUMN student_profiles.cv_file_name; Type: COMMENT; Schema: identity; Owner: -
--

COMMENT ON COLUMN identity.student_profiles.cv_file_name IS 'Tên file gốc sinh viên tải lên, để hiển thị';


--
-- Name: COLUMN student_profiles.cv_uploaded_at; Type: COMMENT; Schema: identity; Owner: -
--

COMMENT ON COLUMN identity.student_profiles.cv_uploaded_at IS 'Thời điểm tải CV hiện tại lên';


--
-- Name: student_skills; Type: TABLE; Schema: identity; Owner: -
--

CREATE TABLE identity.student_skills (
    student_id bigint NOT NULL,
    skill_id integer NOT NULL
);


--
-- Name: TABLE student_skills; Type: COMMENT; Schema: identity; Owner: -
--

COMMENT ON TABLE identity.student_skills IS 'Kỹ năng của sinh viên';


--
-- Name: users; Type: TABLE; Schema: identity; Owner: -
--

CREATE TABLE identity.users (
    id bigint NOT NULL,
    email character varying(255) NOT NULL,
    password_hash character varying(255) NOT NULL,
    role identity.user_role NOT NULL,
    status identity.user_status DEFAULT 'unverified'::identity.user_status NOT NULL,
    email_verified_at timestamp with time zone,
    last_login_at timestamp with time zone,
    locked_at timestamp with time zone,
    locked_by bigint,
    lock_reason character varying(500),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    chat_locked_at timestamp with time zone,
    chat_locked_by bigint,
    chat_lock_reason character varying(500),
    avatar_key character varying(255),
    avatar_type character varying(30),
    default_avatar smallint,
    terms_accepted_at timestamp with time zone,
    terms_version character varying(20),
    CONSTRAINT chk_users_email_lower CHECK (((email)::text = lower((email)::text))),
    CONSTRAINT chk_users_locked CHECK (((status <> 'locked'::identity.user_status) OR (locked_at IS NOT NULL)))
);


--
-- Name: TABLE users; Type: COMMENT; Schema: identity; Owner: -
--

COMMENT ON TABLE identity.users IS 'Tài khoản người dùng';


--
-- Name: COLUMN users.password_hash; Type: COMMENT; Schema: identity; Owner: -
--

COMMENT ON COLUMN identity.users.password_hash IS 'Mật khẩu đã băm bằng bcrypt, không lưu mật khẩu gốc';


--
-- Name: COLUMN users.status; Type: COMMENT; Schema: identity; Owner: -
--

COMMENT ON COLUMN identity.users.status IS 'unverified: chưa xác thực email; locked: bị quản trị viên khóa';


--
-- Name: COLUMN users.locked_by; Type: COMMENT; Schema: identity; Owner: -
--

COMMENT ON COLUMN identity.users.locked_by IS 'Quản trị viên thực hiện khóa';


--
-- Name: COLUMN users.chat_locked_at; Type: COMMENT; Schema: identity; Owner: -
--

COMMENT ON COLUMN identity.users.chat_locked_at IS 'Thời điểm bị khóa nhắn tin với quản trị viên (NULL = không bị khóa)';


--
-- Name: COLUMN users.chat_locked_by; Type: COMMENT; Schema: identity; Owner: -
--

COMMENT ON COLUMN identity.users.chat_locked_by IS 'Quản trị viên khóa tin nhắn';


--
-- Name: COLUMN users.chat_lock_reason; Type: COMMENT; Schema: identity; Owner: -
--

COMMENT ON COLUMN identity.users.chat_lock_reason IS 'Lý do khóa tin nhắn';


--
-- Name: COLUMN users.avatar_key; Type: COMMENT; Schema: identity; Owner: -
--

COMMENT ON COLUMN identity.users.avatar_key IS 'Khóa file ảnh đại diện trong kho lưu file; NULL là dùng hình mặc định';


--
-- Name: users_id_seq; Type: SEQUENCE; Schema: identity; Owner: -
--

ALTER TABLE identity.users ALTER COLUMN id ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME identity.users_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: companies; Type: TABLE; Schema: moderation; Owner: -
--

CREATE TABLE moderation.companies (
    user_id bigint NOT NULL,
    company_name character varying(200) NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: feedbacks; Type: TABLE; Schema: moderation; Owner: -
--

CREATE TABLE moderation.feedbacks (
    id bigint NOT NULL,
    company_id bigint NOT NULL,
    kind character varying(20) NOT NULL,
    suggested_name character varying(100),
    content character varying(1000) NOT NULL,
    status character varying(20) DEFAULT 'pending'::character varying NOT NULL,
    admin_note character varying(500),
    handled_by bigint,
    handled_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_feedbacks_suggested_name CHECK ((((kind)::text = 'other'::text) OR (suggested_name IS NOT NULL))),
    CONSTRAINT feedbacks_kind_check CHECK (((kind)::text = ANY ((ARRAY['category'::character varying, 'city'::character varying, 'other'::character varying])::text[]))),
    CONSTRAINT feedbacks_status_check CHECK (((status)::text = ANY ((ARRAY['pending'::character varying, 'accepted'::character varying, 'declined'::character varying])::text[])))
);


--
-- Name: TABLE feedbacks; Type: COMMENT; Schema: moderation; Owner: -
--

COMMENT ON TABLE moderation.feedbacks IS 'Góp ý của nhà tuyển dụng gửi quản trị viên, gồm đề xuất thêm ngành nghề mới';


--
-- Name: feedbacks_id_seq; Type: SEQUENCE; Schema: moderation; Owner: -
--

ALTER TABLE moderation.feedbacks ALTER COLUMN id ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME moderation.feedbacks_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: job_reports; Type: TABLE; Schema: moderation; Owner: -
--

CREATE TABLE moderation.job_reports (
    id bigint NOT NULL,
    job_id bigint NOT NULL,
    reporter_id bigint NOT NULL,
    reason character varying(1000) NOT NULL,
    status character varying(20) DEFAULT 'pending'::character varying NOT NULL,
    admin_note character varying(500),
    handled_by bigint,
    handled_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT job_reports_status_check CHECK (((status)::text = ANY ((ARRAY['pending'::character varying, 'resolved'::character varying, 'dismissed'::character varying])::text[])))
);


--
-- Name: TABLE job_reports; Type: COMMENT; Schema: moderation; Owner: -
--

COMMENT ON TABLE moderation.job_reports IS 'Báo xấu tin tuyển dụng do sinh viên gửi cho quản trị viên';


--
-- Name: job_reports_id_seq; Type: SEQUENCE; Schema: moderation; Owner: -
--

ALTER TABLE moderation.job_reports ALTER COLUMN id ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME moderation.job_reports_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: service_ratings; Type: TABLE; Schema: moderation; Owner: -
--

CREATE TABLE moderation.service_ratings (
    id bigint NOT NULL,
    user_id bigint NOT NULL,
    user_role character varying(20) NOT NULL,
    service character varying(30) NOT NULL,
    ref_key character varying(60) NOT NULL,
    rating smallint NOT NULL,
    comment character varying(1000),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_service_rating_comment CHECK (((rating > 2) OR ((comment IS NOT NULL) AND (length(btrim((comment)::text)) >= 10)))),
    CONSTRAINT chk_service_rating_role CHECK (((user_role)::text = ANY ((ARRAY['student'::character varying, 'employer'::character varying])::text[]))),
    CONSTRAINT chk_service_rating_value CHECK (((rating >= 1) AND (rating <= 5)))
);


--
-- Name: service_ratings_id_seq; Type: SEQUENCE; Schema: moderation; Owner: -
--

ALTER TABLE moderation.service_ratings ALTER COLUMN id ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME moderation.service_ratings_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: students; Type: TABLE; Schema: moderation; Owner: -
--

CREATE TABLE moderation.students (
    user_id bigint NOT NULL,
    full_name character varying(100) NOT NULL,
    email character varying(255),
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: email_settings; Type: TABLE; Schema: notification; Owner: -
--

CREATE TABLE notification.email_settings (
    user_id bigint NOT NULL,
    enabled boolean NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: TABLE email_settings; Type: COMMENT; Schema: notification; Owner: -
--

COMMENT ON TABLE notification.email_settings IS 'Người dùng có nhận email khi có thông báo quan trọng hay không (mặc định là có)';


--
-- Name: notifications; Type: TABLE; Schema: notification; Owner: -
--

CREATE TABLE notification.notifications (
    id bigint NOT NULL,
    user_id bigint NOT NULL,
    type character varying(40) NOT NULL,
    title character varying(200) NOT NULL,
    body character varying(500),
    link character varying(255),
    read_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: TABLE notifications; Type: COMMENT; Schema: notification; Owner: -
--

COMMENT ON TABLE notification.notifications IS 'Thông báo gửi tới người dùng';


--
-- Name: COLUMN notifications.type; Type: COMMENT; Schema: notification; Owner: -
--

COMMENT ON COLUMN notification.notifications.type IS 'Loại thông báo, ví dụ application_accepted, job_approved, new_application';


--
-- Name: COLUMN notifications.link; Type: COMMENT; Schema: notification; Owner: -
--

COMMENT ON COLUMN notification.notifications.link IS 'Trang trên web mở khi bấm vào thông báo, ví dụ /student/applications';


--
-- Name: notifications_id_seq; Type: SEQUENCE; Schema: notification; Owner: -
--

ALTER TABLE notification.notifications ALTER COLUMN id ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME notification.notifications_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: users; Type: TABLE; Schema: notification; Owner: -
--

CREATE TABLE notification.users (
    id bigint NOT NULL,
    email character varying(255) NOT NULL,
    role character varying(20) NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT users_role_check CHECK (((role)::text = ANY ((ARRAY['student'::character varying, 'employer'::character varying, 'admin'::character varying])::text[])))
);


--
-- Name: payments; Type: TABLE; Schema: payment; Owner: -
--

CREATE TABLE payment.payments (
    id bigint NOT NULL,
    job_id bigint,
    company_id bigint NOT NULL,
    tier character varying(20),
    amount integer NOT NULL,
    order_code bigint NOT NULL,
    status character varying(20) DEFAULT 'pending'::character varying NOT NULL,
    description character varying(50) NOT NULL,
    payment_link_id character varying(100),
    checkout_url text,
    qr_code text,
    account_name character varying(200),
    account_number character varying(50),
    expires_at timestamp with time zone NOT NULL,
    paid_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    job_title character varying(200) NOT NULL,
    company_name character varying(200) NOT NULL,
    kind character varying(20) DEFAULT 'job_fee'::character varying NOT NULL,
    CONSTRAINT chk_payments_job_fee CHECK ((((kind)::text <> 'job_fee'::text) OR ((job_id IS NOT NULL) AND (tier IS NOT NULL)))),
    CONSTRAINT payments_amount_check CHECK ((amount > 0)),
    CONSTRAINT payments_kind_check CHECK (((kind)::text = ANY ((ARRAY['job_fee'::character varying, 'candidate_pass'::character varying])::text[]))),
    CONSTRAINT payments_status_check CHECK (((status)::text = ANY ((ARRAY['pending'::character varying, 'paid'::character varying, 'cancelled'::character varying, 'expired'::character varying])::text[]))),
    CONSTRAINT payments_tier_check CHECK (((tier)::text = ANY ((ARRAY['standard'::character varying, 'featured'::character varying, 'urgent'::character varying])::text[])))
);


--
-- Name: TABLE payments; Type: COMMENT; Schema: payment; Owner: -
--

COMMENT ON TABLE payment.payments IS 'Giao dịch thanh toán phí đăng tin, mỗi giao dịch gắn với một tin tuyển dụng';


--
-- Name: payments_id_seq; Type: SEQUENCE; Schema: payment; Owner: -
--

ALTER TABLE payment.payments ALTER COLUMN id ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME payment.payments_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: applications; Type: TABLE; Schema: recruitment; Owner: -
--

CREATE TABLE recruitment.applications (
    id bigint NOT NULL,
    job_id bigint NOT NULL,
    student_id bigint NOT NULL,
    message text,
    status recruitment.application_status DEFAULT 'pending'::recruitment.application_status NOT NULL,
    feedback text,
    reviewed_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    cv_file_key character varying(500),
    cv_file_name character varying(255),
    employer_done_at timestamp with time zone,
    viewed_at timestamp with time zone,
    stage character varying(20),
    stage_at timestamp with time zone,
    interview_invited_at timestamp with time zone,
    cancelled_at timestamp with time zone,
    cancel_reason character varying(200),
    CONSTRAINT chk_applications_stage CHECK (((stage)::text = ANY ((ARRAY['reviewed'::character varying, 'interviewed'::character varying])::text[])))
);


--
-- Name: TABLE applications; Type: COMMENT; Schema: recruitment; Owner: -
--

COMMENT ON TABLE recruitment.applications IS 'Đơn ứng tuyển';


--
-- Name: COLUMN applications.message; Type: COMMENT; Schema: recruitment; Owner: -
--

COMMENT ON COLUMN recruitment.applications.message IS 'Lời nhắn của sinh viên gửi nhà tuyển dụng';


--
-- Name: COLUMN applications.feedback; Type: COMMENT; Schema: recruitment; Owner: -
--

COMMENT ON COLUMN recruitment.applications.feedback IS 'Phản hồi của nhà tuyển dụng khi nhận / từ chối';


--
-- Name: COLUMN applications.cv_file_key; Type: COMMENT; Schema: recruitment; Owner: -
--

COMMENT ON COLUMN recruitment.applications.cv_file_key IS 'Khóa file CV đã gửi kèm lúc ứng tuyển (không đổi theo hồ sơ)';


--
-- Name: COLUMN applications.cv_file_name; Type: COMMENT; Schema: recruitment; Owner: -
--

COMMENT ON COLUMN recruitment.applications.cv_file_name IS 'Tên file CV đã gửi kèm';


--
-- Name: applications_id_seq; Type: SEQUENCE; Schema: recruitment; Owner: -
--

ALTER TABLE recruitment.applications ALTER COLUMN id ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME recruitment.applications_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: candidate_invites; Type: TABLE; Schema: recruitment; Owner: -
--

CREATE TABLE recruitment.candidate_invites (
    id bigint NOT NULL,
    company_id bigint NOT NULL,
    student_id bigint NOT NULL,
    job_id bigint NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: candidate_invites_id_seq; Type: SEQUENCE; Schema: recruitment; Owner: -
--

CREATE SEQUENCE recruitment.candidate_invites_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: candidate_invites_id_seq; Type: SEQUENCE OWNED BY; Schema: recruitment; Owner: -
--

ALTER SEQUENCE recruitment.candidate_invites_id_seq OWNED BY recruitment.candidate_invites.id;


--
-- Name: candidate_passes; Type: TABLE; Schema: recruitment; Owner: -
--

CREATE TABLE recruitment.candidate_passes (
    id bigint NOT NULL,
    company_id bigint NOT NULL,
    payment_id bigint NOT NULL,
    starts_at timestamp with time zone NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: candidate_passes_id_seq; Type: SEQUENCE; Schema: recruitment; Owner: -
--

CREATE SEQUENCE recruitment.candidate_passes_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: candidate_passes_id_seq; Type: SEQUENCE OWNED BY; Schema: recruitment; Owner: -
--

ALTER SEQUENCE recruitment.candidate_passes_id_seq OWNED BY recruitment.candidate_passes.id;


--
-- Name: candidate_picks; Type: TABLE; Schema: recruitment; Owner: -
--

CREATE TABLE recruitment.candidate_picks (
    id bigint NOT NULL,
    company_id bigint NOT NULL,
    student_id bigint NOT NULL,
    post_id bigint,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    employer_done_at timestamp with time zone
);


--
-- Name: TABLE candidate_picks; Type: COMMENT; Schema: recruitment; Owner: -
--

COMMENT ON TABLE recruitment.candidate_picks IS 'Ứng viên nhà tuyển dụng đã chốt từ tin tìm việc';


--
-- Name: COLUMN candidate_picks.post_id; Type: COMMENT; Schema: recruitment; Owner: -
--

COMMENT ON COLUMN recruitment.candidate_picks.post_id IS 'Tin tìm việc đã chốt (NULL nếu tin bị xóa)';


--
-- Name: candidate_picks_id_seq; Type: SEQUENCE; Schema: recruitment; Owner: -
--

ALTER TABLE recruitment.candidate_picks ALTER COLUMN id ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME recruitment.candidate_picks_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: candidate_views; Type: TABLE; Schema: recruitment; Owner: -
--

CREATE TABLE recruitment.candidate_views (
    company_id bigint NOT NULL,
    student_id bigint NOT NULL,
    first_at timestamp with time zone DEFAULT now() NOT NULL,
    viewed_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: categories; Type: TABLE; Schema: recruitment; Owner: -
--

CREATE TABLE recruitment.categories (
    id integer NOT NULL,
    name character varying(100) NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: TABLE categories; Type: COMMENT; Schema: recruitment; Owner: -
--

COMMENT ON TABLE recruitment.categories IS 'Danh mục ngành nghề';


--
-- Name: categories_id_seq; Type: SEQUENCE; Schema: recruitment; Owner: -
--

ALTER TABLE recruitment.categories ALTER COLUMN id ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME recruitment.categories_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: cities; Type: TABLE; Schema: recruitment; Owner: -
--

CREATE TABLE recruitment.cities (
    id integer NOT NULL,
    name character varying(100) NOT NULL,
    sort_order smallint DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: TABLE cities; Type: COMMENT; Schema: recruitment; Owner: -
--

COMMENT ON TABLE recruitment.cities IS 'Danh mục thành phố / tỉnh dùng cho tin tuyển dụng, tin tìm việc, hồ sơ';


--
-- Name: COLUMN cities.sort_order; Type: COMMENT; Schema: recruitment; Owner: -
--

COMMENT ON COLUMN recruitment.cities.sort_order IS 'Thứ tự hiển thị trong ô chọn';


--
-- Name: cities_id_seq; Type: SEQUENCE; Schema: recruitment; Owner: -
--

ALTER TABLE recruitment.cities ALTER COLUMN id ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME recruitment.cities_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: companies; Type: TABLE; Schema: recruitment; Owner: -
--

CREATE TABLE recruitment.companies (
    user_id bigint NOT NULL,
    role recruitment.user_role DEFAULT 'employer'::recruitment.user_role NOT NULL,
    company_name character varying(200) NOT NULL,
    tax_code character varying(20),
    industry character varying(100),
    company_size recruitment.company_size,
    contact_name character varying(100),
    phone character varying(20),
    website character varying(255),
    address character varying(255),
    city character varying(100),
    description text,
    logo_url character varying(500),
    verification_status recruitment.verification_status DEFAULT 'pending'::recruitment.verification_status NOT NULL,
    verified_at timestamp with time zone,
    verified_by bigint,
    reject_reason character varying(500),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    contact_email character varying(255),
    email character varying(255),
    CONSTRAINT chk_company_role CHECK ((role = 'employer'::recruitment.user_role))
);


--
-- Name: TABLE companies; Type: COMMENT; Schema: recruitment; Owner: -
--

COMMENT ON TABLE recruitment.companies IS 'Hồ sơ nhà tuyển dụng';


--
-- Name: COLUMN companies.tax_code; Type: COMMENT; Schema: recruitment; Owner: -
--

COMMENT ON COLUMN recruitment.companies.tax_code IS 'Mã số thuế, dùng khi xác minh';


--
-- Name: COLUMN companies.contact_name; Type: COMMENT; Schema: recruitment; Owner: -
--

COMMENT ON COLUMN recruitment.companies.contact_name IS 'Người phụ trách tuyển dụng';


--
-- Name: COLUMN companies.verification_status; Type: COMMENT; Schema: recruitment; Owner: -
--

COMMENT ON COLUMN recruitment.companies.verification_status IS 'Quản trị viên xác minh trước khi được đăng tin';


--
-- Name: COLUMN companies.verified_by; Type: COMMENT; Schema: recruitment; Owner: -
--

COMMENT ON COLUMN recruitment.companies.verified_by IS 'Quản trị viên đã xác minh';


--
-- Name: COLUMN companies.contact_email; Type: COMMENT; Schema: recruitment; Owner: -
--

COMMENT ON COLUMN recruitment.companies.contact_email IS 'Email liên hệ tuyển dụng hiển thị công khai, có thể khác email đăng nhập';


--
-- Name: job_embeddings; Type: TABLE; Schema: recruitment; Owner: -
--

CREATE TABLE recruitment.job_embeddings (
    job_id bigint NOT NULL,
    model character varying(60) NOT NULL,
    text_hash character(64) NOT NULL,
    vector real[] NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: job_interactions; Type: TABLE; Schema: recruitment; Owner: -
--

CREATE TABLE recruitment.job_interactions (
    student_id bigint NOT NULL,
    job_id bigint NOT NULL,
    kind character varying(20) NOT NULL,
    times integer DEFAULT 1 NOT NULL,
    first_at timestamp with time zone DEFAULT now() NOT NULL,
    last_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT job_interactions_kind_check CHECK (((kind)::text = ANY ((ARRAY['view'::character varying, 'dismiss'::character varying, 'rec_shown'::character varying, 'rec_click'::character varying])::text[])))
);


--
-- Name: job_preferences; Type: TABLE; Schema: recruitment; Owner: -
--

CREATE TABLE recruitment.job_preferences (
    student_id bigint NOT NULL,
    shifts character varying(50),
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: job_shifts; Type: TABLE; Schema: recruitment; Owner: -
--

CREATE TABLE recruitment.job_shifts (
    job_id bigint NOT NULL,
    shift recruitment.job_shift NOT NULL
);


--
-- Name: TABLE job_shifts; Type: COMMENT; Schema: recruitment; Owner: -
--

COMMENT ON TABLE recruitment.job_shifts IS 'Ca làm việc của tin tuyển dụng';


--
-- Name: jobs; Type: TABLE; Schema: recruitment; Owner: -
--

CREATE TABLE recruitment.jobs (
    id bigint NOT NULL,
    company_id bigint NOT NULL,
    category_id integer NOT NULL,
    title character varying(200) NOT NULL,
    description text NOT NULL,
    requirements text,
    benefits text,
    city character varying(100) NOT NULL,
    address character varying(255) NOT NULL,
    salary_min integer NOT NULL,
    salary_max integer NOT NULL,
    salary_unit recruitment.salary_unit NOT NULL,
    slots smallint NOT NULL,
    deadline date NOT NULL,
    status recruitment.job_status DEFAULT 'pending'::recruitment.job_status NOT NULL,
    reject_reason character varying(500),
    reviewed_by bigint,
    reviewed_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    latitude numeric(9,6),
    longitude numeric(9,6),
    employment_type recruitment.employment_type DEFAULT 'part_time'::recruitment.employment_type NOT NULL,
    tier recruitment.job_tier DEFAULT 'standard'::recruitment.job_tier NOT NULL,
    free_post boolean DEFAULT false NOT NULL,
    paid_at timestamp with time zone,
    cv_required boolean DEFAULT false NOT NULL,
    view_count integer DEFAULT 0 NOT NULL,
    previous_version text,
    image_keys character varying(1000),
    target_majors character varying(300),
    CONSTRAINT chk_jobs_location CHECK ((((latitude IS NULL) AND (longitude IS NULL)) OR ((latitude >= ('-90'::integer)::numeric) AND (latitude <= (90)::numeric) AND ((longitude >= ('-180'::integer)::numeric) AND (longitude <= (180)::numeric))))),
    CONSTRAINT chk_jobs_rejected CHECK (((status <> 'rejected'::recruitment.job_status) OR (reject_reason IS NOT NULL))),
    CONSTRAINT chk_jobs_salary CHECK (((salary_min > 0) AND (salary_max >= salary_min))),
    CONSTRAINT chk_jobs_slots CHECK (((slots >= 1) AND (slots <= 500)))
);


--
-- Name: TABLE jobs; Type: COMMENT; Schema: recruitment; Owner: -
--

COMMENT ON TABLE recruitment.jobs IS 'Tin tuyển dụng';


--
-- Name: COLUMN jobs.requirements; Type: COMMENT; Schema: recruitment; Owner: -
--

COMMENT ON COLUMN recruitment.jobs.requirements IS 'Yêu cầu, mỗi dòng một ý';


--
-- Name: COLUMN jobs.benefits; Type: COMMENT; Schema: recruitment; Owner: -
--

COMMENT ON COLUMN recruitment.jobs.benefits IS 'Quyền lợi, mỗi dòng một ý';


--
-- Name: COLUMN jobs.salary_unit; Type: COMMENT; Schema: recruitment; Owner: -
--

COMMENT ON COLUMN recruitment.jobs.salary_unit IS 'hour: theo giờ, shift: theo ca, month: theo tháng';


--
-- Name: COLUMN jobs.slots; Type: COMMENT; Schema: recruitment; Owner: -
--

COMMENT ON COLUMN recruitment.jobs.slots IS 'Số người cần tuyển; không được nhận quá số này';


--
-- Name: COLUMN jobs.reviewed_by; Type: COMMENT; Schema: recruitment; Owner: -
--

COMMENT ON COLUMN recruitment.jobs.reviewed_by IS 'Quản trị viên duyệt / từ chối tin';


--
-- Name: COLUMN jobs.latitude; Type: COMMENT; Schema: recruitment; Owner: -
--

COMMENT ON COLUMN recruitment.jobs.latitude IS 'Vĩ độ nơi làm việc (nhà tuyển dụng ghim trên bản đồ)';


--
-- Name: COLUMN jobs.longitude; Type: COMMENT; Schema: recruitment; Owner: -
--

COMMENT ON COLUMN recruitment.jobs.longitude IS 'Kinh độ nơi làm việc';


--
-- Name: COLUMN jobs.employment_type; Type: COMMENT; Schema: recruitment; Owner: -
--

COMMENT ON COLUMN recruitment.jobs.employment_type IS 'Hình thức làm việc: part_time = bán thời gian, seasonal = thời vụ';


--
-- Name: COLUMN jobs.tier; Type: COMMENT; Schema: recruitment; Owner: -
--

COMMENT ON COLUMN recruitment.jobs.tier IS 'Loại tin: standard = thường, featured = nổi bật, urgent = tuyển gấp';


--
-- Name: COLUMN jobs.cv_required; Type: COMMENT; Schema: recruitment; Owner: -
--

COMMENT ON COLUMN recruitment.jobs.cv_required IS 'true: ứng viên phải có file CV mới ứng tuyển được; false: việc không cần CV';


--
-- Name: COLUMN jobs.view_count; Type: COMMENT; Schema: recruitment; Owner: -
--

COMMENT ON COLUMN recruitment.jobs.view_count IS 'Số lượt xem trang chi tiết tin (đã lọc xem lại trong 30 phút)';


--
-- Name: jobs_id_seq; Type: SEQUENCE; Schema: recruitment; Owner: -
--

ALTER TABLE recruitment.jobs ALTER COLUMN id ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME recruitment.jobs_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: saved_jobs; Type: TABLE; Schema: recruitment; Owner: -
--

CREATE TABLE recruitment.saved_jobs (
    student_id bigint NOT NULL,
    job_id bigint NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: TABLE saved_jobs; Type: COMMENT; Schema: recruitment; Owner: -
--

COMMENT ON TABLE recruitment.saved_jobs IS 'Việc làm sinh viên đã lưu';


--
-- Name: skills; Type: TABLE; Schema: recruitment; Owner: -
--

CREATE TABLE recruitment.skills (
    id integer NOT NULL,
    name character varying(100) NOT NULL
);


--
-- Name: TABLE skills; Type: COMMENT; Schema: recruitment; Owner: -
--

COMMENT ON TABLE recruitment.skills IS 'Danh mục kỹ năng';


--
-- Name: skills_id_seq; Type: SEQUENCE; Schema: recruitment; Owner: -
--

ALTER TABLE recruitment.skills ALTER COLUMN id ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME recruitment.skills_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: student_availabilities; Type: TABLE; Schema: recruitment; Owner: -
--

CREATE TABLE recruitment.student_availabilities (
    student_id bigint NOT NULL,
    day_of_week smallint NOT NULL,
    shift recruitment.work_shift NOT NULL,
    CONSTRAINT chk_sa_day CHECK (((day_of_week >= 1) AND (day_of_week <= 7)))
);


--
-- Name: TABLE student_availabilities; Type: COMMENT; Schema: recruitment; Owner: -
--

COMMENT ON TABLE recruitment.student_availabilities IS 'Lịch rảnh của sinh viên';


--
-- Name: COLUMN student_availabilities.day_of_week; Type: COMMENT; Schema: recruitment; Owner: -
--

COMMENT ON COLUMN recruitment.student_availabilities.day_of_week IS '1 = Thứ Hai ... 7 = Chủ nhật';


--
-- Name: COLUMN student_availabilities.shift; Type: COMMENT; Schema: recruitment; Owner: -
--

COMMENT ON COLUMN recruitment.student_availabilities.shift IS 'morning: sáng, afternoon: chiều, evening: tối, night: đêm';


--
-- Name: student_embeddings; Type: TABLE; Schema: recruitment; Owner: -
--

CREATE TABLE recruitment.student_embeddings (
    student_id bigint NOT NULL,
    model character varying(60) NOT NULL,
    text_hash character(64) NOT NULL,
    vector real[] NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: student_post_shifts; Type: TABLE; Schema: recruitment; Owner: -
--

CREATE TABLE recruitment.student_post_shifts (
    post_id bigint NOT NULL,
    shift recruitment.job_shift NOT NULL
);


--
-- Name: TABLE student_post_shifts; Type: COMMENT; Schema: recruitment; Owner: -
--

COMMENT ON TABLE recruitment.student_post_shifts IS 'Ca có thể làm của tin tìm việc';


--
-- Name: student_posts; Type: TABLE; Schema: recruitment; Owner: -
--

CREATE TABLE recruitment.student_posts (
    id bigint NOT NULL,
    student_id bigint NOT NULL,
    category_id integer NOT NULL,
    title character varying(200) NOT NULL,
    description text NOT NULL,
    city character varying(100) NOT NULL,
    expected_salary integer,
    salary_unit recruitment.salary_unit,
    cv_file_key character varying(500),
    cv_file_name character varying(255),
    status recruitment.job_status DEFAULT 'pending'::recruitment.job_status NOT NULL,
    reject_reason character varying(500),
    reviewed_by bigint,
    reviewed_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_posts_rejected CHECK (((status <> 'rejected'::recruitment.job_status) OR (reject_reason IS NOT NULL))),
    CONSTRAINT chk_posts_salary CHECK ((((expected_salary IS NULL) AND (salary_unit IS NULL)) OR ((expected_salary > 0) AND (salary_unit IS NOT NULL))))
);


--
-- Name: TABLE student_posts; Type: COMMENT; Schema: recruitment; Owner: -
--

COMMENT ON TABLE recruitment.student_posts IS 'Tin tìm việc của sinh viên';


--
-- Name: COLUMN student_posts.cv_file_key; Type: COMMENT; Schema: recruitment; Owner: -
--

COMMENT ON COLUMN recruitment.student_posts.cv_file_key IS 'Bản chụp CV lúc đăng tin (không đổi khi sinh viên đổi CV trong hồ sơ)';


--
-- Name: student_posts_id_seq; Type: SEQUENCE; Schema: recruitment; Owner: -
--

ALTER TABLE recruitment.student_posts ALTER COLUMN id ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME recruitment.student_posts_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: student_profiles; Type: TABLE; Schema: recruitment; Owner: -
--

CREATE TABLE recruitment.student_profiles (
    user_id bigint NOT NULL,
    role recruitment.user_role DEFAULT 'student'::recruitment.user_role NOT NULL,
    full_name character varying(100) NOT NULL,
    phone character varying(20),
    date_of_birth date,
    gender recruitment.gender,
    school character varying(200),
    major character varying(150),
    study_year smallint,
    city character varying(100),
    bio text,
    avatar_url character varying(500),
    cv_url character varying(500),
    cv_file_name character varying(255),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    cv_uploaded_at timestamp with time zone,
    email character varying(255),
    searchable boolean DEFAULT false NOT NULL,
    CONSTRAINT chk_student_role CHECK ((role = 'student'::recruitment.user_role)),
    CONSTRAINT chk_student_year CHECK (((study_year >= 1) AND (study_year <= 7)))
);


--
-- Name: TABLE student_profiles; Type: COMMENT; Schema: recruitment; Owner: -
--

COMMENT ON TABLE recruitment.student_profiles IS 'Hồ sơ sinh viên';


--
-- Name: COLUMN student_profiles.phone; Type: COMMENT; Schema: recruitment; Owner: -
--

COMMENT ON COLUMN recruitment.student_profiles.phone IS 'Chỉ để nhà tuyển dụng liên hệ, không dùng đăng nhập';


--
-- Name: COLUMN student_profiles.study_year; Type: COMMENT; Schema: recruitment; Owner: -
--

COMMENT ON COLUMN recruitment.student_profiles.study_year IS 'Sinh viên năm mấy';


--
-- Name: COLUMN student_profiles.cv_url; Type: COMMENT; Schema: recruitment; Owner: -
--

COMMENT ON COLUMN recruitment.student_profiles.cv_url IS 'Khóa file CV hiện tại trong kho lưu trữ';


--
-- Name: COLUMN student_profiles.cv_file_name; Type: COMMENT; Schema: recruitment; Owner: -
--

COMMENT ON COLUMN recruitment.student_profiles.cv_file_name IS 'Tên file gốc sinh viên tải lên, để hiển thị';


--
-- Name: COLUMN student_profiles.cv_uploaded_at; Type: COMMENT; Schema: recruitment; Owner: -
--

COMMENT ON COLUMN recruitment.student_profiles.cv_uploaded_at IS 'Thời điểm tải CV hiện tại lên';


--
-- Name: student_skills; Type: TABLE; Schema: recruitment; Owner: -
--

CREATE TABLE recruitment.student_skills (
    student_id bigint NOT NULL,
    skill_id integer NOT NULL
);


--
-- Name: TABLE student_skills; Type: COMMENT; Schema: recruitment; Owner: -
--

COMMENT ON TABLE recruitment.student_skills IS 'Kỹ năng của sinh viên';


--
-- Name: companies; Type: TABLE; Schema: review; Owner: -
--

CREATE TABLE review.companies (
    user_id bigint NOT NULL,
    company_name character varying(200) NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: reviews; Type: TABLE; Schema: review; Owner: -
--

CREATE TABLE review.reviews (
    id bigint NOT NULL,
    direction character varying(20) NOT NULL,
    company_id bigint NOT NULL,
    student_id bigint NOT NULL,
    application_id bigint,
    pick_id bigint,
    rating smallint NOT NULL,
    comment character varying(1000),
    hidden boolean DEFAULT false NOT NULL,
    hidden_reason character varying(500),
    hidden_by bigint,
    hidden_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    report_reason character varying(1000),
    reported_at timestamp with time zone,
    report_kept_at timestamp with time zone,
    report_note character varying(500),
    report_images character varying(700),
    work_id bigint NOT NULL,
    criterion1 smallint,
    criterion2 smallint,
    reply character varying(500),
    replied_at timestamp with time zone,
    evidence_images character varying(700),
    CONSTRAINT chk_reviews_criteria CHECK ((((criterion1 IS NULL) OR ((criterion1 >= 1) AND (criterion1 <= 5))) AND ((criterion2 IS NULL) OR ((criterion2 >= 1) AND (criterion2 <= 5))))),
    CONSTRAINT chk_reviews_one_source CHECK (((application_id IS NULL) <> (pick_id IS NULL))),
    CONSTRAINT reviews_direction_check CHECK (((direction)::text = ANY ((ARRAY['to_student'::character varying, 'to_employer'::character varying])::text[]))),
    CONSTRAINT reviews_rating_check CHECK (((rating >= 1) AND (rating <= 5)))
);


--
-- Name: TABLE reviews; Type: COMMENT; Schema: review; Owner: -
--

COMMENT ON TABLE review.reviews IS 'Đánh giá sau khi làm việc giữa nhà tuyển dụng và sinh viên (hai chiều)';


--
-- Name: reviews_id_seq; Type: SEQUENCE; Schema: review; Owner: -
--

ALTER TABLE review.reviews ALTER COLUMN id ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME review.reviews_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: students; Type: TABLE; Schema: review; Owner: -
--

CREATE TABLE review.students (
    user_id bigint NOT NULL,
    full_name character varying(100) NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: works; Type: TABLE; Schema: review; Owner: -
--

CREATE TABLE review.works (
    id bigint NOT NULL,
    kind character varying(20) NOT NULL,
    source_id bigint NOT NULL,
    company_id bigint NOT NULL,
    student_id bigint NOT NULL,
    context character varying(300) NOT NULL,
    since timestamp with time zone NOT NULL,
    employer_done_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    student_done_at timestamp with time zone,
    disputed_at timestamp with time zone,
    dispute_note character varying(500),
    dispute_resolved_at timestamp with time zone,
    dispute_resolved_by bigint,
    dispute_result character varying(20),
    dispute_admin_note character varying(500),
    CONSTRAINT chk_works_dispute_result CHECK (((dispute_result IS NULL) OR ((dispute_result)::text = ANY ((ARRAY['worked'::character varying, 'not_worked'::character varying])::text[])))),
    CONSTRAINT works_kind_check CHECK (((kind)::text = ANY ((ARRAY['application'::character varying, 'pick'::character varying])::text[])))
);


--
-- Name: works_id_seq; Type: SEQUENCE; Schema: review; Owner: -
--

ALTER TABLE review.works ALTER COLUMN id ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME review.works_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: candidate_invites id; Type: DEFAULT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.candidate_invites ALTER COLUMN id SET DEFAULT nextval('recruitment.candidate_invites_id_seq'::regclass);


--
-- Name: candidate_passes id; Type: DEFAULT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.candidate_passes ALTER COLUMN id SET DEFAULT nextval('recruitment.candidate_passes_id_seq'::regclass);


--
-- Name: admin_profiles admin_profiles_pkey; Type: CONSTRAINT; Schema: chat; Owner: -
--

ALTER TABLE ONLY chat.admin_profiles
    ADD CONSTRAINT admin_profiles_pkey PRIMARY KEY (user_id);


--
-- Name: companies companies_pkey; Type: CONSTRAINT; Schema: chat; Owner: -
--

ALTER TABLE ONLY chat.companies
    ADD CONSTRAINT companies_pkey PRIMARY KEY (user_id);


--
-- Name: conversations conversations_pkey; Type: CONSTRAINT; Schema: chat; Owner: -
--

ALTER TABLE ONLY chat.conversations
    ADD CONSTRAINT conversations_pkey PRIMARY KEY (id);


--
-- Name: messages messages_pkey; Type: CONSTRAINT; Schema: chat; Owner: -
--

ALTER TABLE ONLY chat.messages
    ADD CONSTRAINT messages_pkey PRIMARY KEY (id);


--
-- Name: student_profiles student_profiles_pkey; Type: CONSTRAINT; Schema: chat; Owner: -
--

ALTER TABLE ONLY chat.student_profiles
    ADD CONSTRAINT student_profiles_pkey PRIMARY KEY (user_id);


--
-- Name: support_messages support_messages_pkey; Type: CONSTRAINT; Schema: chat; Owner: -
--

ALTER TABLE ONLY chat.support_messages
    ADD CONSTRAINT support_messages_pkey PRIMARY KEY (id);


--
-- Name: support_threads support_threads_pkey; Type: CONSTRAINT; Schema: chat; Owner: -
--

ALTER TABLE ONLY chat.support_threads
    ADD CONSTRAINT support_threads_pkey PRIMARY KEY (id);


--
-- Name: companies uq_companies_tax_code; Type: CONSTRAINT; Schema: chat; Owner: -
--

ALTER TABLE ONLY chat.companies
    ADD CONSTRAINT uq_companies_tax_code UNIQUE (tax_code);


--
-- Name: conversations uq_conversations_pair; Type: CONSTRAINT; Schema: chat; Owner: -
--

ALTER TABLE ONLY chat.conversations
    ADD CONSTRAINT uq_conversations_pair UNIQUE (student_id, company_id);


--
-- Name: support_threads uq_support_threads_user; Type: CONSTRAINT; Schema: chat; Owner: -
--

ALTER TABLE ONLY chat.support_threads
    ADD CONSTRAINT uq_support_threads_user UNIQUE (user_id);


--
-- Name: users uq_users_email; Type: CONSTRAINT; Schema: chat; Owner: -
--

ALTER TABLE ONLY chat.users
    ADD CONSTRAINT uq_users_email UNIQUE (email);


--
-- Name: users uq_users_id_role; Type: CONSTRAINT; Schema: chat; Owner: -
--

ALTER TABLE ONLY chat.users
    ADD CONSTRAINT uq_users_id_role UNIQUE (id, role);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: chat; Owner: -
--

ALTER TABLE ONLY chat.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: admin_profiles admin_profiles_pkey; Type: CONSTRAINT; Schema: identity; Owner: -
--

ALTER TABLE ONLY identity.admin_profiles
    ADD CONSTRAINT admin_profiles_pkey PRIMARY KEY (user_id);


--
-- Name: cities cities_pkey; Type: CONSTRAINT; Schema: identity; Owner: -
--

ALTER TABLE ONLY identity.cities
    ADD CONSTRAINT cities_pkey PRIMARY KEY (id);


--
-- Name: companies companies_pkey; Type: CONSTRAINT; Schema: identity; Owner: -
--

ALTER TABLE ONLY identity.companies
    ADD CONSTRAINT companies_pkey PRIMARY KEY (user_id);


--
-- Name: cv_drafts cv_drafts_pkey; Type: CONSTRAINT; Schema: identity; Owner: -
--

ALTER TABLE ONLY identity.cv_drafts
    ADD CONSTRAINT cv_drafts_pkey PRIMARY KEY (student_id);


--
-- Name: email_otps email_otps_pkey; Type: CONSTRAINT; Schema: identity; Owner: -
--

ALTER TABLE ONLY identity.email_otps
    ADD CONSTRAINT email_otps_pkey PRIMARY KEY (id);


--
-- Name: refresh_tokens refresh_tokens_pkey; Type: CONSTRAINT; Schema: identity; Owner: -
--

ALTER TABLE ONLY identity.refresh_tokens
    ADD CONSTRAINT refresh_tokens_pkey PRIMARY KEY (id);


--
-- Name: skills skills_pkey; Type: CONSTRAINT; Schema: identity; Owner: -
--

ALTER TABLE ONLY identity.skills
    ADD CONSTRAINT skills_pkey PRIMARY KEY (id);


--
-- Name: student_availabilities student_availabilities_pkey; Type: CONSTRAINT; Schema: identity; Owner: -
--

ALTER TABLE ONLY identity.student_availabilities
    ADD CONSTRAINT student_availabilities_pkey PRIMARY KEY (student_id, day_of_week, shift);


--
-- Name: student_profiles student_profiles_pkey; Type: CONSTRAINT; Schema: identity; Owner: -
--

ALTER TABLE ONLY identity.student_profiles
    ADD CONSTRAINT student_profiles_pkey PRIMARY KEY (user_id);


--
-- Name: student_skills student_skills_pkey; Type: CONSTRAINT; Schema: identity; Owner: -
--

ALTER TABLE ONLY identity.student_skills
    ADD CONSTRAINT student_skills_pkey PRIMARY KEY (student_id, skill_id);


--
-- Name: cities uq_cities_name; Type: CONSTRAINT; Schema: identity; Owner: -
--

ALTER TABLE ONLY identity.cities
    ADD CONSTRAINT uq_cities_name UNIQUE (name);


--
-- Name: companies uq_companies_tax_code; Type: CONSTRAINT; Schema: identity; Owner: -
--

ALTER TABLE ONLY identity.companies
    ADD CONSTRAINT uq_companies_tax_code UNIQUE (tax_code);


--
-- Name: refresh_tokens uq_refresh_tokens_hash; Type: CONSTRAINT; Schema: identity; Owner: -
--

ALTER TABLE ONLY identity.refresh_tokens
    ADD CONSTRAINT uq_refresh_tokens_hash UNIQUE (token_hash);


--
-- Name: users uq_users_email; Type: CONSTRAINT; Schema: identity; Owner: -
--

ALTER TABLE ONLY identity.users
    ADD CONSTRAINT uq_users_email UNIQUE (email);


--
-- Name: users uq_users_id_role; Type: CONSTRAINT; Schema: identity; Owner: -
--

ALTER TABLE ONLY identity.users
    ADD CONSTRAINT uq_users_id_role UNIQUE (id, role);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: identity; Owner: -
--

ALTER TABLE ONLY identity.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: companies companies_pkey; Type: CONSTRAINT; Schema: moderation; Owner: -
--

ALTER TABLE ONLY moderation.companies
    ADD CONSTRAINT companies_pkey PRIMARY KEY (user_id);


--
-- Name: feedbacks feedbacks_pkey; Type: CONSTRAINT; Schema: moderation; Owner: -
--

ALTER TABLE ONLY moderation.feedbacks
    ADD CONSTRAINT feedbacks_pkey PRIMARY KEY (id);


--
-- Name: job_reports job_reports_pkey; Type: CONSTRAINT; Schema: moderation; Owner: -
--

ALTER TABLE ONLY moderation.job_reports
    ADD CONSTRAINT job_reports_pkey PRIMARY KEY (id);


--
-- Name: service_ratings service_ratings_pkey; Type: CONSTRAINT; Schema: moderation; Owner: -
--

ALTER TABLE ONLY moderation.service_ratings
    ADD CONSTRAINT service_ratings_pkey PRIMARY KEY (id);


--
-- Name: students students_pkey; Type: CONSTRAINT; Schema: moderation; Owner: -
--

ALTER TABLE ONLY moderation.students
    ADD CONSTRAINT students_pkey PRIMARY KEY (user_id);


--
-- Name: job_reports uq_job_reports_job_reporter; Type: CONSTRAINT; Schema: moderation; Owner: -
--

ALTER TABLE ONLY moderation.job_reports
    ADD CONSTRAINT uq_job_reports_job_reporter UNIQUE (job_id, reporter_id);


--
-- Name: service_ratings uq_service_rating; Type: CONSTRAINT; Schema: moderation; Owner: -
--

ALTER TABLE ONLY moderation.service_ratings
    ADD CONSTRAINT uq_service_rating UNIQUE (user_id, service, ref_key);


--
-- Name: email_settings email_settings_pkey; Type: CONSTRAINT; Schema: notification; Owner: -
--

ALTER TABLE ONLY notification.email_settings
    ADD CONSTRAINT email_settings_pkey PRIMARY KEY (user_id);


--
-- Name: notifications notifications_pkey; Type: CONSTRAINT; Schema: notification; Owner: -
--

ALTER TABLE ONLY notification.notifications
    ADD CONSTRAINT notifications_pkey PRIMARY KEY (id);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: notification; Owner: -
--

ALTER TABLE ONLY notification.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: payments payments_order_code_key; Type: CONSTRAINT; Schema: payment; Owner: -
--

ALTER TABLE ONLY payment.payments
    ADD CONSTRAINT payments_order_code_key UNIQUE (order_code);


--
-- Name: payments payments_pkey; Type: CONSTRAINT; Schema: payment; Owner: -
--

ALTER TABLE ONLY payment.payments
    ADD CONSTRAINT payments_pkey PRIMARY KEY (id);


--
-- Name: applications applications_pkey; Type: CONSTRAINT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.applications
    ADD CONSTRAINT applications_pkey PRIMARY KEY (id);


--
-- Name: candidate_invites candidate_invites_job_id_student_id_key; Type: CONSTRAINT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.candidate_invites
    ADD CONSTRAINT candidate_invites_job_id_student_id_key UNIQUE (job_id, student_id);


--
-- Name: candidate_invites candidate_invites_pkey; Type: CONSTRAINT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.candidate_invites
    ADD CONSTRAINT candidate_invites_pkey PRIMARY KEY (id);


--
-- Name: candidate_passes candidate_passes_payment_id_key; Type: CONSTRAINT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.candidate_passes
    ADD CONSTRAINT candidate_passes_payment_id_key UNIQUE (payment_id);


--
-- Name: candidate_passes candidate_passes_pkey; Type: CONSTRAINT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.candidate_passes
    ADD CONSTRAINT candidate_passes_pkey PRIMARY KEY (id);


--
-- Name: candidate_picks candidate_picks_pkey; Type: CONSTRAINT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.candidate_picks
    ADD CONSTRAINT candidate_picks_pkey PRIMARY KEY (id);


--
-- Name: candidate_views candidate_views_pkey; Type: CONSTRAINT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.candidate_views
    ADD CONSTRAINT candidate_views_pkey PRIMARY KEY (company_id, student_id);


--
-- Name: categories categories_pkey; Type: CONSTRAINT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.categories
    ADD CONSTRAINT categories_pkey PRIMARY KEY (id);


--
-- Name: cities cities_pkey; Type: CONSTRAINT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.cities
    ADD CONSTRAINT cities_pkey PRIMARY KEY (id);


--
-- Name: companies companies_pkey; Type: CONSTRAINT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.companies
    ADD CONSTRAINT companies_pkey PRIMARY KEY (user_id);


--
-- Name: job_embeddings job_embeddings_pkey; Type: CONSTRAINT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.job_embeddings
    ADD CONSTRAINT job_embeddings_pkey PRIMARY KEY (job_id);


--
-- Name: job_interactions job_interactions_pkey; Type: CONSTRAINT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.job_interactions
    ADD CONSTRAINT job_interactions_pkey PRIMARY KEY (student_id, job_id, kind);


--
-- Name: job_preferences job_preferences_pkey; Type: CONSTRAINT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.job_preferences
    ADD CONSTRAINT job_preferences_pkey PRIMARY KEY (student_id);


--
-- Name: job_shifts job_shifts_pkey; Type: CONSTRAINT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.job_shifts
    ADD CONSTRAINT job_shifts_pkey PRIMARY KEY (job_id, shift);


--
-- Name: jobs jobs_pkey; Type: CONSTRAINT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.jobs
    ADD CONSTRAINT jobs_pkey PRIMARY KEY (id);


--
-- Name: saved_jobs saved_jobs_pkey; Type: CONSTRAINT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.saved_jobs
    ADD CONSTRAINT saved_jobs_pkey PRIMARY KEY (student_id, job_id);


--
-- Name: skills skills_pkey; Type: CONSTRAINT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.skills
    ADD CONSTRAINT skills_pkey PRIMARY KEY (id);


--
-- Name: student_availabilities student_availabilities_pkey; Type: CONSTRAINT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.student_availabilities
    ADD CONSTRAINT student_availabilities_pkey PRIMARY KEY (student_id, day_of_week, shift);


--
-- Name: student_embeddings student_embeddings_pkey; Type: CONSTRAINT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.student_embeddings
    ADD CONSTRAINT student_embeddings_pkey PRIMARY KEY (student_id);


--
-- Name: student_post_shifts student_post_shifts_pkey; Type: CONSTRAINT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.student_post_shifts
    ADD CONSTRAINT student_post_shifts_pkey PRIMARY KEY (post_id, shift);


--
-- Name: student_posts student_posts_pkey; Type: CONSTRAINT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.student_posts
    ADD CONSTRAINT student_posts_pkey PRIMARY KEY (id);


--
-- Name: student_profiles student_profiles_pkey; Type: CONSTRAINT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.student_profiles
    ADD CONSTRAINT student_profiles_pkey PRIMARY KEY (user_id);


--
-- Name: student_skills student_skills_pkey; Type: CONSTRAINT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.student_skills
    ADD CONSTRAINT student_skills_pkey PRIMARY KEY (student_id, skill_id);


--
-- Name: candidate_picks uq_candidate_picks; Type: CONSTRAINT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.candidate_picks
    ADD CONSTRAINT uq_candidate_picks UNIQUE (company_id, student_id);


--
-- Name: cities uq_cities_name; Type: CONSTRAINT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.cities
    ADD CONSTRAINT uq_cities_name UNIQUE (name);


--
-- Name: companies uq_companies_tax_code; Type: CONSTRAINT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.companies
    ADD CONSTRAINT uq_companies_tax_code UNIQUE (tax_code);


--
-- Name: companies companies_pkey; Type: CONSTRAINT; Schema: review; Owner: -
--

ALTER TABLE ONLY review.companies
    ADD CONSTRAINT companies_pkey PRIMARY KEY (user_id);


--
-- Name: reviews reviews_pkey; Type: CONSTRAINT; Schema: review; Owner: -
--

ALTER TABLE ONLY review.reviews
    ADD CONSTRAINT reviews_pkey PRIMARY KEY (id);


--
-- Name: students students_pkey; Type: CONSTRAINT; Schema: review; Owner: -
--

ALTER TABLE ONLY review.students
    ADD CONSTRAINT students_pkey PRIMARY KEY (user_id);


--
-- Name: works uq_works_source; Type: CONSTRAINT; Schema: review; Owner: -
--

ALTER TABLE ONLY review.works
    ADD CONSTRAINT uq_works_source UNIQUE (kind, source_id);


--
-- Name: works works_pkey; Type: CONSTRAINT; Schema: review; Owner: -
--

ALTER TABLE ONLY review.works
    ADD CONSTRAINT works_pkey PRIMARY KEY (id);


--
-- Name: idx_companies_city; Type: INDEX; Schema: chat; Owner: -
--

CREATE INDEX idx_companies_city ON chat.companies USING btree (city);


--
-- Name: idx_companies_verification; Type: INDEX; Schema: chat; Owner: -
--

CREATE INDEX idx_companies_verification ON chat.companies USING btree (verification_status);


--
-- Name: idx_conversations_company; Type: INDEX; Schema: chat; Owner: -
--

CREATE INDEX idx_conversations_company ON chat.conversations USING btree (company_id);


--
-- Name: idx_messages_conversation; Type: INDEX; Schema: chat; Owner: -
--

CREATE INDEX idx_messages_conversation ON chat.messages USING btree (conversation_id, id);


--
-- Name: idx_support_messages_thread; Type: INDEX; Schema: chat; Owner: -
--

CREATE INDEX idx_support_messages_thread ON chat.support_messages USING btree (thread_id, id);


--
-- Name: idx_users_role_status; Type: INDEX; Schema: chat; Owner: -
--

CREATE INDEX idx_users_role_status ON chat.users USING btree (role, status);


--
-- Name: idx_companies_city; Type: INDEX; Schema: identity; Owner: -
--

CREATE INDEX idx_companies_city ON identity.companies USING btree (city);


--
-- Name: idx_companies_verification; Type: INDEX; Schema: identity; Owner: -
--

CREATE INDEX idx_companies_verification ON identity.companies USING btree (verification_status);


--
-- Name: idx_email_otps_user_purpose; Type: INDEX; Schema: identity; Owner: -
--

CREATE INDEX idx_email_otps_user_purpose ON identity.email_otps USING btree (user_id, purpose, created_at DESC);


--
-- Name: idx_refresh_tokens_user; Type: INDEX; Schema: identity; Owner: -
--

CREATE INDEX idx_refresh_tokens_user ON identity.refresh_tokens USING btree (user_id);


--
-- Name: idx_student_skills_skill; Type: INDEX; Schema: identity; Owner: -
--

CREATE INDEX idx_student_skills_skill ON identity.student_skills USING btree (skill_id);


--
-- Name: idx_users_role_status; Type: INDEX; Schema: identity; Owner: -
--

CREATE INDEX idx_users_role_status ON identity.users USING btree (role, status);


--
-- Name: uq_skills_name; Type: INDEX; Schema: identity; Owner: -
--

CREATE UNIQUE INDEX uq_skills_name ON identity.skills USING btree (lower((name)::text));


--
-- Name: idx_feedbacks_company; Type: INDEX; Schema: moderation; Owner: -
--

CREATE INDEX idx_feedbacks_company ON moderation.feedbacks USING btree (company_id, created_at DESC);


--
-- Name: idx_feedbacks_status; Type: INDEX; Schema: moderation; Owner: -
--

CREATE INDEX idx_feedbacks_status ON moderation.feedbacks USING btree (status, created_at);


--
-- Name: idx_job_reports_status; Type: INDEX; Schema: moderation; Owner: -
--

CREATE INDEX idx_job_reports_status ON moderation.job_reports USING btree (status, created_at);


--
-- Name: idx_service_ratings_service; Type: INDEX; Schema: moderation; Owner: -
--

CREATE INDEX idx_service_ratings_service ON moderation.service_ratings USING btree (service, created_at DESC);


--
-- Name: idx_notifications_unread; Type: INDEX; Schema: notification; Owner: -
--

CREATE INDEX idx_notifications_unread ON notification.notifications USING btree (user_id) WHERE (read_at IS NULL);


--
-- Name: idx_notifications_user; Type: INDEX; Schema: notification; Owner: -
--

CREATE INDEX idx_notifications_user ON notification.notifications USING btree (user_id, id DESC);


--
-- Name: idx_payments_company; Type: INDEX; Schema: payment; Owner: -
--

CREATE INDEX idx_payments_company ON payment.payments USING btree (company_id, created_at DESC);


--
-- Name: idx_payments_company_kind; Type: INDEX; Schema: payment; Owner: -
--

CREATE INDEX idx_payments_company_kind ON payment.payments USING btree (company_id, kind, status);


--
-- Name: idx_payments_job; Type: INDEX; Schema: payment; Owner: -
--

CREATE INDEX idx_payments_job ON payment.payments USING btree (job_id);


--
-- Name: idx_applications_job; Type: INDEX; Schema: recruitment; Owner: -
--

CREATE INDEX idx_applications_job ON recruitment.applications USING btree (job_id, status);


--
-- Name: idx_applications_student; Type: INDEX; Schema: recruitment; Owner: -
--

CREATE INDEX idx_applications_student ON recruitment.applications USING btree (student_id, created_at DESC);


--
-- Name: idx_applications_viewed; Type: INDEX; Schema: recruitment; Owner: -
--

CREATE INDEX idx_applications_viewed ON recruitment.applications USING btree (student_id, viewed_at DESC) WHERE (viewed_at IS NOT NULL);


--
-- Name: idx_candidate_invites_student; Type: INDEX; Schema: recruitment; Owner: -
--

CREATE INDEX idx_candidate_invites_student ON recruitment.candidate_invites USING btree (student_id, created_at DESC);


--
-- Name: idx_candidate_passes_company; Type: INDEX; Schema: recruitment; Owner: -
--

CREATE INDEX idx_candidate_passes_company ON recruitment.candidate_passes USING btree (company_id, expires_at DESC);


--
-- Name: idx_candidate_picks_student; Type: INDEX; Schema: recruitment; Owner: -
--

CREATE INDEX idx_candidate_picks_student ON recruitment.candidate_picks USING btree (student_id);


--
-- Name: idx_candidate_views_student; Type: INDEX; Schema: recruitment; Owner: -
--

CREATE INDEX idx_candidate_views_student ON recruitment.candidate_views USING btree (student_id, viewed_at DESC);


--
-- Name: idx_companies_city; Type: INDEX; Schema: recruitment; Owner: -
--

CREATE INDEX idx_companies_city ON recruitment.companies USING btree (city);


--
-- Name: idx_companies_verification; Type: INDEX; Schema: recruitment; Owner: -
--

CREATE INDEX idx_companies_verification ON recruitment.companies USING btree (verification_status);


--
-- Name: idx_job_interactions_kind; Type: INDEX; Schema: recruitment; Owner: -
--

CREATE INDEX idx_job_interactions_kind ON recruitment.job_interactions USING btree (kind, first_at);


--
-- Name: idx_job_shifts_shift; Type: INDEX; Schema: recruitment; Owner: -
--

CREATE INDEX idx_job_shifts_shift ON recruitment.job_shifts USING btree (shift);


--
-- Name: idx_jobs_category; Type: INDEX; Schema: recruitment; Owner: -
--

CREATE INDEX idx_jobs_category ON recruitment.jobs USING btree (category_id);


--
-- Name: idx_jobs_city; Type: INDEX; Schema: recruitment; Owner: -
--

CREATE INDEX idx_jobs_city ON recruitment.jobs USING btree (city);


--
-- Name: idx_jobs_company; Type: INDEX; Schema: recruitment; Owner: -
--

CREATE INDEX idx_jobs_company ON recruitment.jobs USING btree (company_id);


--
-- Name: idx_jobs_location; Type: INDEX; Schema: recruitment; Owner: -
--

CREATE INDEX idx_jobs_location ON recruitment.jobs USING btree (latitude, longitude) WHERE (latitude IS NOT NULL);


--
-- Name: idx_jobs_status_created; Type: INDEX; Schema: recruitment; Owner: -
--

CREATE INDEX idx_jobs_status_created ON recruitment.jobs USING btree (status, created_at DESC);


--
-- Name: idx_student_posts_status_created; Type: INDEX; Schema: recruitment; Owner: -
--

CREATE INDEX idx_student_posts_status_created ON recruitment.student_posts USING btree (status, created_at DESC);


--
-- Name: idx_student_posts_student; Type: INDEX; Schema: recruitment; Owner: -
--

CREATE INDEX idx_student_posts_student ON recruitment.student_posts USING btree (student_id);


--
-- Name: idx_student_skills_skill; Type: INDEX; Schema: recruitment; Owner: -
--

CREATE INDEX idx_student_skills_skill ON recruitment.student_skills USING btree (skill_id);


--
-- Name: uq_applications_active; Type: INDEX; Schema: recruitment; Owner: -
--

CREATE UNIQUE INDEX uq_applications_active ON recruitment.applications USING btree (job_id, student_id) WHERE (status <> 'cancelled'::recruitment.application_status);


--
-- Name: uq_categories_name; Type: INDEX; Schema: recruitment; Owner: -
--

CREATE UNIQUE INDEX uq_categories_name ON recruitment.categories USING btree (lower((name)::text));


--
-- Name: uq_jobs_one_free_post; Type: INDEX; Schema: recruitment; Owner: -
--

CREATE UNIQUE INDEX uq_jobs_one_free_post ON recruitment.jobs USING btree (company_id) WHERE free_post;


--
-- Name: uq_skills_name; Type: INDEX; Schema: recruitment; Owner: -
--

CREATE UNIQUE INDEX uq_skills_name ON recruitment.skills USING btree (lower((name)::text));


--
-- Name: idx_reviews_company; Type: INDEX; Schema: review; Owner: -
--

CREATE INDEX idx_reviews_company ON review.reviews USING btree (company_id, direction);


--
-- Name: idx_reviews_reported; Type: INDEX; Schema: review; Owner: -
--

CREATE INDEX idx_reviews_reported ON review.reviews USING btree (reported_at) WHERE (reported_at IS NOT NULL);


--
-- Name: idx_reviews_student; Type: INDEX; Schema: review; Owner: -
--

CREATE INDEX idx_reviews_student ON review.reviews USING btree (student_id, direction);


--
-- Name: idx_works_company; Type: INDEX; Schema: review; Owner: -
--

CREATE INDEX idx_works_company ON review.works USING btree (company_id);


--
-- Name: idx_works_disputed; Type: INDEX; Schema: review; Owner: -
--

CREATE INDEX idx_works_disputed ON review.works USING btree (disputed_at) WHERE (disputed_at IS NOT NULL);


--
-- Name: idx_works_student; Type: INDEX; Schema: review; Owner: -
--

CREATE INDEX idx_works_student ON review.works USING btree (student_id);


--
-- Name: uq_reviews_application; Type: INDEX; Schema: review; Owner: -
--

CREATE UNIQUE INDEX uq_reviews_application ON review.reviews USING btree (direction, application_id) WHERE (application_id IS NOT NULL);


--
-- Name: uq_reviews_pick; Type: INDEX; Schema: review; Owner: -
--

CREATE UNIQUE INDEX uq_reviews_pick ON review.reviews USING btree (direction, pick_id) WHERE (pick_id IS NOT NULL);


--
-- Name: uq_reviews_work; Type: INDEX; Schema: review; Owner: -
--

CREATE UNIQUE INDEX uq_reviews_work ON review.reviews USING btree (direction, work_id);


--
-- Name: admin_profiles trg_admin_profiles_updated_at; Type: TRIGGER; Schema: chat; Owner: -
--

CREATE TRIGGER trg_admin_profiles_updated_at BEFORE UPDATE ON chat.admin_profiles FOR EACH ROW EXECUTE FUNCTION chat.set_updated_at();


--
-- Name: companies trg_companies_updated_at; Type: TRIGGER; Schema: chat; Owner: -
--

CREATE TRIGGER trg_companies_updated_at BEFORE UPDATE ON chat.companies FOR EACH ROW EXECUTE FUNCTION chat.set_updated_at();


--
-- Name: student_profiles trg_student_profiles_updated_at; Type: TRIGGER; Schema: chat; Owner: -
--

CREATE TRIGGER trg_student_profiles_updated_at BEFORE UPDATE ON chat.student_profiles FOR EACH ROW EXECUTE FUNCTION chat.set_updated_at();


--
-- Name: users trg_users_updated_at; Type: TRIGGER; Schema: chat; Owner: -
--

CREATE TRIGGER trg_users_updated_at BEFORE UPDATE ON chat.users FOR EACH ROW EXECUTE FUNCTION chat.set_updated_at();


--
-- Name: admin_profiles trg_admin_profiles_updated_at; Type: TRIGGER; Schema: identity; Owner: -
--

CREATE TRIGGER trg_admin_profiles_updated_at BEFORE UPDATE ON identity.admin_profiles FOR EACH ROW EXECUTE FUNCTION identity.set_updated_at();


--
-- Name: companies trg_companies_updated_at; Type: TRIGGER; Schema: identity; Owner: -
--

CREATE TRIGGER trg_companies_updated_at BEFORE UPDATE ON identity.companies FOR EACH ROW EXECUTE FUNCTION identity.set_updated_at();


--
-- Name: student_profiles trg_student_profiles_updated_at; Type: TRIGGER; Schema: identity; Owner: -
--

CREATE TRIGGER trg_student_profiles_updated_at BEFORE UPDATE ON identity.student_profiles FOR EACH ROW EXECUTE FUNCTION identity.set_updated_at();


--
-- Name: users trg_users_updated_at; Type: TRIGGER; Schema: identity; Owner: -
--

CREATE TRIGGER trg_users_updated_at BEFORE UPDATE ON identity.users FOR EACH ROW EXECUTE FUNCTION identity.set_updated_at();


--
-- Name: applications trg_applications_updated_at; Type: TRIGGER; Schema: recruitment; Owner: -
--

CREATE TRIGGER trg_applications_updated_at BEFORE UPDATE ON recruitment.applications FOR EACH ROW EXECUTE FUNCTION recruitment.set_updated_at();


--
-- Name: companies trg_companies_updated_at; Type: TRIGGER; Schema: recruitment; Owner: -
--

CREATE TRIGGER trg_companies_updated_at BEFORE UPDATE ON recruitment.companies FOR EACH ROW EXECUTE FUNCTION recruitment.set_updated_at();


--
-- Name: jobs trg_jobs_updated_at; Type: TRIGGER; Schema: recruitment; Owner: -
--

CREATE TRIGGER trg_jobs_updated_at BEFORE UPDATE ON recruitment.jobs FOR EACH ROW EXECUTE FUNCTION recruitment.set_updated_at();


--
-- Name: student_posts trg_student_posts_updated_at; Type: TRIGGER; Schema: recruitment; Owner: -
--

CREATE TRIGGER trg_student_posts_updated_at BEFORE UPDATE ON recruitment.student_posts FOR EACH ROW EXECUTE FUNCTION recruitment.set_updated_at();


--
-- Name: student_profiles trg_student_profiles_updated_at; Type: TRIGGER; Schema: recruitment; Owner: -
--

CREATE TRIGGER trg_student_profiles_updated_at BEFORE UPDATE ON recruitment.student_profiles FOR EACH ROW EXECUTE FUNCTION recruitment.set_updated_at();


--
-- Name: companies companies_verified_by_fkey; Type: FK CONSTRAINT; Schema: chat; Owner: -
--

ALTER TABLE ONLY chat.companies
    ADD CONSTRAINT companies_verified_by_fkey FOREIGN KEY (verified_by) REFERENCES chat.users(id) ON DELETE SET NULL;


--
-- Name: conversations conversations_company_id_fkey; Type: FK CONSTRAINT; Schema: chat; Owner: -
--

ALTER TABLE ONLY chat.conversations
    ADD CONSTRAINT conversations_company_id_fkey FOREIGN KEY (company_id) REFERENCES chat.companies(user_id) ON DELETE CASCADE;


--
-- Name: conversations conversations_student_id_fkey; Type: FK CONSTRAINT; Schema: chat; Owner: -
--

ALTER TABLE ONLY chat.conversations
    ADD CONSTRAINT conversations_student_id_fkey FOREIGN KEY (student_id) REFERENCES chat.student_profiles(user_id) ON DELETE CASCADE;


--
-- Name: admin_profiles fk_admin_user; Type: FK CONSTRAINT; Schema: chat; Owner: -
--

ALTER TABLE ONLY chat.admin_profiles
    ADD CONSTRAINT fk_admin_user FOREIGN KEY (user_id, role) REFERENCES chat.users(id, role) ON DELETE CASCADE;


--
-- Name: companies fk_company_user; Type: FK CONSTRAINT; Schema: chat; Owner: -
--

ALTER TABLE ONLY chat.companies
    ADD CONSTRAINT fk_company_user FOREIGN KEY (user_id, role) REFERENCES chat.users(id, role) ON DELETE CASCADE;


--
-- Name: student_profiles fk_student_user; Type: FK CONSTRAINT; Schema: chat; Owner: -
--

ALTER TABLE ONLY chat.student_profiles
    ADD CONSTRAINT fk_student_user FOREIGN KEY (user_id, role) REFERENCES chat.users(id, role) ON DELETE CASCADE;


--
-- Name: messages messages_conversation_id_fkey; Type: FK CONSTRAINT; Schema: chat; Owner: -
--

ALTER TABLE ONLY chat.messages
    ADD CONSTRAINT messages_conversation_id_fkey FOREIGN KEY (conversation_id) REFERENCES chat.conversations(id) ON DELETE CASCADE;


--
-- Name: support_messages support_messages_thread_id_fkey; Type: FK CONSTRAINT; Schema: chat; Owner: -
--

ALTER TABLE ONLY chat.support_messages
    ADD CONSTRAINT support_messages_thread_id_fkey FOREIGN KEY (thread_id) REFERENCES chat.support_threads(id) ON DELETE CASCADE;


--
-- Name: support_threads support_threads_user_id_fkey; Type: FK CONSTRAINT; Schema: chat; Owner: -
--

ALTER TABLE ONLY chat.support_threads
    ADD CONSTRAINT support_threads_user_id_fkey FOREIGN KEY (user_id) REFERENCES chat.users(id) ON DELETE CASCADE;


--
-- Name: users users_chat_locked_by_fkey; Type: FK CONSTRAINT; Schema: chat; Owner: -
--

ALTER TABLE ONLY chat.users
    ADD CONSTRAINT users_chat_locked_by_fkey FOREIGN KEY (chat_locked_by) REFERENCES chat.users(id) ON DELETE SET NULL;


--
-- Name: users users_locked_by_fkey; Type: FK CONSTRAINT; Schema: chat; Owner: -
--

ALTER TABLE ONLY chat.users
    ADD CONSTRAINT users_locked_by_fkey FOREIGN KEY (locked_by) REFERENCES chat.users(id) ON DELETE SET NULL;


--
-- Name: companies companies_verified_by_fkey; Type: FK CONSTRAINT; Schema: identity; Owner: -
--

ALTER TABLE ONLY identity.companies
    ADD CONSTRAINT companies_verified_by_fkey FOREIGN KEY (verified_by) REFERENCES identity.users(id) ON DELETE SET NULL;


--
-- Name: cv_drafts cv_drafts_student_id_fkey; Type: FK CONSTRAINT; Schema: identity; Owner: -
--

ALTER TABLE ONLY identity.cv_drafts
    ADD CONSTRAINT cv_drafts_student_id_fkey FOREIGN KEY (student_id) REFERENCES identity.users(id) ON DELETE CASCADE;


--
-- Name: email_otps email_otps_user_id_fkey; Type: FK CONSTRAINT; Schema: identity; Owner: -
--

ALTER TABLE ONLY identity.email_otps
    ADD CONSTRAINT email_otps_user_id_fkey FOREIGN KEY (user_id) REFERENCES identity.users(id) ON DELETE CASCADE;


--
-- Name: admin_profiles fk_admin_user; Type: FK CONSTRAINT; Schema: identity; Owner: -
--

ALTER TABLE ONLY identity.admin_profiles
    ADD CONSTRAINT fk_admin_user FOREIGN KEY (user_id, role) REFERENCES identity.users(id, role) ON DELETE CASCADE;


--
-- Name: companies fk_companies_city; Type: FK CONSTRAINT; Schema: identity; Owner: -
--

ALTER TABLE ONLY identity.companies
    ADD CONSTRAINT fk_companies_city FOREIGN KEY (city) REFERENCES identity.cities(name) ON UPDATE CASCADE;


--
-- Name: companies fk_company_user; Type: FK CONSTRAINT; Schema: identity; Owner: -
--

ALTER TABLE ONLY identity.companies
    ADD CONSTRAINT fk_company_user FOREIGN KEY (user_id, role) REFERENCES identity.users(id, role) ON DELETE CASCADE;


--
-- Name: student_profiles fk_student_profiles_city; Type: FK CONSTRAINT; Schema: identity; Owner: -
--

ALTER TABLE ONLY identity.student_profiles
    ADD CONSTRAINT fk_student_profiles_city FOREIGN KEY (city) REFERENCES identity.cities(name) ON UPDATE CASCADE;


--
-- Name: student_profiles fk_student_user; Type: FK CONSTRAINT; Schema: identity; Owner: -
--

ALTER TABLE ONLY identity.student_profiles
    ADD CONSTRAINT fk_student_user FOREIGN KEY (user_id, role) REFERENCES identity.users(id, role) ON DELETE CASCADE;


--
-- Name: refresh_tokens refresh_tokens_user_id_fkey; Type: FK CONSTRAINT; Schema: identity; Owner: -
--

ALTER TABLE ONLY identity.refresh_tokens
    ADD CONSTRAINT refresh_tokens_user_id_fkey FOREIGN KEY (user_id) REFERENCES identity.users(id) ON DELETE CASCADE;


--
-- Name: student_availabilities student_availabilities_student_id_fkey; Type: FK CONSTRAINT; Schema: identity; Owner: -
--

ALTER TABLE ONLY identity.student_availabilities
    ADD CONSTRAINT student_availabilities_student_id_fkey FOREIGN KEY (student_id) REFERENCES identity.student_profiles(user_id) ON DELETE CASCADE;


--
-- Name: student_skills student_skills_skill_id_fkey; Type: FK CONSTRAINT; Schema: identity; Owner: -
--

ALTER TABLE ONLY identity.student_skills
    ADD CONSTRAINT student_skills_skill_id_fkey FOREIGN KEY (skill_id) REFERENCES identity.skills(id) ON DELETE CASCADE;


--
-- Name: student_skills student_skills_student_id_fkey; Type: FK CONSTRAINT; Schema: identity; Owner: -
--

ALTER TABLE ONLY identity.student_skills
    ADD CONSTRAINT student_skills_student_id_fkey FOREIGN KEY (student_id) REFERENCES identity.student_profiles(user_id) ON DELETE CASCADE;


--
-- Name: users users_chat_locked_by_fkey; Type: FK CONSTRAINT; Schema: identity; Owner: -
--

ALTER TABLE ONLY identity.users
    ADD CONSTRAINT users_chat_locked_by_fkey FOREIGN KEY (chat_locked_by) REFERENCES identity.users(id) ON DELETE SET NULL;


--
-- Name: users users_locked_by_fkey; Type: FK CONSTRAINT; Schema: identity; Owner: -
--

ALTER TABLE ONLY identity.users
    ADD CONSTRAINT users_locked_by_fkey FOREIGN KEY (locked_by) REFERENCES identity.users(id) ON DELETE SET NULL;


--
-- Name: feedbacks feedbacks_company_id_fkey; Type: FK CONSTRAINT; Schema: moderation; Owner: -
--

ALTER TABLE ONLY moderation.feedbacks
    ADD CONSTRAINT feedbacks_company_id_fkey FOREIGN KEY (company_id) REFERENCES moderation.companies(user_id) ON DELETE CASCADE;


--
-- Name: job_reports job_reports_reporter_id_fkey; Type: FK CONSTRAINT; Schema: moderation; Owner: -
--

ALTER TABLE ONLY moderation.job_reports
    ADD CONSTRAINT job_reports_reporter_id_fkey FOREIGN KEY (reporter_id) REFERENCES moderation.students(user_id) ON DELETE CASCADE;


--
-- Name: email_settings email_settings_user_id_fkey; Type: FK CONSTRAINT; Schema: notification; Owner: -
--

ALTER TABLE ONLY notification.email_settings
    ADD CONSTRAINT email_settings_user_id_fkey FOREIGN KEY (user_id) REFERENCES notification.users(id) ON DELETE CASCADE;


--
-- Name: applications applications_job_id_fkey; Type: FK CONSTRAINT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.applications
    ADD CONSTRAINT applications_job_id_fkey FOREIGN KEY (job_id) REFERENCES recruitment.jobs(id) ON DELETE CASCADE;


--
-- Name: applications applications_student_id_fkey; Type: FK CONSTRAINT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.applications
    ADD CONSTRAINT applications_student_id_fkey FOREIGN KEY (student_id) REFERENCES recruitment.student_profiles(user_id) ON DELETE CASCADE;


--
-- Name: candidate_invites candidate_invites_company_id_fkey; Type: FK CONSTRAINT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.candidate_invites
    ADD CONSTRAINT candidate_invites_company_id_fkey FOREIGN KEY (company_id) REFERENCES recruitment.companies(user_id) ON DELETE CASCADE;


--
-- Name: candidate_invites candidate_invites_job_id_fkey; Type: FK CONSTRAINT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.candidate_invites
    ADD CONSTRAINT candidate_invites_job_id_fkey FOREIGN KEY (job_id) REFERENCES recruitment.jobs(id) ON DELETE CASCADE;


--
-- Name: candidate_invites candidate_invites_student_id_fkey; Type: FK CONSTRAINT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.candidate_invites
    ADD CONSTRAINT candidate_invites_student_id_fkey FOREIGN KEY (student_id) REFERENCES recruitment.student_profiles(user_id) ON DELETE CASCADE;


--
-- Name: candidate_passes candidate_passes_company_id_fkey; Type: FK CONSTRAINT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.candidate_passes
    ADD CONSTRAINT candidate_passes_company_id_fkey FOREIGN KEY (company_id) REFERENCES recruitment.companies(user_id) ON DELETE CASCADE;


--
-- Name: candidate_picks candidate_picks_company_id_fkey; Type: FK CONSTRAINT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.candidate_picks
    ADD CONSTRAINT candidate_picks_company_id_fkey FOREIGN KEY (company_id) REFERENCES recruitment.companies(user_id) ON DELETE CASCADE;


--
-- Name: candidate_picks candidate_picks_post_id_fkey; Type: FK CONSTRAINT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.candidate_picks
    ADD CONSTRAINT candidate_picks_post_id_fkey FOREIGN KEY (post_id) REFERENCES recruitment.student_posts(id) ON DELETE SET NULL;


--
-- Name: candidate_picks candidate_picks_student_id_fkey; Type: FK CONSTRAINT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.candidate_picks
    ADD CONSTRAINT candidate_picks_student_id_fkey FOREIGN KEY (student_id) REFERENCES recruitment.student_profiles(user_id) ON DELETE CASCADE;


--
-- Name: candidate_views candidate_views_company_id_fkey; Type: FK CONSTRAINT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.candidate_views
    ADD CONSTRAINT candidate_views_company_id_fkey FOREIGN KEY (company_id) REFERENCES recruitment.companies(user_id) ON DELETE CASCADE;


--
-- Name: candidate_views candidate_views_student_id_fkey; Type: FK CONSTRAINT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.candidate_views
    ADD CONSTRAINT candidate_views_student_id_fkey FOREIGN KEY (student_id) REFERENCES recruitment.student_profiles(user_id) ON DELETE CASCADE;


--
-- Name: companies fk_companies_city; Type: FK CONSTRAINT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.companies
    ADD CONSTRAINT fk_companies_city FOREIGN KEY (city) REFERENCES recruitment.cities(name) ON UPDATE CASCADE;


--
-- Name: jobs fk_jobs_city; Type: FK CONSTRAINT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.jobs
    ADD CONSTRAINT fk_jobs_city FOREIGN KEY (city) REFERENCES recruitment.cities(name) ON UPDATE CASCADE;


--
-- Name: student_posts fk_student_posts_city; Type: FK CONSTRAINT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.student_posts
    ADD CONSTRAINT fk_student_posts_city FOREIGN KEY (city) REFERENCES recruitment.cities(name) ON UPDATE CASCADE;


--
-- Name: student_profiles fk_student_profiles_city; Type: FK CONSTRAINT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.student_profiles
    ADD CONSTRAINT fk_student_profiles_city FOREIGN KEY (city) REFERENCES recruitment.cities(name) ON UPDATE CASCADE;


--
-- Name: job_embeddings job_embeddings_job_id_fkey; Type: FK CONSTRAINT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.job_embeddings
    ADD CONSTRAINT job_embeddings_job_id_fkey FOREIGN KEY (job_id) REFERENCES recruitment.jobs(id) ON DELETE CASCADE;


--
-- Name: job_interactions job_interactions_job_id_fkey; Type: FK CONSTRAINT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.job_interactions
    ADD CONSTRAINT job_interactions_job_id_fkey FOREIGN KEY (job_id) REFERENCES recruitment.jobs(id) ON DELETE CASCADE;


--
-- Name: job_interactions job_interactions_student_id_fkey; Type: FK CONSTRAINT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.job_interactions
    ADD CONSTRAINT job_interactions_student_id_fkey FOREIGN KEY (student_id) REFERENCES recruitment.student_profiles(user_id) ON DELETE CASCADE;


--
-- Name: job_preferences job_preferences_student_id_fkey; Type: FK CONSTRAINT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.job_preferences
    ADD CONSTRAINT job_preferences_student_id_fkey FOREIGN KEY (student_id) REFERENCES recruitment.student_profiles(user_id) ON DELETE CASCADE;


--
-- Name: job_shifts job_shifts_job_id_fkey; Type: FK CONSTRAINT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.job_shifts
    ADD CONSTRAINT job_shifts_job_id_fkey FOREIGN KEY (job_id) REFERENCES recruitment.jobs(id) ON DELETE CASCADE;


--
-- Name: jobs jobs_category_id_fkey; Type: FK CONSTRAINT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.jobs
    ADD CONSTRAINT jobs_category_id_fkey FOREIGN KEY (category_id) REFERENCES recruitment.categories(id);


--
-- Name: jobs jobs_company_id_fkey; Type: FK CONSTRAINT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.jobs
    ADD CONSTRAINT jobs_company_id_fkey FOREIGN KEY (company_id) REFERENCES recruitment.companies(user_id) ON DELETE CASCADE;


--
-- Name: saved_jobs saved_jobs_job_id_fkey; Type: FK CONSTRAINT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.saved_jobs
    ADD CONSTRAINT saved_jobs_job_id_fkey FOREIGN KEY (job_id) REFERENCES recruitment.jobs(id) ON DELETE CASCADE;


--
-- Name: saved_jobs saved_jobs_student_id_fkey; Type: FK CONSTRAINT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.saved_jobs
    ADD CONSTRAINT saved_jobs_student_id_fkey FOREIGN KEY (student_id) REFERENCES recruitment.student_profiles(user_id) ON DELETE CASCADE;


--
-- Name: student_availabilities student_availabilities_student_id_fkey; Type: FK CONSTRAINT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.student_availabilities
    ADD CONSTRAINT student_availabilities_student_id_fkey FOREIGN KEY (student_id) REFERENCES recruitment.student_profiles(user_id) ON DELETE CASCADE;


--
-- Name: student_embeddings student_embeddings_student_id_fkey; Type: FK CONSTRAINT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.student_embeddings
    ADD CONSTRAINT student_embeddings_student_id_fkey FOREIGN KEY (student_id) REFERENCES recruitment.student_profiles(user_id) ON DELETE CASCADE;


--
-- Name: student_post_shifts student_post_shifts_post_id_fkey; Type: FK CONSTRAINT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.student_post_shifts
    ADD CONSTRAINT student_post_shifts_post_id_fkey FOREIGN KEY (post_id) REFERENCES recruitment.student_posts(id) ON DELETE CASCADE;


--
-- Name: student_posts student_posts_category_id_fkey; Type: FK CONSTRAINT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.student_posts
    ADD CONSTRAINT student_posts_category_id_fkey FOREIGN KEY (category_id) REFERENCES recruitment.categories(id);


--
-- Name: student_posts student_posts_student_id_fkey; Type: FK CONSTRAINT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.student_posts
    ADD CONSTRAINT student_posts_student_id_fkey FOREIGN KEY (student_id) REFERENCES recruitment.student_profiles(user_id) ON DELETE CASCADE;


--
-- Name: student_skills student_skills_skill_id_fkey; Type: FK CONSTRAINT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.student_skills
    ADD CONSTRAINT student_skills_skill_id_fkey FOREIGN KEY (skill_id) REFERENCES recruitment.skills(id) ON DELETE CASCADE;


--
-- Name: student_skills student_skills_student_id_fkey; Type: FK CONSTRAINT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.student_skills
    ADD CONSTRAINT student_skills_student_id_fkey FOREIGN KEY (student_id) REFERENCES recruitment.student_profiles(user_id) ON DELETE CASCADE;


--
-- Name: reviews reviews_company_id_fkey; Type: FK CONSTRAINT; Schema: review; Owner: -
--

ALTER TABLE ONLY review.reviews
    ADD CONSTRAINT reviews_company_id_fkey FOREIGN KEY (company_id) REFERENCES review.companies(user_id) ON DELETE CASCADE;


--
-- Name: reviews reviews_student_id_fkey; Type: FK CONSTRAINT; Schema: review; Owner: -
--

ALTER TABLE ONLY review.reviews
    ADD CONSTRAINT reviews_student_id_fkey FOREIGN KEY (student_id) REFERENCES review.students(user_id) ON DELETE CASCADE;


--
-- Name: reviews reviews_work_id_fkey; Type: FK CONSTRAINT; Schema: review; Owner: -
--

ALTER TABLE ONLY review.reviews
    ADD CONSTRAINT reviews_work_id_fkey FOREIGN KEY (work_id) REFERENCES review.works(id) ON DELETE CASCADE;


--
-- Name: works works_company_id_fkey; Type: FK CONSTRAINT; Schema: review; Owner: -
--

ALTER TABLE ONLY review.works
    ADD CONSTRAINT works_company_id_fkey FOREIGN KEY (company_id) REFERENCES review.companies(user_id) ON DELETE CASCADE;


--
-- Name: works works_student_id_fkey; Type: FK CONSTRAINT; Schema: review; Owner: -
--

ALTER TABLE ONLY review.works
    ADD CONSTRAINT works_student_id_fkey FOREIGN KEY (student_id) REFERENCES review.students(user_id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict q5ucngQplhKqG204eN5Y7gYbPYgbiMOv6IfdIOOqHuRACsUtQyhL8Ngeg4aJagf

