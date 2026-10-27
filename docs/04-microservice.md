# Thiết kế chuyển sang Microservices + Event-Driven

> Quyết định ngày 03/10/2026: chuyển backend từ monolith phân lớp sang microservice hướng sự kiện (ba dịch vụ).
> Ngày 23/10/2026: tách tiếp thành tám dịch vụ nghiệp vụ (mục 8, giai đoạn 7).
> Sơ đồ: [03-kien-truc-microservice.html](03-kien-truc-microservice.html).
> Bản monolith cũ giữ nguyên trong thư mục `backend/` làm đường lui.

## 1. Thành phần

Mã nguồn nằm trong thư mục `services/` (Maven nhiều module, Spring Boot 4.0.8 + Spring Cloud 2025.1.3).

| Thành phần | Thư mục | Cổng | Việc của nó |
|---|---|---|---|
| Eureka | `services/discovery-server` | 8761 | Danh bạ dịch vụ |
| API Gateway | `services/api-gateway` | 8080 | Định tuyến, kiểm tra JWT, RBAC, giới hạn yêu cầu (Redis), chia tải, ngắt mạch |
| identity-service | `services/identity-service` | 8081 | Đăng ký, đăng nhập, OTP, JWT, hồ sơ sinh viên, CV (tải lên và tạo CV trực tuyến), hồ sơ doanh nghiệp, ảnh đại diện, quản lý người dùng, xác minh doanh nghiệp |
| recruitment-service | `services/recruitment-service` | 8082 | Tin tuyển dụng, tìm kiếm, việc gần tôi, gợi ý việc làm (có vector Gemini), tìm ứng viên và mời ứng tuyển, ứng tuyển, trạng thái hồ sơ và email mời phỏng vấn, nhận / từ chối hồ sơ, việc đã lưu, kiểm duyệt tin, danh mục ngành nghề và địa điểm, theo dõi tuyển dụng, thống kê |
| chat-service | `services/chat-service` | 8083 | Nhắn tin giữa sinh viên và nhà tuyển dụng, giải trình của tài khoản bị khóa |
| notification-service | `services/notification-service` | 8084 | Thông báo ở cái chuông, email thông báo khi có việc quan trọng, email mã OTP (Brevo) |
| payment-service | `services/payment-service` | 8085 | Phí đăng tin qua payOS (mã QR), lịch sử giao dịch, doanh thu |
| review-service | `services/review-service` | 8086 | Lần làm việc, xác nhận đã làm xong (sinh viên phản đối hoặc tự xác nhận), tranh chấp, đánh giá hai chiều mù hai phía, phản hồi, báo cáo đánh giá kèm ảnh |
| moderation-service | `services/moderation-service` | 8087 | Báo xấu tin tuyển dụng, góp ý của nhà tuyển dụng, quản trị viên gỡ tin |
| assistant-service | `services/assistant-service` | 8088 | Trợ lý AI (Gemini), không có database |
| Thư viện chung | `services/common-lib` | | Lỗi API, cấu hình bảo mật, sự kiện Kafka, lưu file, gọi nội bộ có ngắt mạch (`InternalClient`) |
| Kafka, Redis | `docker-compose.yml` | 9092, 6379 | Hàng đợi sự kiện; đếm yêu cầu, lưu đệm, danh sách tài khoản bị khóa |

Web không đổi: vẫn gọi `/api/...` vào cổng 8080, giờ là Gateway.

**Vì sao chia như vậy.** Mỗi dịch vụ ứng với một miền nghiệp vụ, có schema riêng. Tin tuyển dụng và ứng tuyển
để chung trong recruitment-service vì việc "nhận ứng viên" phải khóa tin, đếm số người đã nhận và ghi trong
**một transaction** để không nhận vượt số lượng; tách hai phần này ra thì mất transaction đó.

## 2. Định tuyến tại Gateway

Tuyến được xét từ trên xuống; đường dẫn không khớp tuyến nào phía trên thì về recruitment-service.

