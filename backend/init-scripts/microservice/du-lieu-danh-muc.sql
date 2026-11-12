-- =====================================================================
-- DỮ LIỆU DANH MỤC BAN ĐẦU: 3 thành phố (ở hai schema identity và recruitment) và 21 ngành nghề.
-- Chạy sau schema.sql. Quản trị viên thêm, sửa, xóa tiếp ở trang Ngành nghề và Địa điểm trên web.
-- =====================================================================

--
-- PostgreSQL database dump
--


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
-- Data for Name: cities; Type: TABLE DATA; Schema: identity; Owner: -
--

INSERT INTO identity.cities (id, name, sort_order, created_at) VALUES (1, 'Hà Nội', 1, '2026-09-27 01:59:01.725696+07');
INSERT INTO identity.cities (id, name, sort_order, created_at) VALUES (2, 'TP. Hồ Chí Minh', 2, '2026-09-27 01:59:01.725696+07');
INSERT INTO identity.cities (id, name, sort_order, created_at) VALUES (3, 'Đà Nẵng', 3, '2026-09-27 01:59:01.725696+07');


--
-- Data for Name: categories; Type: TABLE DATA; Schema: recruitment; Owner: -
--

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


--
-- Data for Name: cities; Type: TABLE DATA; Schema: recruitment; Owner: -
--

INSERT INTO recruitment.cities (id, name, sort_order, created_at) VALUES (1, 'Hà Nội', 1, '2026-09-27 01:59:01.725696+07');
INSERT INTO recruitment.cities (id, name, sort_order, created_at) VALUES (2, 'TP. Hồ Chí Minh', 2, '2026-09-27 01:59:01.725696+07');
INSERT INTO recruitment.cities (id, name, sort_order, created_at) VALUES (3, 'Đà Nẵng', 3, '2026-09-27 01:59:01.725696+07');


--
-- Name: cities_id_seq; Type: SEQUENCE SET; Schema: identity; Owner: -
--

SELECT pg_catalog.setval('identity.cities_id_seq', 13, true);


--
-- Name: categories_id_seq; Type: SEQUENCE SET; Schema: recruitment; Owner: -
--

SELECT pg_catalog.setval('recruitment.categories_id_seq', 42, true);


--
-- Name: cities_id_seq; Type: SEQUENCE SET; Schema: recruitment; Owner: -
--

SELECT pg_catalog.setval('recruitment.cities_id_seq', 13, true);


--
-- PostgreSQL database dump complete
--


