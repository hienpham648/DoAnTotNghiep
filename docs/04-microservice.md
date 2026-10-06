# Thiết kế chuyển sang Microservices + Event-Driven

> Quyết định ngày 03/10/2026: chuyển backend từ monolith phân lớp sang microservice hướng sự kiện.
> Sơ đồ: [03-kien-truc-microservice.html](03-kien-truc-microservice.html).
> Bản monolith cũ giữ nguyên trong thư mục `backend/` làm đường lui cho tới khi bản mới chạy ổn định.

## 1. Thành phần

Mã nguồn nằm trong thư mục `services/` (Maven nhiều module, Spring Boot 4.0.8 + Spring Cloud 2025.1.3).

| Thành phần | Thư mục | Cổng | Việc của nó |
|---|---|---|---|
| Eureka | `services/discovery-server` | 8761 | Danh bạ dịch vụ |
| API Gateway | `services/api-gateway` | 8080 | Định tuyến, kiểm tra JWT, RBAC, giới hạn yêu cầu (Redis), chia tải, ngắt mạch |
| identity-service | `services/identity-service` | 8081 | Đăng ký, đăng nhập, OTP, JWT, hồ sơ sinh viên, CV, hồ sơ doanh nghiệp, quản lý người dùng, xác minh doanh nghiệp |
| recruitment-service | `services/recruitment-service` | 8082 | Tin tuyển dụng, tìm kiếm, ứng tuyển, việc đã lưu, tin tìm việc, chốt ứng viên, gợi ý, kiểm duyệt, thống kê |
| communication-service | `services/communication-service` | 8083 | Nhắn tin, hỗ trợ người dùng, thông báo, gửi email |
| Thư viện chung | `services/common-lib` | | Lỗi API, hằng số JWT, cấu hình bảo mật, sự kiện Kafka |
| Kafka, Redis | `docker-compose.yml` | 9092, 6379 | Hàng đợi sự kiện; đếm yêu cầu, lưu đệm |

Web không đổi: vẫn gọi `/api/...` vào cổng 8080, giờ là Gateway.

## 2. Định tuyến tại Gateway

| Đường dẫn | Dịch vụ |
|---|---|
| `/api/auth/**` | identity |
| `/api/student/profile`, `/api/student/cv` | identity |
| `/api/employer/profile` | identity |
| `/api/avatars/**` (ảnh đại diện; `GET /api/avatars/{userId}` công khai) | identity |
| `/api/admin/users/**`, `/api/admin/companies/**` | identity |
| `/api/chat/**`, `/api/support/**`, `/api/notifications/**`, `/api/admin/support/**` | communication |
| Các đường dẫn `/api/**` còn lại (việc làm, ứng tuyển, tin tìm việc, chốt ứng viên, kiểm duyệt, thống kê, danh mục) | recruitment |

Đường dẫn `/internal/**` là API nội bộ giữa các dịch vụ, Gateway không cho đi qua.

## 3. Dữ liệu

Một máy chủ PostgreSQL, database `viecsv`, mỗi dịch vụ một schema và chỉ đọc ghi schema của mình.

| Schema | Bảng sở hữu | Bảng bản sao (chỉ đọc, cập nhật qua sự kiện) |
|---|---|---|
| `identity` | users, student_profiles, student_skills, skills, student_availabilities, companies, admin_profiles, email_otps, refresh_tokens | |
| `recruitment` | categories, cities, jobs, job_shifts, applications, saved_jobs, student_posts, student_post_shifts, candidate_picks | companies, student_profiles, student_skills, skills, student_availabilities |
| `communication` | conversations, messages, support_threads, support_messages, notifications | users, student_profiles, companies, admin_profiles |

**Bản sao dữ liệu (event-carried state transfer):** recruitment cần tên công ty, trạng thái xác minh, hồ sơ sinh viên để tìm kiếm, ứng tuyển, gợi ý. Thay vì gọi sang identity mỗi lần, identity phát sự kiện mỗi khi hồ sơ thay đổi, recruitment và communication lưu lại bản sao trong schema của mình. Nhờ vậy identity tạm ngừng thì tìm việc, ứng tuyển, nhắn tin vẫn chạy. Cái giá: bản sao có thể chậm hơn bản gốc một khoảnh khắc (nhất quán cuối cùng).