| Đường dẫn | Dịch vụ |
|---|---|
| `/api/auth/**`, `/api/student/profile`, `/api/student/cv`, `/api/employer/profile`, `/api/avatars/**`, `/api/admin/users/**`, `/api/admin/companies/**` | identity |
| `/api/chat/**`, `/api/support/**`, `/api/admin/support/**` | chat |
| `/api/notifications/**` | notification |
| `/api/assistant/**` (thời gian chờ 90 giây, giới hạn yêu cầu chặt hơn) | assistant |
| `/api/employer/jobs/*/payment`, `/api/employer/payments/**`, `/api/admin/payments/**`, `/api/payments/**` (gồm webhook của payOS) | payment |
| `/api/student/reviews/**`, `/api/employer/reviews/**`, `/api/admin/reviews/**`, `/api/reviews/**`, `/api/companies/*/reviews` | review |
| `/api/student/jobs/*/report`, `/api/admin/reports/**`, `/api/admin/jobs/*/remove`, `/api/employer/feedback/**`, `/api/admin/feedback/**` | moderation |
| Các đường dẫn `/api/**` còn lại (tin tuyển dụng, tìm việc, ứng tuyển, việc đã lưu, kiểm duyệt tin, thống kê, danh mục) | recruitment |

Đường dẫn `/internal/**` là API nội bộ giữa các dịch vụ, Gateway không cho đi qua.

## 3. Dữ liệu

Một máy chủ PostgreSQL, database `viecsv`, mỗi dịch vụ một schema và chỉ đọc ghi schema của mình. Không có khóa ngoại
giữa hai schema: chỗ nào cần dữ liệu của dịch vụ khác thì giữ mã (ví dụ `payments.job_id`) và hỏi qua REST nội bộ,
hoặc giữ bản sao cập nhật qua sự kiện.

| Schema | Bảng sở hữu | Bảng bản sao (chỉ đọc, cập nhật qua sự kiện) |
|---|---|---|
| `identity` | users, student_profiles, student_skills, skills, student_availabilities, companies, admin_profiles, email_otps, refresh_tokens | cities |
| `recruitment` | categories, cities, jobs, job_shifts, applications, saved_jobs; student_posts, candidate_picks (dữ liệu cũ của chức năng đã bỏ) | companies, student_profiles, student_skills, skills, student_availabilities |
| `chat` | conversations, messages, support_threads, support_messages | users, student_profiles, companies, admin_profiles |
| `notification` | notifications, email_settings | users (email, vai trò) |
| `payment` | payments (lưu sẵn tên tin, tên công ty lúc tạo giao dịch) | |
| `review` | works (lần làm việc), reviews | students, companies (tên) |
| `moderation` | job_reports, feedbacks | students (tên, email), companies (tên) |

Script tách schema: `database/microservice/20_tach_thong_bao_chat.sql`, `22_tach_thanh_toan.sql`,
`23_tach_danh_gia.sql`, `24_tach_kiem_duyet.sql` (chuyển bảng bằng `ALTER TABLE ... SET SCHEMA`, dữ liệu giữ nguyên),
và `21_kafka_nhom_doc.sh` (đặt vị trí đọc Kafka cho nhóm đọc mới để không gửi lại thông báo, email cũ).

**Bản sao dữ liệu (event-carried state transfer):** dịch vụ cần tên công ty, hồ sơ sinh viên... thì giữ bản sao
trong schema của mình, cập nhật khi nhận sự kiện từ identity-service. Nhờ vậy identity tạm ngừng thì các dịch vụ khác
vẫn chạy. Cái giá: bản sao có thể chậm hơn bản gốc một khoảnh khắc (nhất quán cuối cùng).

**File:** CV, ảnh đại diện, ảnh minh chứng báo cáo đánh giá nằm trong một kho lưu file dùng chung (thư mục
`services/uploads`, sau này là Cloudinary / S3) qua interface `FileStorage`. Khi ứng tuyển, recruitment sao chép
file CV thành bản riêng của đơn ("bản chụp"), nên sinh viên đổi hay xóa CV không ảnh hưởng hồ sơ đã nộp.

