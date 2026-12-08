-- Database viecsv_chat của chat-service (8 bảng). Chỉ dịch vụ này được đọc, ghi.
-- Dựng cả bảy database: psql -U postgres -d postgres -f ../tao-database.sql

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
--
