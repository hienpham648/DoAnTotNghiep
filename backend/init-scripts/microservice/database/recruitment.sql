-- Database viecsv_recruitment của recruitment-service (19 bảng). Chỉ dịch vụ này được đọc, ghi.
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
-- Name: recruitment; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA recruitment;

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
    completed_at timestamp with time zone,
    CONSTRAINT chk_applications_stage CHECK (((stage)::text = ANY (ARRAY[('reviewed'::character varying)::text, ('interviewed'::character varying)::text])))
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
-- Name: COLUMN applications.completed_at; Type: COMMENT; Schema: recruitment; Owner: -
--

COMMENT ON COLUMN recruitment.applications.completed_at IS 'Lúc công việc hoàn thành (hai bên xác nhận làm xong), review-service báo qua sự kiện review.work_done';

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

COMMENT ON TABLE recruitment.cities IS 'Danh mục thành phố / tỉnh dùng cho tin tuyển dụng và hồ sơ';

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
    CONSTRAINT job_interactions_kind_check CHECK (((kind)::text = ANY (ARRAY[('view'::character varying)::text, ('dismiss'::character varying)::text, ('rec_shown'::character varying)::text, ('rec_click'::character varying)::text])))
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
    hours_per_shift double precision,
    days_min smallint,
    days_max smallint,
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
    profile_kind character varying(10),
    graduation_year smallint,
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
-- Name: candidate_invites id; Type: DEFAULT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.candidate_invites ALTER COLUMN id SET DEFAULT nextval('recruitment.candidate_invites_id_seq'::regclass);

--
-- Name: candidate_passes id; Type: DEFAULT; Schema: recruitment; Owner: -
--

ALTER TABLE ONLY recruitment.candidate_passes ALTER COLUMN id SET DEFAULT nextval('recruitment.candidate_passes_id_seq'::regclass);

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
-- Name: student_profiles trg_student_profiles_updated_at; Type: TRIGGER; Schema: recruitment; Owner: -
--

CREATE TRIGGER trg_student_profiles_updated_at BEFORE UPDATE ON recruitment.student_profiles FOR EACH ROW EXECUTE FUNCTION recruitment.set_updated_at();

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
--

-- Dữ liệu danh mục ban đầu
INSERT INTO recruitment.categories (id, name, created_at) VALUES (1, 'Phục vụ, F&B', '2026-09-26 18:02:13.675887+07');
INSERT INTO recruitment.categories (id, name, created_at) VALUES (2, 'Bán hàng', '2026-09-26 18:02:13.675887+07');
INSERT INTO recruitment.categories (id, name, created_at) VALUES (3, 'Gia sư, trợ giảng', '2026-09-26 18:02:13.675887+07');
INSERT INTO recruitment.categories (id, name, created_at) VALUES (4, 'Kho vận', '2026-09-26 18:02:13.675887+07');
INSERT INTO recruitment.categories (id, name, created_at) VALUES (5, 'Văn phòng, nội dung', '2026-09-26 18:02:13.675887+07');
INSERT INTO recruitment.categories (id, name, created_at) VALUES (6, 'Sự kiện', '2026-09-26 18:02:13.675887+07');
INSERT INTO recruitment.categories (id, name, created_at) VALUES (13, 'Giao hàng', '2026-10-08 14:48:00.148313+07');
INSERT INTO recruitment.categories (id, name, created_at) VALUES (14, 'Chăm sóc khách hàng', '2026-10-08 14:48:00.148313+07');
INSERT INTO recruitment.categories (id, name, created_at) VALUES (15, 'Chụp và chỉnh sửa ảnh', '2026-10-08 14:48:00.148313+07');
INSERT INTO recruitment.categories (id, name, created_at) VALUES (16, 'Chỉnh sửa video', '2026-10-08 14:48:00.148313+07');
INSERT INTO recruitment.categories (id, name, created_at) VALUES (17, 'Thu ngân', '2026-10-08 14:48:00.148313+07');
INSERT INTO recruitment.categories (id, name, created_at) VALUES (18, 'Pha chế', '2026-10-08 14:48:00.148313+07');
INSERT INTO recruitment.categories (id, name, created_at) VALUES (19, 'Tiếp thị, phát tờ rơi', '2026-10-08 14:48:00.148313+07');
INSERT INTO recruitment.categories (id, name, created_at) VALUES (20, 'Nhập liệu', '2026-10-08 14:48:00.148313+07');
INSERT INTO recruitment.categories (id, name, created_at) VALUES (21, 'Thiết kế đồ họa', '2026-10-08 14:48:00.148313+07');
INSERT INTO recruitment.categories (id, name, created_at) VALUES (22, 'Lập trình, IT', '2026-10-08 14:48:00.148313+07');
INSERT INTO recruitment.categories (id, name, created_at) VALUES (23, 'Marketing, mạng xã hội', '2026-10-08 14:48:00.148313+07');
INSERT INTO recruitment.categories (id, name, created_at) VALUES (24, 'Livestream, bán hàng online', '2026-10-08 14:48:00.148313+07');
INSERT INTO recruitment.categories (id, name, created_at) VALUES (25, 'Dịch thuật, ngoại ngữ', '2026-10-08 14:48:00.148313+07');
INSERT INTO recruitment.categories (id, name, created_at) VALUES (26, 'Dọn dẹp, giúp việc theo giờ', '2026-10-08 14:48:00.148313+07');
INSERT INTO recruitment.categories (id, name, created_at) VALUES (27, 'Bảo vệ, trông giữ xe', '2026-10-08 14:48:00.148313+07');
INSERT INTO recruitment.categories (id, name, created_at) VALUES (38, 'Trợ lý nghiên cứu, phòng thí nghiệm', '2026-11-12 20:00:00+07');
INSERT INTO recruitment.categories (id, name, created_at) VALUES (39, 'Khảo sát, nghiên cứu thị trường', '2026-11-12 20:00:00+07');
INSERT INTO recruitment.categories (id, name, created_at) VALUES (40, 'Biên tập, viết nội dung', '2026-11-12 20:00:00+07');
INSERT INTO recruitment.categories (id, name, created_at) VALUES (41, 'Kế toán, tài chính', '2026-11-12 20:00:00+07');
INSERT INTO recruitment.categories (id, name, created_at) VALUES (42, 'Hỗ trợ y tế, chăm sóc sức khỏe', '2026-11-12 20:00:00+07');
INSERT INTO recruitment.cities (id, name, sort_order, created_at) VALUES (1, 'Hà Nội', 1, '2026-09-27 01:59:01.725696+07');
INSERT INTO recruitment.cities (id, name, sort_order, created_at) VALUES (2, 'TP. Hồ Chí Minh', 2, '2026-09-27 01:59:01.725696+07');
INSERT INTO recruitment.cities (id, name, sort_order, created_at) VALUES (3, 'Đà Nẵng', 3, '2026-09-27 01:59:01.725696+07');
SELECT pg_catalog.setval('recruitment.categories_id_seq', 42, true);
SELECT pg_catalog.setval('recruitment.cities_id_seq', 13, true);

-- Sự kiện chờ gửi lên Kafka, ghi cùng transaction với thay đổi dữ liệu (mẫu Transactional Outbox)
CREATE TABLE recruitment.outbox_event (
    id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    event_id   uuid        NOT NULL,
    topic      text        NOT NULL,
    event_key  text        NOT NULL,
    payload    text        NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);