## 4. Sự kiện Kafka

| Topic | Bên phát | Bên nhận | Nội dung |
|---|---|---|---|
| `identity.user` | identity | chat, notification | Tài khoản được tạo / đổi tên / khóa / mở khóa |
| `identity.student` | identity | recruitment, chat, review, moderation | Hồ sơ sinh viên thay đổi (toàn bộ hồ sơ) |
| `identity.company` | identity | recruitment, chat, review, moderation | Hồ sơ doanh nghiệp thay đổi, được xác minh / từ chối |
| `recruitment.city` | recruitment | identity, chat | Danh mục thành phố được thêm / đổi tên / xóa |
| `recruitment.work` | recruitment | review | Nhà tuyển dụng nhận một hồ sơ: bắt đầu một lần làm việc (để sau này hai bên đánh giá nhau) |
| `payment.paid` | payment | recruitment | Phí đăng tin đã được trả: recruitment cho tin hiển thị |
| `notification.requested` | identity, recruitment, payment, review, moderation | notification | Yêu cầu tạo thông báo (ứng tuyển, kết quả, tin được duyệt, thanh toán, đánh giá, báo xấu...). Với các loại quan trọng, notification gửi thêm email qua Brevo (người dùng tự tắt được) |
| `email.requested` | identity | notification | Yêu cầu gửi email (mã OTP) |

Sự kiện chỉ được phát sau khi transaction ghi database thành công. Bên nhận xử lý lặp lại được (nhận trùng không gây sai).

Ví dụ luồng Event-Driven khi thanh toán: quản trị viên duyệt tin → tin "chờ thanh toán" → nhà tuyển dụng quét mã QR
→ payment-service hỏi payOS thấy tiền đã về → phát `payment.paid` và `notification.requested` → recruitment-service
cho tin hiển thị, notification-service báo và gửi email cho nhà tuyển dụng. payment-service không sửa dữ liệu tin.

## 5. Gọi trực tiếp giữa các dịch vụ (REST nội bộ)

Chỉ dùng ở chỗ cần câu trả lời ngay. Mọi lời gọi đi qua lớp dùng chung `InternalClient` (common-lib): hỏi Eureka
một bản đang chạy (chia tải), có thời gian chờ và ngắt mạch; dịch vụ kia trả lỗi 4xx thì báo lại đúng lỗi đó,
không trả lời thì báo "hệ thống đang bận".

| Bên gọi | Bên được gọi | Khi nào |
|---|---|---|
| chat | recruitment | Mở cuộc trò chuyện từ một đơn ứng tuyển: đơn có thật không, ai được nhắn trước |
| payment | recruitment | Nhà tuyển dụng bấm "Thanh toán": tin của ai, có đang chờ thanh toán không, loại tin, giá |
| recruitment | payment | Sửa / đóng tin đang chờ thanh toán: hủy mã QR đang chờ; trang Tổng quan và Thống kê của quản trị viên: doanh thu |
| recruitment | review | Danh sách ứng viên: điểm đánh giá của từng sinh viên (review không trả lời thì danh sách vẫn hiện, thiếu điểm) |
| moderation | recruitment | Báo xấu: thông tin tin bị báo; quản trị viên gỡ tin; tiếp nhận góp ý thì thêm ngành nghề / địa điểm vào danh mục |
| assistant | recruitment | Trợ lý AI tra danh mục, tìm tin, xem chi tiết tin, xem hồ sơ của sinh viên đang hỏi |

## 6. Bảo mật

- identity-service phát JWT (HS256). Gateway kiểm tra token và vai trò; từng dịch vụ kiểm tra lại token và quyền trên dữ liệu của mình.
- Tài khoản bị khóa: identity ghi trạng thái khóa vào Redis; các dịch vụ kiểm tra Redis ở mỗi yêu cầu nên khóa / mở khóa có hiệu lực ngay.
- Khóa JWT, mật khẩu database, khóa Brevo, payOS, Gemini nằm trong `services/local.properties` (không đưa lên Git).