**File CV:** identity lưu CV của sinh viên. Khi ứng tuyển hoặc đăng tin tìm việc, recruitment sao chép file thành bản riêng của mình ("bản chụp"), nên sinh viên đổi hay xóa CV không ảnh hưởng hồ sơ đã nộp. Hai dịch vụ dùng chung một kho lưu file (thư mục `services/uploads`, sau này là Cloudinary / S3).

**Ứng tuyển và nhận ứng viên** nằm chung trong recruitment, nên vẫn dùng một transaction và khóa bản ghi (`SELECT ... FOR UPDATE`) để không nhận vượt số lượng.

## 4. Sự kiện Kafka

| Topic | Bên phát | Bên nhận | Nội dung |
|---|---|---|---|
| `identity.user` | identity | communication | Tài khoản được tạo / đổi tên / khóa / mở khóa (toàn bộ trạng thái hiển thị của tài khoản) |
| `identity.student` | identity | recruitment, communication | Hồ sơ sinh viên thay đổi (toàn bộ hồ sơ) |
| `identity.company` | identity | recruitment, communication | Hồ sơ doanh nghiệp thay đổi, được xác minh / từ chối |
| `notification.requested` | identity, recruitment | communication | Yêu cầu tạo thông báo: UserRegistered, AccountLocked, ApplicationSubmitted, ApplicationStatusChanged, JobApproved, CandidatePicked.... Với các loại quan trọng, communication gửi thêm email qua Brevo (người dùng tự tắt được) |
| `email.requested` | identity | communication | Yêu cầu gửi email (mã OTP) |
| `recruitment.city` | recruitment | identity, communication | Danh mục thành phố được thêm / đổi tên / xóa (quản trị viên sửa ở mục Địa điểm). identity cập nhật bản sao danh mục của mình, communication sửa tên thành phố trong bản sao doanh nghiệp |

Sự kiện chỉ được phát sau khi transaction ghi database thành công. Bên nhận xử lý lặp lại được (nhận trùng không gây sai).

## 5. Gọi trực tiếp giữa các dịch vụ (REST nội bộ)

Chỉ dùng ở chỗ cần câu trả lời ngay:

| Bên gọi | Bên được gọi | Khi nào |
|---|---|---|
| communication | recruitment | Mở cuộc trò chuyện từ một đơn ứng tuyển: kiểm tra đơn có thật và ai được nhắn trước |
| recruitment | communication | Chốt ứng viên: tạo hoặc lấy cuộc trò chuyện để trả về cho web |

Lời gọi đi qua Eureka (chia tải) và có ngắt mạch. Dịch vụ kia không trả lời thì bên gọi báo "hệ thống đang bận" hoặc bỏ qua phần không bắt buộc.

## 6. Bảo mật

- identity-service phát JWT (HS256). Gateway kiểm tra token và vai trò; từng dịch vụ kiểm tra lại token và quyền trên dữ liệu của mình.
- Tài khoản bị khóa: identity ghi trạng thái khóa vào Redis; các dịch vụ kiểm tra Redis ở mỗi yêu cầu nên khóa / mở khóa có hiệu lực ngay.
- Khóa JWT, mật khẩu database, khóa Brevo nằm trong `services/local.properties` (không đưa lên Git).

## 7. Phòng sự cố

| Tình huống | Cơ chế |
|---|---|
| Quá nhiều yêu cầu | Gateway giới hạn theo người dùng / IP bằng Redis, vượt thì trả 429. API đăng nhập, đăng ký, OTP giới hạn chặt hơn |
| Quá nhiều lượt truy cập | Chạy nhiều bản của một dịch vụ, Gateway chia tải qua Eureka |
| Một dịch vụ sập | Gateway ngắt mạch và trả "hệ thống đang bận"; dịch vụ khác vẫn chạy nhờ bản sao dữ liệu; sự kiện chờ trong Kafka |
| Mất kết nối database | Bể kết nối tự thử lại, lời gọi có thời gian chờ tối đa, ngắt mạch tại Gateway |