## 7. Phòng sự cố

| Tình huống | Cơ chế |
|---|---|
| Quá nhiều yêu cầu | Gateway giới hạn theo người dùng / IP bằng Redis, vượt thì trả 429. API đăng nhập, đăng ký, OTP giới hạn chặt hơn |
| Quá nhiều lượt truy cập | Chạy nhiều bản của một dịch vụ, Gateway chia tải qua Eureka |
| Một dịch vụ sập | Gateway ngắt mạch và trả "hệ thống đang bận" (ghi lý do vào log); dịch vụ khác vẫn chạy nhờ bản sao dữ liệu; sự kiện chờ trong Kafka, dịch vụ bật lại thì xử lý tiếp |
| Dịch vụ đang khởi động, chưa đăng ký với Eureka | Trả "hệ thống đang bận" ngay nhưng không tính là lỗi để mở mạch, nên dịch vụ lên là dùng được ngay |
| Mất kết nối database | Bể kết nối tự thử lại, lời gọi có thời gian chờ tối đa, ngắt mạch tại Gateway |

## 8. Tiến độ chuyển đổi

- [x] Giai đoạn 1 (03/10/2026): Eureka, API Gateway, Kafka, Redis chạy được; web đi qua Gateway; giới hạn yêu cầu và ngắt mạch hoạt động. Gateway tạm chuyển mọi API về backend cũ (cổng 8090).
- [x] Giai đoạn 2 (03/10/2026): database `viecsv` chia ba schema, dữ liệu sao chép từ database cũ bằng `database/microservice/01_tao_database.sh` (database cũ giữ nguyên). Trước khi chuyển hẳn sang bản mới phải xóa `viecsv` và chạy lại script để lấy dữ liệu mới nhất, vì backend cũ vẫn đang ghi vào database cũ.
- [x] Giai đoạn 3 (03/10/2026): identity-service chạy được ở cổng 8081 (đăng nhập, hồ sơ, CV, quản lý người dùng, xác minh doanh nghiệp), phát sự kiện tài khoản và hồ sơ lên Kafka, ghi trạng thái khóa vào Redis. Chưa nối vào Gateway.
- [x] Giai đoạn 4 (03/10/2026): recruitment-service (cổng 8082). Nhận sự kiện hồ sơ từ identity để giữ bản sao, phát sự kiện thông báo, tạo bản chụp CV khi ứng tuyển / đăng tin tìm việc.
- [x] Giai đoạn 5 (03/10/2026): communication-service (cổng 8083). Nhận sự kiện tài khoản, hồ sơ, thông báo, email; gọi nội bộ qua lại với recruitment-service khi mở trò chuyện và chốt ứng viên.
- [x] Giai đoạn 6 (03/10/2026): Gateway định tuyến sang ba dịch vụ, backend cũ đã tắt. Đã kiểm thử qua Gateway bằng script trong `services/kiem-thu/` (xem mục 10).
- [x] Giai đoạn 7 (23/10/2026): tách thành tám dịch vụ nghiệp vụ. Từ recruitment-service tách ra payment-service (thanh toán), review-service (đánh giá), moderation-service (báo xấu, góp ý), assistant-service (trợ lý AI); communication-service tách thành chat-service (nhắn tin, đổi tên schema `communication` thành `chat`) và notification-service (thông báo, email). Thêm hai topic Kafka `payment.paid`, `recruitment.work`, lớp gọi nội bộ dùng chung `InternalClient`. Web không phải sửa (giữ nguyên mọi đường dẫn API), trừ trang Tổng quan của quản trị viên hiện "—" khi không lấy được doanh thu. Đã chạy lại toàn bộ kiểm thử (mục 10).
- [ ] Còn lại: WebSocket cho nhắn tin, lưu file lên Cloudinary / S3, giám sát (Prometheus, Grafana), đóng gói Docker cho các dịch vụ Java và PostgreSQL, script tạo database mới từ đầu cho từng schema (hiện tạo bằng cách sao chép database cũ rồi chạy các script tách schema), mẫu Outbox để không mất sự kiện.

## 9. Cách chạy

Cần Docker Desktop đang mở, Java 21 trở lên, Node.js 20 trở lên, PostgreSQL đang chạy với database `viecsv`
(tạo bằng `database/microservice/01_tao_database.sh` rồi chạy lần lượt các script số 02 tới 24 trong cùng thư mục)
và file `services/local.properties` (mật khẩu database, khóa JWT, Brevo, payOS, Gemini).

Ở thư mục gốc dự án, một lệnh chạy tất cả (Kafka, Redis, biên dịch, Eureka, Gateway, tám dịch vụ, web):

```
npm run dev
```

Chờ khoảng 2–3 phút cho mười tiến trình Java khởi động rồi mở http://localhost:5173 (lúc đầu web có thể báo
"hệ thống đang bận" vài giây với dịch vụ chưa kịp lên). Nhấn Ctrl + C để tắt (Kafka và Redis vẫn chạy trong Docker,
tắt bằng `docker compose down`). Một dịch vụ dừng giữa chừng thì các dịch vụ khác vẫn chạy (không tắt dây chuyền);
bật lại riêng dịch vụ đó bằng `npm run run:<tên>`, ví dụ `npm run run:notification`.

Bộ nhớ: mỗi dịch vụ giới hạn 192–300 MB heap, cả hệ thống khoảng 3 GB RAM.

| Địa chỉ | Là gì |
|---|---|
| http://localhost:5173 | Web |
| http://localhost:8080 | API Gateway (web gọi vào đây) |
| http://localhost:8761 | Trang Eureka: danh sách dịch vụ đang chạy |
| http://localhost:8081 … 8088 `/actuator/health` | Kiểm tra sức khỏe từng dịch vụ (thứ tự cổng như bảng ở mục 1) |

Bản monolith cũ: `npm run dev:monolith` (dùng database cũ `datndatabase`, phải tắt Gateway trước vì chung cổng 8080).

## 10. Kiểm thử đã chạy

Script trong `services/kiem-thu/` gọi API qua Gateway bằng access token tự ký từ khóa trong `services/local.properties`.
Lần chạy gần nhất: 23/10/2026, sau khi tách tám dịch vụ, chạy ngay khi hệ thống vừa khởi động.