## 8. Tiến độ chuyển đổi

- [x] Giai đoạn 1 (03/10/2026): Eureka, API Gateway, Kafka, Redis chạy được; web đi qua Gateway; giới hạn yêu cầu và ngắt mạch hoạt động. Gateway tạm chuyển mọi API về backend cũ (cổng 8090).
- [x] Giai đoạn 2 (03/10/2026): database `viecsv` chia ba schema, dữ liệu sao chép từ database cũ bằng `database/microservice/01_tao_database.sh` (database cũ giữ nguyên). Trước khi chuyển hẳn sang bản mới phải xóa `viecsv` và chạy lại script để lấy dữ liệu mới nhất, vì backend cũ vẫn đang ghi vào database cũ.
- [x] Giai đoạn 3 (03/10/2026): identity-service chạy được ở cổng 8081 (đăng nhập, hồ sơ, CV, quản lý người dùng, xác minh doanh nghiệp), phát sự kiện tài khoản và hồ sơ lên Kafka, ghi trạng thái khóa vào Redis. Chưa nối vào Gateway.
- [x] Giai đoạn 4 (03/10/2026): recruitment-service (cổng 8082). Nhận sự kiện hồ sơ từ identity để giữ bản sao, phát sự kiện thông báo, tạo bản chụp CV khi ứng tuyển / đăng tin tìm việc.
- [x] Giai đoạn 5 (03/10/2026): communication-service (cổng 8083). Nhận sự kiện tài khoản, hồ sơ, thông báo, email; gọi nội bộ qua lại với recruitment-service khi mở trò chuyện và chốt ứng viên.
- [x] Giai đoạn 6 (03/10/2026): Gateway định tuyến sang ba dịch vụ, backend cũ đã tắt. Đã kiểm thử qua Gateway bằng script trong `services/kiem-thu/` (xem mục 10).
- [ ] Còn lại: WebSocket cho nhắn tin, lưu file lên Cloudinary / S3, giám sát (Prometheus, Grafana), đóng gói Docker cho các dịch vụ Java và PostgreSQL, phân trang, script tạo database mới từ đầu cho từng schema (hiện tạo bằng cách sao chép database cũ).

## 9. Cách chạy

Cần Docker Desktop đang mở, Java 21 trở lên, Node.js 20 trở lên, PostgreSQL đang chạy với database `viecsv`
(tạo bằng `database/microservice/01_tao_database.sh`) và file `services/local.properties`
(mật khẩu database, khóa JWT, khóa Brevo; cùng nội dung với `backend/local.properties`).

Ở thư mục gốc dự án, một lệnh chạy tất cả (Kafka, Redis, biên dịch, Eureka, Gateway, ba dịch vụ, web):

```
npm run dev
```

Chờ khoảng 1 phút cho các dịch vụ khởi động rồi mở http://localhost:5173. Nhấn Ctrl + C để tắt
(Kafka và Redis vẫn chạy trong Docker, tắt bằng `docker compose down`).

| Địa chỉ | Là gì |
|---|---|
| http://localhost:5173 | Web |
| http://localhost:8080 | API Gateway (web gọi vào đây) |
| http://localhost:8761 | Trang Eureka: danh sách dịch vụ đang chạy |
| http://localhost:8081, 8082, 8083 `/actuator/health` | Kiểm tra sức khỏe identity, recruitment, communication |

Bản monolith cũ: `npm run dev:monolith` (dùng database cũ `datndatabase`, phải tắt Gateway trước vì chung cổng 8080).

## 10. Kiểm thử đã chạy (03/10/2026)

Script trong `services/kiem-thu/` gọi API qua Gateway bằng access token tự ký từ khóa trong `services/local.properties`.
Chạy: `python kiem_thu_doc.py <mã sinh viên> <mã nhà tuyển dụng> <mã quản trị viên>`.