| Script | Kiểm tra gì | Kết quả |
|---|---|---|
| `kiem_thu_doc.py` | 48 API đọc dữ liệu của cả ba vai trò qua mọi dịch vụ; chặn khi thiếu token, sai vai trò, đường dẫn nội bộ; API của chức năng đã bỏ trả 404 | 48/48 đúng |
| `kiem_thu_phan_trang.py`, `kiem_thu_phan_trang_2.py` | Phân trang ở server | 15/15, 15/15 |
| `kiem_thu_anh_dai_dien.py` | Ảnh đại diện | 21/21 |
| `kiem_thu_su_co.py` | Bản sao tài khoản, doanh nghiệp cập nhật qua Kafka; tham số `down`: tắt notification-service, Gateway trả 503 cho thông báo, tìm việc / hồ sơ / nhắn tin vẫn chạy; bật lại thì thông báo phát lúc ngừng được giao bù | 8/8, phần `down` và `after` đều đúng |
| `kiem_thu_thanh_toan.py`, `kiem_thu_lich_su_thanh_toan.py` | Phí đăng tin, lượt miễn phí, lịch sử giao dịch (payOS thật) | 39/39, 21/21 |
| `kiem_thu_sua_tin.py` | Sửa tin, hủy mã QR đang chờ qua payment-service (payOS thật) | 58/58 |
| `kiem_thu_yeu_cau_cv.py`, `kiem_thu_theo_doi.py`, `kiem_thu_thong_ke.py` | Tin yêu cầu CV, theo dõi tuyển dụng, thống kê (doanh thu lấy từ payment-service) | 12/12, 19/19, 35/35 |
| `kiem_thu_dia_diem.py`, `kiem_thu_gop_y.py` | Danh mục địa điểm, ngành nghề; góp ý (moderation nhờ recruitment thêm danh mục) | 31/31, 36/36 |
| `kiem_thu_bao_xau.py`, `kiem_thu_go_tin.py` | Báo xấu, quản trị viên gỡ tin (moderation nhờ recruitment gỡ tin) | 20/20, 18/18 |
| `kiem_thu_danh_gia.py`, `kiem_thu_minh_chung_bao_cao.py` | Đánh giá hai chiều (lần làm việc tới review-service qua `recruitment.work`), mù hai phía, tiêu chí, tranh chấp "chưa đi làm", tự xác nhận sau 14 ngày, hết hạn đánh giá, phản hồi, báo cáo kèm ảnh | 107/107, 19/19 |
| `kiem_thu_trang_thai_ho_so.py` | Nhà tuyển dụng xem hồ sơ (sinh viên được báo, mục Lượt xem hồ sơ), gắn trạng thái đã xem xét / đã phỏng vấn, gửi email mời phỏng vấn (gửi một thư thật, chặn gửi lại trong 10 phút), thông tin liên hệ khi được nhận | Đúng hết |
| `kiem_thu_goi_y.py` | Gợi ý việc làm: tùy chỉnh ca muốn làm, điểm 50 + 30 + 20 và lý do, so bằng bảng từ khóa và bằng AI (vector Gemini, gọi thật), độ phù hợp ở trang chi tiết, "Không quan tâm" và hoàn tác, ghi lượt xem / lượt bấm, số liệu cho quản trị viên | 41/41 |
| `kiem_thu_tao_cv.py` | Tạo CV trực tuyến: bản nháp điền sẵn từ hồ sơ, làm sạch nội dung, xem trước (thoát ký tự HTML), PDF ba mẫu, CV dài sang nhiều trang, đặt làm CV hiện tại, phân quyền | 30/30 |
| `kiem_thu_tim_ung_vien.py` | Tìm ứng viên: phân quyền, bật / tắt cho tìm thấy (đồng bộ qua Kafka sang recruitment-service), bộ lọc, phân trang, xếp theo mức phù hợp với tin, hồ sơ chi tiết và lượt xem, CV, giới hạn 20 hồ sơ mỗi ngày (Redis), mời ứng tuyển, thông báo khi hồ sơ vừa đủ thông tin | 48/48 |
| `kiem_thu_mo_khoa_xem_ho_so.py` | Giới hạn 10 hồ sơ mỗi ngày, gói mở khóa 24 giờ qua payOS (mã QR thật), sự kiện `payment.paid` loại `candidate_pass` sang recruitment-service, không mua chồng, hết hạn thì giới hạn quay lại | 19/19 |
| `kiem_thu_email_thong_bao.py` | Email khi có việc quan trọng (notification-service, gửi một email thật) | 19/19 |
| `kiem_thu_tro_ly.py` | Trợ lý AI (assistant-service tra dữ liệu qua recruitment-service, gọi Gemini thật) | 15/15 |
| Sự kiện `payment.paid` | Gửi tay sự kiện lên Kafka cho một tin chờ thanh toán: tin hiển thị sau 1 giây; gửi trùng không sai | Đúng |
| Giao diện | Mở tự động 43 trang của khách, sinh viên, nhà tuyển dụng, quản trị viên bằng Chrome không giao diện | Không trang nào lỗi console hay gọi API bị lỗi 5xx |

Tổng: 517 mục đều đúng. `kiem_thu_ghi.py` ghi đơn ứng tuyển thật vào tin thật nên chỉ chạy trên database thử
(lần này không chạy; các luồng của nó đã có trong các script khác, riêng luồng chat hỏi recruitment đã thử tay với một đơn có sẵn).

Hai lỗi tìm ra và sửa trong lúc kiểm thử (23/10/2026):
- Bộ ngắt mạch của Spring Cloud mặc định cắt mọi lời gọi nội bộ quá 1 giây, làm hỏng việc hủy mã QR (payment-service phải hỏi payOS mất vài giây). `InternalClient` giờ đặt giới hạn này theo thời gian chờ của từng dịch vụ đích.
- Lúc khởi động, lỗi "dịch vụ chưa đăng ký với Eureka" làm Gateway mở mạch và còn trả "hệ thống đang bận" một lúc sau khi dịch vụ đã lên. Giờ lỗi này không tính vào bộ ngắt mạch.

## 11. Hạn chế đã biết

- Sự kiện phát sau khi ghi database nhưng không cùng transaction: Kafka ngừng quá 2 phút đúng lúc đó thì sự kiện mất
  (cách khắc phục là mẫu Outbox, để ở hướng phát triển). identity-service phát lại toàn bộ tài khoản và hồ sơ mỗi lần
  khởi động nên bản sao tự khớp lại; thông báo, email, lần làm việc, thanh toán thì không được phát lại.
- Bên nhận xử lý "ít nhất một lần": hiếm khi một thông báo có thể bị tạo hai lần.
- Thao tác cần hai dịch vụ không nằm trong một transaction. Ví dụ quản trị viên gỡ tin bị báo xấu: recruitment-service
  gỡ tin trước rồi moderation-service mới đóng các báo xấu; nếu bước sau lỗi thì báo xấu còn "chờ xử lý", bấm lại là xong
  (gỡ tin lần hai không làm gì thêm). Chưa dùng saga.
- Lần làm việc tới review-service qua Kafka nên ngay sau khi nhận hồ sơ có thể chậm một chút mới hiện ở mục Đánh giá.
- Xóa hẳn một tin trong database (chỉ làm khi dọn dữ liệu thử) không tự xóa giao dịch, báo xấu, lần làm việc ở schema
  khác vì không còn khóa ngoại giữa các schema.
- Email OTP gửi qua Kafka: Brevo lỗi thì người dùng không thấy báo lỗi ngay khi đăng ký, phải bấm "Gửi lại mã".
- API nội bộ `/internal/**` không yêu cầu token, dựa vào việc Gateway không cho bên ngoài gọi vào và các dịch vụ
  nằm trong mạng riêng khi triển khai.
- Mười tiến trình Java tốn khoảng 3 GB RAM và 2–3 phút khởi động trên máy cá nhân; máy chủ triển khai cần từ 8 GB.

## 12. Phí đăng tin và thanh toán qua payOS (05/10/2026)

Nằm trong payment-service (từ 23/10/2026; trước đó là gói `payment` của recruitment-service), script `database/microservice/05_thanh_toan.sql` và `22_tach_thanh_toan.sql`. Loại tin và trạng thái tin vẫn do recruitment-service giữ.

**Ba loại tin** (cột `jobs.tier`, giá khai báo trong `JobEnums.JobTier`):

| Loại | Giá | Quyền lợi |
|---|---|---|
| Tin thường (`standard`) | 10.000 đ | Hiển thị trong kết quả tìm việc tới hạn nộp hồ sơ |
| Tin nổi bật (`featured`) | 15.000 đ | Nhãn "Nổi bật", xếp trên tin thường |
| Tin tuyển gấp (`urgent`) | 20.000 đ | Nhãn "Tuyển gấp", xếp trên cùng, hiện ở mục "Việc làm tuyển gấp" của trang chủ |

Tìm việc mặc định xếp tuyển gấp → nổi bật → thường, cùng loại thì tin mới trước. "Việc gần tôi" vẫn xếp theo khoảng cách, "Gợi ý cho bạn" vẫn xếp theo điểm phù hợp: tin trả phí không chen lên ở hai mục này, chỉ có nhãn.