| Script | Kiểm tra gì | Kết quả |
|---|---|---|
| `kiem_thu_doc.py` | 34 API đọc dữ liệu của cả ba vai trò qua ba dịch vụ; chặn khi thiếu token (401), sai vai trò (403), đường dẫn nội bộ (403) | Đạt hết |
| `kiem_thu_ghi.py` | Lưu việc; sửa hồ sơ; ứng tuyển và chặn ứng tuyển trùng; nhà tuyển dụng nhận thông báo qua Kafka; xem bản chụp CV; mở trò chuyện từ đơn (communication gọi recruitment); nhận hồ sơ; chốt ứng viên (recruitment gọi communication); khóa tài khoản có hiệu lực ngay ở dịch vụ khác | Đạt hết |
| `kiem_thu_su_co.py` | Bản sao tài khoản và doanh nghiệp cập nhật qua Kafka; tắt communication-service thì Gateway trả 503 "hệ thống đang bận", tìm việc và hồ sơ vẫn chạy, thông báo phát lúc đó được giao sau khi bật lại | Đạt hết |
| Gọi tay | Đăng nhập sai 15 lần liên tiếp: từ lần 14 nhận lỗi 429 | Đạt |

Hai script sau ghi dữ liệu thật vào database, chỉ chạy trên database thử.

Chưa kiểm thử: đăng nhập bằng mật khẩu thật, đăng ký và email OTP (cần hộp thư thật), tải CV lên,
đăng tin tuyển dụng, đăng tin tìm việc, kiểm duyệt tin, thao tác trên giao diện web, chạy nhiều bản của một dịch vụ.

## 11. Hạn chế đã biết

- Sự kiện phát sau khi ghi database nhưng không cùng transaction: Kafka ngừng quá 2 phút đúng lúc đó thì sự kiện mất
  (cách khắc phục là mẫu Outbox, để ở hướng phát triển). identity-service phát lại toàn bộ tài khoản và hồ sơ mỗi lần
  khởi động nên bản sao tự khớp lại; thông báo và email thì không được phát lại.
- Bên nhận xử lý "ít nhất một lần": hiếm khi một thông báo có thể bị tạo hai lần.
- Email OTP gửi qua Kafka: Brevo lỗi thì người dùng không thấy báo lỗi ngay khi đăng ký, phải bấm "Gửi lại mã".
- API nội bộ `/internal/**` không yêu cầu token, dựa vào việc Gateway không cho bên ngoài gọi vào và các dịch vụ
  nằm trong mạng riêng khi triển khai.

## 12. Phí đăng tin và thanh toán qua payOS (05/10/2026)

Nằm trong recruitment-service (gói `payment`), script `database/microservice/05_thanh_toan.sql`.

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

Chưa điền khóa thì mọi thứ khác vẫn chạy; bấm "Thanh toán" sẽ báo "Hệ thống chưa cấu hình cổng thanh toán" (mã `PAYMENT_NOT_CONFIGURED`). Điền xong phải chạy lại recruitment-service. Khi đưa lên máy chủ thật: khai báo địa chỉ `https://<tên miền>/api/payments/payos/webhook` trong trang quản lý payOS và đặt `WEB_URL` là địa chỉ web.

**Đã kiểm thử** (`services/kiem-thu/kiem_thu_thanh_toan.py`, 36 mục đều đúng): bảng giá, đăng ba loại tin, tin thường đầu tiên miễn phí, tin sau chờ thanh toán, tin chờ thanh toán không hiện công khai, tài khoản khác không thanh toán hộ được, thông báo webhook giả bị bỏ qua, hủy tin đang chờ thanh toán, lọc và sắp xếp theo loại tin, thống kê doanh thu.

**Đã chạy với payOS thật (05/10/2026, kênh "ViecSV", tài khoản MB):** tạo mã thanh toán (chữ ký yêu cầu được payOS chấp nhận), bấm lại dùng mã cũ, hỏi trạng thái đơn chưa trả.

**Chưa kiểm thử:** chuyển khoản thật tới lúc tin hiển thị, hủy mã cũ khi sắp hết hạn, chữ ký của webhook thật (chỉ thử được khi có địa chỉ công khai).

**Hạn chế:** chưa có hoàn tiền, chưa có hóa đơn, chưa có trang lịch sử giao dịch; nhà tuyển dụng không đổi được loại tin sau khi gửi duyệt; quản trị viên chưa xác nhận tay được khi payOS gặp sự cố.