**Luồng:** đăng tin (chọn loại) → quản trị viên duyệt nội dung → tin chuyển sang `awaiting_payment` (chờ thanh toán) → nhà tuyển dụng bấm "Thanh toán", quét mã VietQR → tiền về thì tin thành `approved` và hiển thị. Duyệt trước, thu sau nên tin bị từ chối không mất tiền, không phải hoàn tiền.

**Tin miễn phí:** mỗi tài khoản nhà tuyển dụng có một lượt, tự áp dụng cho tin *thường* đầu tiên được duyệt (`jobs.free_post`, có chỉ mục UNIQUE theo công ty). Tin bị từ chối không mất lượt.

**API:**

- `GET /api/employer/pricing`: bảng giá và còn lượt miễn phí hay không.
- `POST /api/employer/jobs/{id}/payment`: lấy mã QR cho tin đang chờ thanh toán. Còn mã cũ dùng được thì trả lại mã đó; mã có hiệu lực 15 phút.
- `GET /api/employer/payments/{id}`: trạng thái giao dịch, web gọi 4 giây một lần khi đang mở mã QR.
- `POST /api/payments/payos/webhook`: payOS gọi về khi tiền về, không có token, kiểm tra bằng chữ ký HMAC-SHA256.

**Cách biết tiền đã về:** cả hai đường (web hỏi định kỳ, webhook) đều dẫn tới cùng một việc: dịch vụ gọi `GET /v2/payment-requests/{orderCode}` của payOS và chỉ ghi nhận khi payOS trả `PAID`. Không tin số liệu do trình duyệt hay bên gọi webhook gửi lên. Dòng giao dịch được khóa (`SELECT … FOR UPDATE`) nên hai đường tới cùng lúc cũng chỉ ghi nhận một lần. Chạy trên máy cá nhân (localhost) thì payOS không gọi webhook vào được, hệ thống vẫn chạy đúng nhờ đường hỏi định kỳ.

**Đổi cổng thanh toán:** `PaymentService` chỉ biết interface `PaymentGateway`; `PayOsGateway` là lớp cài đặt duy nhất hiện nay.

**Cấu hình:** ba khóa của kênh thanh toán payOS đặt trong `services/local.properties` (không đưa lên Git):

```
app.payment.payos.client-id=...
app.payment.payos.api-key=...
app.payment.payos.checksum-key=...
```

Chưa điền khóa thì mọi thứ khác vẫn chạy; bấm "Thanh toán" sẽ báo "Hệ thống chưa cấu hình cổng thanh toán" (mã `PAYMENT_NOT_CONFIGURED`). Điền xong phải chạy lại payment-service. Khi đưa lên máy chủ thật: khai báo địa chỉ `https://<tên miền>/api/payments/payos/webhook` trong trang quản lý payOS và đặt `WEB_URL` là địa chỉ web.

**Đã kiểm thử** (`services/kiem-thu/kiem_thu_thanh_toan.py`, 36 mục đều đúng): bảng giá, đăng ba loại tin, tin thường đầu tiên miễn phí, tin sau chờ thanh toán, tin chờ thanh toán không hiện công khai, tài khoản khác không thanh toán hộ được, thông báo webhook giả bị bỏ qua, hủy tin đang chờ thanh toán, lọc và sắp xếp theo loại tin, thống kê doanh thu.

**Đã chạy với payOS thật (05/10/2026, kênh "ViecSV", tài khoản MB):** tạo mã thanh toán (chữ ký yêu cầu được payOS chấp nhận), bấm lại dùng mã cũ, hỏi trạng thái đơn chưa trả.

**Chưa kiểm thử:** chuyển khoản thật tới lúc tin hiển thị, hủy mã cũ khi sắp hết hạn, chữ ký của webhook thật (chỉ thử được khi có địa chỉ công khai).

**Hạn chế:** chưa có hoàn tiền, chưa có hóa đơn; quản trị viên chưa xác nhận tay được khi payOS gặp sự cố.
