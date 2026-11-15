# CHƯƠNG 4: HIỆN THỰC ỨNG DỤNG WEB

## Môi trường triển khai

### Yêu cầu phần cứng

Hệ thống được phát triển và chạy thử trên máy Windows 11. Khi chạy đủ các thành phần, máy đồng thời chạy 10 tiến trình Java (Eureka, API Gateway và 8 dịch vụ), các container Docker (Kafka, Redis, PostgreSQL) và máy chủ phát triển Vite. Khi đóng gói bằng Docker Compose, toàn bộ backend dùng khoảng 4,3 GB RAM (mỗi dịch vụ Java khoảng 260 đến 480 MB, Kafka khoảng 390 MB, PostgreSQL khoảng 130 MB), vì vậy máy chủ triển khai cần 8 GB RAM. Khi triển khai thật, backend chạy trên một máy Amazon EC2 8 GB ở vùng Singapore, giao diện web chạy trên Vercel, tệp tải lên lưu trên Amazon S3.

| Thành phần | Yêu cầu tối thiểu | Yêu cầu khuyến nghị | Ghi chú |
|---|---|---|---|
| CPU | 2 nhân | 4 nhân trở lên | Nhiều tiến trình JVM chạy cùng lúc |
| RAM | 8 GB | 16 GB | Chạy bằng Docker cần khoảng 4,3 GB. Chạy trên máy phát triển (kèm Maven, trình duyệt, IDE) cần nhiều hơn |
| Ổ cứng | SSD trống 20 GB | SSD trống 40 GB | Ảnh Docker, thư viện Maven, node_modules, thư mục uploads, bản sao lưu |
| Mạng | Internet ổn định | Internet tốc độ cao | Gọi Gemini, payOS, Brevo, tải nền bản đồ |
| Màn hình | 1366 x 768 | 1920 x 1080 | Giao diện responsive, dùng được trên điện thoại |

Bảng: Yêu cầu phần cứng

### Yêu cầu phần mềm

Phiên bản lấy từ tệp cấu hình của dự án (`backend/pom.xml`, `frontend/package.json`, `docker-compose.yml`, `docker-compose.prod.yml`, `frontend/Dockerfile`).

| Nhóm | Thành phần | Phiên bản | Vai trò |
|---|---|---|---|
| Backend | JDK | 21 | Chạy và biên dịch các dịch vụ |
| Backend | Apache Maven (Maven Wrapper `mvnw`) | 3.9 | Build các module |
| Backend | Spring Boot | 4.0.8 | Khung ứng dụng cho mọi dịch vụ |
| Backend | Spring Cloud | 2025.1.3 | Gateway, Eureka, bộ ngắt mạch |
| Frontend | Node.js | 22 (ảnh Docker), từ 20 trở lên khi phát triển | Chạy và build web |
| Frontend | React | 19.2 | Thư viện giao diện |
| Frontend | Vite | 8.3 | Công cụ build và máy chủ phát triển |
| Frontend | TypeScript | 6.0 | Ngôn ngữ |
| Frontend | Tailwind CSS | 4.3 | Định dạng giao diện |
| Frontend | React Router | 7.18 | Định tuyến phía trình duyệt |
| Frontend | Axios | 1.20 | Gọi REST API |
| Frontend | Leaflet, React Leaflet | 1.9, 5.0 | Bản đồ |
| Dữ liệu | PostgreSQL | 18 (`postgres:18-alpine`) | Cơ sở dữ liệu, mỗi dịch vụ một schema |
| Dữ liệu | Apache Kafka | 3.9.1 (`apache/kafka:3.9.1`) | Sự kiện giữa các dịch vụ |
| Dữ liệu | Redis | 7 (`redis:7-alpine`) | Giới hạn yêu cầu, đếm lượt, lọc trùng |
| Triển khai | Docker, Docker Compose | bản mới | Đóng gói và chạy |
| Triển khai | Caddy | 2.8.4 | Cổng vào cho tên miền API, HTTPS tự động, chuyển `/api` và `/ws` |
| Triển khai | Vercel | | Dựng và phân phối giao diện web từ kho mã trên GitHub |
| Triển khai | Amazon EC2 | 8 GB RAM, vùng Singapore | Chạy toàn bộ backend và cơ sở dữ liệu bằng Docker Compose |
| Triển khai | Amazon S3 | | Lưu CV, ảnh và bản sao lưu cơ sở dữ liệu |
| Triển khai | GitHub Actions | | Chạy kiểm thử, build và cập nhật máy chủ tự động |
| Backend | Spring WebSocket (STOMP, SockJS) | theo Spring Boot 4.0.8 | Đẩy tin nhắn và thông báo tức thì |
| Công cụ | Git, GitHub | | Quản lý mã nguồn |
| Công cụ | HeidiSQL | | Quản lý PostgreSQL |
| Công cụ | Python | 3 | Script kiểm thử API qua Gateway (`backend/tests/`) |

Bảng: Yêu cầu phần mềm

Các dịch vụ bên ngoài được tích hợp: Brevo (gửi email OTP và email thông báo), payOS (thanh toán qua mã VietQR), Google Gemini API (trợ lý AI, so độ gần ngành học với nội dung tin), OpenStreetMap France (nền bản đồ) và Photon (tìm địa chỉ).

## Tổ chức và cấu hình hệ thống

### Cấu trúc thư mục mã nguồn

Mã nguồn đặt trong một repository chung và chia thành hai khối chính. Thư mục `backend/` chứa toàn bộ phía máy chủ gồm API Gateway, Eureka, thư viện chung `common-lib`, tám dịch vụ nghiệp vụ, script database (`init-scripts/`) và script kiểm thử (`tests/`). Thư mục `frontend/` chứa giao diện web React. Mỗi dịch vụ là một module Maven độc lập, bên trong chia lớp controller, service, repository và entity. Thư mục gốc còn có `deploy/` (script triển khai và sao lưu), `docker-compose.yml`, `docker-compose.prod.yml` và `package.json`.

![Cây thư mục mã nguồn của hệ thống ViệcSV](hinh/cay-thu-muc)

### Cấu hình backend

Mỗi dịch vụ có một tệp `application.yml` trong `src/main/resources`, khai báo cổng, địa chỉ database, Kafka, Redis, Eureka và các tham số nghiệp vụ. Các giá trị bí mật không ghi trong `application.yml` mà đặt ngoài mã nguồn:

- Khi chạy trên máy phát triển: tệp `backend/local.properties` (không đưa lên Git), được mỗi dịch vụ nạp qua `spring.config.import`.
- Khi chạy bằng Docker Compose: tệp `.env` ở thư mục gốc (mẫu `.env.example`), docker-compose truyền xuống từng container.

| Cấu hình | Biến (local.properties) | Biến (.env) | Ý nghĩa |
|---|---|---|---|
| Database | `spring.datasource.password` | `DB_PASSWORD` | Mật khẩu PostgreSQL |
| JWT | `app.jwt.secret` | `JWT_SECRET` | Khóa ký token, tối thiểu 32 ký tự |
| Email | `app.mail.brevo-api-key`, `app.mail.from-email` | `BREVO_API_KEY`, `MAIL_FROM_EMAIL` | Gửi email qua Brevo |
| payOS | `app.payment.payos.client-id`, `api-key`, `checksum-key` | `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY` | Tạo mã thanh toán, kiểm tra chữ ký webhook |
| Gemini | `app.ai.gemini.api-key` | `GEMINI_API_KEY` | Trợ lý AI và gợi ý việc làm. Để trống thì hai chức năng này tắt |
| Triển khai | | `SITE_ADDRESS`, `WEB_URL`, `HTTP_PORT`, `HTTPS_PORT` | Tên miền API, địa chỉ web trên Vercel (dùng trong email và cho CORS), cổng mở ra ngoài |
| Lưu tệp | | `S3_BUCKET`, `S3_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` | Nơi lưu CV, ảnh và bản sao lưu trên Amazon S3 |

Bảng: Các biến cấu hình bí mật và triển khai

Một số tham số nghiệp vụ nằm trong `application.yml` của từng dịch vụ. Ví dụ ở identity-service: access token sống 15 phút (`access-token-minutes`), refresh token 7 ngày (`refresh-token-days`), mã OTP hết hạn sau 5 phút, gửi lại cách nhau 60 giây, sai tối đa 5 lần (`app.otp`), thư mục lưu file là `STORAGE_DIR` (mặc định `../uploads`). Địa chỉ database, Kafka, Redis, Eureka đọc từ biến môi trường (`DB_URL`, `KAFKA_SERVERS`, `REDIS_HOST`, `EUREKA_URL`) có giá trị mặc định cho máy phát triển. Mỗi dịch vụ dùng `currentSchema` riêng trong đường dẫn JDBC.

| Thành phần | Cổng |
|---|---|
| API Gateway | 8080 |
| identity-service | 8081 |
| recruitment-service | 8082 |
| chat-service | 8083 |
| notification-service | 8084 |
| payment-service | 8085 |
| review-service | 8086 |
| moderation-service | 8087 |
| assistant-service | 8088 |
| Eureka (eureka-server) | 8761 |
| Web (Vite khi phát triển) | 5173 |

Bảng: Cổng của các thành phần khi chạy trên máy phát triển

API Gateway khai báo các tuyến trong `backend/api-gateway/src/main/resources/application.yml`. Mỗi tuyến dùng địa chỉ `lb://<tên dịch vụ>` (hỏi Eureka rồi chia tải), kèm bộ lọc giới hạn yêu cầu bằng Redis (`RequestRateLimiter`) và bộ ngắt mạch Resilience4j (`CircuitBreaker`, chuyển sang `/fallback` khi dịch vụ không trả lời). Tuyến đăng nhập, đăng ký, gửi OTP, quên mật khẩu được giới hạn chặt hơn (1 yêu cầu mỗi giây, tối đa 10 yêu cầu dồn dập, tính theo địa chỉ IP). Tuyến thông thường 20 yêu cầu mỗi giây, tối đa 60. Tuyến trợ lý AI 1 yêu cầu mỗi giây, tối đa 10, thời gian chờ 90 giây (các tuyến khác chờ tối đa 15 giây).

### Cấu hình frontend

Frontend là ứng dụng React một trang, xây dựng bằng Vite và Tailwind CSS.

- **Proxy:** tệp `frontend/vite.config.ts` chuyển mọi yêu cầu `/api` sang `http://localhost:8080` (API Gateway) khi chạy ở chế độ phát triển, nên web và backend coi như cùng một địa chỉ, không cần bật CORS.
- **Biến môi trường:** web không dùng khóa bí mật. Địa chỉ API gốc đọc từ biến `VITE_API_URL` khi build (tệp `frontend/src/lib/api.ts`), mặc định là `/api` khi chạy ở chế độ phát triển. Trên Vercel biến này trỏ tới `https://api.<tên miền>/api`, nên trình duyệt gọi thẳng tới backend qua Caddy và API Gateway bật CORS cho địa chỉ giao diện. Tệp `vercel.json` trả `index.html` cho các đường dẫn do React Router xử lý.
- **Phiên đăng nhập:** Axios tự gắn `Authorization: Bearer <access token>` vào mọi yêu cầu. Khi gặp lỗi 401, web gọi `POST /api/auth/refresh` đúng một lần dù nhiều yêu cầu cùng hết hạn (vì backend thu hồi mọi phiên nếu một refresh token bị dùng hai lần). Nếu làm mới thất bại, phiên bị xóa và người dùng quay về trang đăng nhập. Mã lỗi `ACCOUNT_LOCKED` làm web chuyển sang trang "Tài khoản bị khóa".
- **Lưu trữ trình duyệt:** chỉ lưu phiên đăng nhập và chế độ sáng, tối trong `localStorage`. Mọi nội dung hiển thị khác đọc từ backend.
- **Cập nhật tức thì:** tin nhắn và thông báo được đẩy tới trình duyệt qua kết nối WebSocket (STOMP trên SockJS) tới `wss://api.<tên miền>/ws`, xác thực bằng access token. Khi có tin nhắn hoặc thông báo mới, giao diện cập nhật số chưa đọc và khung trò chuyện ngay mà không phải hỏi lại máy chủ. Trang thanh toán hỏi trạng thái mỗi 4 giây vì phụ thuộc webhook của payOS.

### Giao tiếp Client-Server bằng REST

Web gọi backend bằng REST/JSON qua API Gateway. Các hàm gọi API tập trung ở `frontend/src/lib/endpoints.ts`. Gateway kiểm tra JWT và phân quyền theo vai trò trước khi chuyển yêu cầu tới dịch vụ. Lỗi trả về dạng `{ "message": "...", "code": "..." }` kèm mã HTTP phù hợp (400, 401, 403, 404, 409, 429). Danh sách dài trả mảng JSON, tổng số dòng nằm trong header `X-Total-Count`.

| Nhóm API (tiền tố `/api`) | Dịch vụ xử lý | Chức năng |
|---|---|---|
| `/auth/**`, `/avatars/**` | identity-service | Đăng ký, OTP, đăng nhập, làm mới phiên, quên và đổi mật khẩu, ảnh đại diện |
| `/student/profile`, `/student/cv`, `/student/cv-builder/**` | identity-service | Hồ sơ sinh viên, CV tải lên, tạo CV trực tuyến |
| `/employer/profile`, `/admin/users/**`, `/admin/companies/**` | identity-service | Hồ sơ doanh nghiệp, quản lý người dùng, xác minh doanh nghiệp |
| `/account/deletion`, `/account/deletion/otp`, `/account/deletion/confirm`, `/admin/deletion-requests` | identity-service | Kiểm tra điều kiện xóa tài khoản, gửi mã xác nhận, xác nhận xóa, danh sách tài khoản đã xóa |
| `/jobs`, `/jobs/page`, `/jobs/{id}`, `/categories`, `/cities`, `/companies/{id}` | recruitment-service | Tìm việc, chi tiết tin, danh mục, trang công ty |
| `/student/applications`, `/student/saved-jobs`, `/student/viewers`, `/student/invites` | recruitment-service | Ứng tuyển, rút hồ sơ, việc đã lưu, lượt xem hồ sơ, lời mời ứng tuyển |
| `/student/recommendations/**`, `/student/job-preferences` | recruitment-service | Gợi ý việc làm thông minh, tùy chỉnh gợi ý |
| `/employer/jobs/**`, `/employer/applications/**`, `/employer/dashboard`, `/employer/stats` | recruitment-service | Đăng, sửa, đóng tin. Duyệt hồ sơ, mời phỏng vấn. Tổng quan, theo dõi tuyển dụng |
| `/employer/candidates/**` | recruitment-service | Tìm ứng viên, xem hồ sơ chi tiết, mời ứng tuyển |
| `/admin/jobs/**`, `/admin/dashboard`, `/admin/stats/**`, `/admin/categories/**`, `/admin/cities/**` | recruitment-service | Kiểm duyệt tin, tổng quan, thống kê, quản lý ngành nghề và địa điểm |
| `/chat/**`, `/support/**`, `/admin/support/**` | chat-service | Nhắn tin, giải trình của tài khoản bị khóa |
| `/notifications/**` | notification-service | Thông báo ở cái chuông, cài đặt email thông báo |
| `/employer/jobs/*/payment`, `/employer/candidate-pass/**`, `/employer/payments/**`, `/admin/payments/**`, `/payments/**` | payment-service | Thanh toán phí đăng tin, mở khóa xem hồ sơ, lịch sử giao dịch, webhook payOS |
| `/student/reviews/**`, `/employer/reviews/**`, `/admin/reviews/**`, `/reviews/**`, `/companies/*/reviews` | review-service | Xác nhận đã làm xong, đánh giá hai chiều, phản hồi, báo cáo đánh giá |
| `/student/jobs/*/report`, `/admin/reports/**`, `/admin/jobs/*/remove`, `/employer/feedback/**`, `/admin/feedback/**` | moderation-service | Báo xấu tin, gỡ tin, góp ý |
| `/student/service-ratings/**`, `/employer/service-ratings/**`, `/admin/service-ratings` | moderation-service | Đánh giá dịch vụ, xem điểm từng dịch vụ |
| `/assistant/**` | assistant-service | Trợ lý AI |
| `/ws` (WebSocket) | chat-service, notification-service | Đẩy tin nhắn và thông báo tức thì |

Bảng: Các nhóm API chính qua API Gateway

Tuyến cuối cùng của Gateway (`/api/**`) chuyển mọi đường dẫn còn lại sang recruitment-service. Các đường dẫn `/internal/**` dùng cho lời gọi giữa các dịch vụ, không đi qua Gateway.

## Hiện thực các chức năng và giao diện

Mọi màn hình dùng chung chế độ sáng, tối và bố cục responsive. Phần này mô tả các màn hình chính theo từng nhóm người dùng. Ảnh chụp màn hình được chèn theo tên tệp ghi trong từng mục.

### Giao diện chung và khách

#### Trang chủ

Trang chủ (`HomePage`) là màn hình đầu tiên của khách và mọi người dùng. Đầu trang là dải hình bìa gồm 4 tấm tự trượt sau 5 giây (dừng khi rê chuột vào, vuốt hoặc kéo để chuyển, có chấm chỉ vị trí và nút mũi tên). Mỗi tấm dẫn tới một chức năng: Danh sách việc làm, Việc gần tôi, đăng ký nhà tuyển dụng (hoặc đăng tin nếu đang là nhà tuyển dụng), Tạo CV. Bên dưới là ô tìm kiếm theo từ khóa, ngành nghề và địa điểm, kèm dải ngành nghề gợi ý. Cột bên trái liệt kê các ngành nghề xếp theo số việc đang tuyển. Các mục "Việc làm tuyển gấp" và "Việc làm nổi bật" có dải chọn thành phố, tối đa 9 thẻ việc làm mỗi mục và nút "Xem thêm" dẫn tới trang tìm việc đã lọc sẵn. Khi sinh viên đăng nhập, trang có thêm mục "Việc làm phù hợp". Cuối trang có lời mời nhà tuyển dụng đăng tin. Màn hình lớn có thêm hai hoạt ảnh hai bên dải tìm kiếm.

![Màn hình trang chủ](anh/trang-chu)

#### Danh sách việc làm và tìm kiếm

Trang "Danh sách việc làm" (`JobListPage`, đường dẫn `/jobs`) cho phép tìm việc theo nhiều tiêu chí: từ khóa, ngành nghề, khu vực (thành phố), mức lương, hình thức làm việc (bán thời gian, thời vụ), loại tin (thường, nổi bật, tuyển gấp) và yêu cầu CV (tất cả, không cần CV, yêu cầu CV). Kết quả sắp xếp theo mới đăng nhất hoặc theo thứ tự ưu tiên loại tin (tuyển gấp, nổi bật, thường). Mỗi trang hiển thị 10 tin (phân trang ở server, số trang nằm trên đường dẫn `?page=`), mỗi tin là một thẻ (`JobCard`) ghi tên, công ty, mức lương, thành phố, hình thức, nhãn loại tin và nhãn "Không cần CV". Đổi bộ lọc thì quay về trang 1. Khi không có kết quả, trang gợi ý bỏ bớt bộ lọc.

![Màn hình danh sách việc làm và tìm kiếm](anh/tim-viec)

#### Việc gần tôi trên bản đồ

Đường dẫn `/jobs/near` dùng chung `JobListPage` ở chế độ bản đồ. Người dùng chọn vị trí bằng nút "Dùng vị trí hiện tại" hoặc "Chọn trên bản đồ", chọn bán kính từ 1 đến 20 km. Hệ thống trả các tin trong bán kính, xếp gần nhất trước, và hiển thị cả danh sách lẫn bản đồ (Leaflet, nền OpenStreetMap France). Các tin có cùng tọa độ được gom thành một ghim lớn ghi số việc. Bấm vào ghim mở danh sách việc tại điểm đó. Chấm xanh là vị trí của người dùng.

![Màn hình việc gần tôi trên bản đồ](anh/viec-gan-toi)

#### Chi tiết tin tuyển dụng

Trang chi tiết (`JobDetailPage`, `/jobs/:id`) hiển thị tiêu đề, công ty, nhãn loại tin, nút "Lưu công việc này", nút "Sao chép liên kết", nút ứng tuyển, mức lương kèm dòng ước tính thu nhập mỗi tuần, bảng "Thông tin chung" (ngành nghề, mức lương, thời gian làm gồm số giờ mỗi ca và số buổi mỗi tuần, ước tính thu nhập, trả lương theo, hình thức làm việc, ca làm việc, số lượng tuyển, ngành học phù hợp, khu vực, hạn nộp, yêu cầu CV), ảnh đính kèm của tin (bấm để phóng to), mô tả công việc, yêu cầu, quyền lợi, từ khóa, bản đồ địa điểm làm việc (có nút chỉ đường mở Google Maps), thẻ công ty kèm điểm đánh giá và danh sách "Việc làm tương tự". Sinh viên đăng nhập thấy thêm khối "Mức độ phù hợp với bạn" (điểm, lý do, điều còn thiếu). Khi bấm ứng tuyển, hộp thoại cho nhập lời nhắn cho nhà tuyển dụng. Tin yêu cầu CV mà sinh viên chưa có CV thì nút "Gửi hồ sơ" bị khóa và dẫn sang trang Hồ sơ. Tin hết hạn hoặc đã nhận đủ người báo rõ và không nhận hồ sơ. Cuối trang có nút "Báo xấu" cho sinh viên.

![Màn hình chi tiết tin tuyển dụng](anh/chi-tiet-tin)

#### Trang công ty

Trang `CompanyPage` (`/companies/:id`) giới thiệu doanh nghiệp: tên, nhãn "Đã xác minh", điểm đánh giá trung bình và số lượt đánh giá, lĩnh vực, quy mô, địa chỉ, liên hệ, danh sách tin đang tuyển. Phần đánh giá hiện các đánh giá công khai của sinh viên về doanh nghiệp (số sao, hai tiêu chí, nhận xét, phản hồi của doanh nghiệp), không ghi tên sinh viên và không hiện ảnh minh chứng.

![Màn hình trang công ty](anh/trang-cong-ty)

#### Đăng ký tài khoản

Trang đăng ký (`RegisterPage`) gồm ba bước. Bước 1: chọn loại tài khoản (Sinh viên hoặc Nhà tuyển dụng), nhập họ tên (hoặc tên cửa hàng, doanh nghiệp), email, số điện thoại, mật khẩu và nhập lại mật khẩu (tối thiểu 8 ký tự), rồi tick ô đồng ý Điều khoản sử dụng và Chính sách bảo mật (hai liên kết mở trang mới để đọc, chưa tick thì nút Tiếp tục bị khóa). Dòng nhắc khuyên sinh viên dùng email trường (đuôi .edu.vn hoặc .udn.vn) để được gắn huy hiệu Sinh viên và được nhà tuyển dụng ưu tiên, đổi thành dòng xanh khi gõ đúng email trường. Email hoặc số điện thoại của tài khoản đã xóa trong 90 ngày gần đây bị từ chối. Bước 2: nhập mã xác thực 6 số gửi qua email. Mã hết hạn sau 5 phút, sai tối đa 5 lần, gửi lại sau 60 giây. Bước 3: thông báo đăng ký thành công. Các lỗi nhập liệu hiển thị ngay dưới ô tương ứng.

![Màn hình đăng ký tài khoản](anh/dang-ky)

#### Đăng nhập

Trang đăng nhập (`LoginPage`) gồm ô email, ô mật khẩu, nút "Đăng nhập", liên kết "Quên mật khẩu" và liên kết sang đăng ký. Tài khoản chưa xác thực email được dẫn tới bước nhập mã. Sau khi đăng nhập, sinh viên vào trang Danh sách việc làm, nhà tuyển dụng vào trang Tổng quan, quản trị viên vào trang Tổng quan quản trị. Tài khoản bị khóa vào trang "Tài khoản bị khóa".

![Màn hình đăng nhập](anh/dang-nhap)

#### Quên mật khẩu

Trang `ForgotPasswordPage` gồm bốn bước: nhập email, nhập mã xác thực, đặt mật khẩu mới (kèm nhập lại), thông báo đã đổi. Hệ thống luôn báo chung chung khi email không tồn tại để không lộ email đã đăng ký. Sau khi đổi, mọi thiết bị bị đăng xuất.

![Màn hình quên mật khẩu](anh/quen-mat-khau)

#### Đổi mật khẩu

Trang `ChangePasswordPage` (`/student/password`, `/employer/password`, `/admin/password`) yêu cầu nhập mật khẩu hiện tại, mật khẩu mới (tối thiểu 8 ký tự, khác mật khẩu cũ) và nhập lại. Có liên kết "Không nhớ mật khẩu hiện tại?" sang luồng quên mật khẩu. Đổi thành công thì các thiết bị khác bị đăng xuất.

![Màn hình đổi mật khẩu](anh/doi-mat-khau)

#### Thông báo

Biểu tượng cái chuông trên thanh đầu trang (`NotificationBell`) hiển thị dấu đỏ khi có thông báo chưa xem, và thông báo mới hiện ngay nhờ kênh WebSocket. Mở ra là tính đã xem. Mỗi thông báo bấm vào mở đúng trang liên quan. Trong khung thông báo có ô bật, tắt "Gửi email khi có việc quan trọng" (mặc định bật).

![Màn hình thông báo](anh/thong-bao)

#### Nhắn tin

Trang `MessagesPage` (`/student/messages`, `/employer/messages`) chia hai phần: danh sách cuộc trò chuyện (kèm số tin chưa đọc) và khung trò chuyện (`ChatThread`). Tin nhắn mới hiện tức thì ở cả hai bên nhờ kênh WebSocket. Mỗi cặp sinh viên và nhà tuyển dụng có một cuộc trò chuyện, chỉ bắt đầu được qua đơn ứng tuyển (sinh viên đã nộp hồ sơ hoặc nhà tuyển dụng đã nhận hồ sơ). Nếu tài khoản bên kia bị khóa hoặc đã xóa thì vẫn đọc được tin cũ nhưng không gửi tiếp được. Số tin chưa đọc hiện trên thanh đầu trang và menu.

![Màn hình nhắn tin](anh/nhan-tin)

#### Trợ lý AI

Nút nổi "Trợ lý AI" (logo ViệcSV trong khung tròn) nằm ở góc dưới bên phải mọi trang của sinh viên và nhà tuyển dụng (ẩn ở trang nhắn tin). Bấm vào mở khung trò chuyện (`AssistantWidget`) với các câu hỏi gợi ý, ô nhập câu hỏi (tối đa 1000 ký tự), nút "Cuộc trò chuyện mới" và nút thu nhỏ. Trợ lý trả lời dựa trên dữ liệu thật (tìm tin đang tuyển, xem chi tiết tin, xem hồ sơ của chính người hỏi), kèm liên kết bấm được tới tin. Mỗi người tối đa 40 câu mỗi ngày. Câu trả lời có thể mất tới nửa phút, khung hiển thị dòng chờ.

![Màn hình trợ lý AI](anh/tro-ly-ai)

#### Hướng dẫn sử dụng

Trang `GuidePage` (`/guide/student`, `/guide/employer`) có mục lục và các bước theo thứ tự thao tác thật của sinh viên (10 mục) và nhà tuyển dụng (11 mục), kèm nút dẫn tới trang liên quan. Ai cũng xem được, không cần đăng nhập. Menu "Hướng dẫn" nằm trên thanh đầu trang.

![Màn hình hướng dẫn sử dụng](anh/huong-dan)

#### Tài khoản bị khóa

Tài khoản bị quản trị viên khóa vẫn đăng nhập được nhưng chỉ vào trang `LockedPage`: hiển thị lý do khóa và khung nhắn tin giải trình với quản trị viên (`SupportChat`). Backend chặn mọi API khác. Khi được mở khóa, trang tự chuyển về bình thường (kiểm tra mỗi 10 giây).

![Màn hình tài khoản bị khóa](anh/tai-khoan-bi-khoa)

### Phân hệ sinh viên

Sinh viên dùng menu bên trái (`DashboardLayout`) gồm: Việc làm phù hợp, Việc đã ứng tuyển, Lượt xem hồ sơ, Tin nhắn, Việc đã lưu, Đánh giá, Hồ sơ của tôi, Tạo CV, Đổi mật khẩu, Xóa tài khoản.

#### Việc làm phù hợp

Trang `RecommendedPage` hiển thị danh sách việc xếp theo điểm phù hợp, mỗi tin có "Phù hợp N%" kèm tối đa 3 lý do và nút "Không quan tâm" (có "Hoàn tác"). Nút "Tùy chỉnh gợi ý" cho chọn ca muốn làm (sáng, chiều, tối, đêm). Điểm gồm hợp ngành (Gemini so theo nghĩa, hoặc bảng từ khóa khi AI không dùng được), cùng thành phố và đúng ca. Tài khoản Tự do không có ngành học nên Gemini so kỹ năng và phần giới thiệu bản thân thay thế. Cuối trang có nút đánh giá dịch vụ gợi ý việc làm.

![Màn hình việc làm phù hợp](anh/sv-goi-y)

#### Việc đã ứng tuyển và rút hồ sơ

Trang `ApplicationsPage` liệt kê các hồ sơ đã nộp, có tab lọc (Tất cả, Đang chờ, Được nhận, Không phù hợp, Đã rút). Mỗi hồ sơ có nhãn trạng thái theo tiến trình (Đã ứng tuyển, Nhà tuyển dụng đã xem, Đã được xem xét, Đã phỏng vấn, Được nhận, Chưa phù hợp), phản hồi của nhà tuyển dụng và nút nhắn tin. Hồ sơ được nhận hiện khối chúc mừng kèm thông tin liên hệ của nhà tuyển dụng. Hồ sơ chưa có kết quả có nút "Rút hồ sơ": hộp xác nhận bắt buộc chọn lý do (đã nhận việc khác, lịch học thay đổi, công việc không như mong đợi, nộp nhầm tin hoặc lý do khác). Mỗi tin chỉ rút được một lần.

![Màn hình việc đã ứng tuyển](anh/sv-ung-tuyen)

#### Lượt xem hồ sơ

Trang `ViewersPage` cho sinh viên biết nhà tuyển dụng nào đã xem hồ sơ ứng tuyển hoặc hồ sơ cá nhân và lúc nào, kèm khối "Lời mời ứng tuyển" với nút mở tin để ứng tuyển.

![Màn hình lượt xem hồ sơ](anh/sv-luot-xem)

#### Việc đã lưu

Trang `SavedJobsPage` liệt kê các tin sinh viên đã lưu bằng nút "Lưu công việc này", cho bỏ lưu, chia trang tại trình duyệt. Chưa lưu tin nào thì có nút dẫn tới trang tìm việc.

![Màn hình việc đã lưu](anh/sv-viec-da-luu)

#### Hồ sơ cá nhân và CV

Trang `ProfilePage` có khối ảnh đại diện (tải lên JPG, PNG, WebP tối đa 2 MB, hoặc dùng hình mặc định), ô "Cho phép nhà tuyển dụng tìm thấy hồ sơ" (mặc định bật), khối "Thông tin cá nhân" và khối CV (`CvManager`: tải lên, xem, thay, xóa file PDF tối đa 5 MB. Có liên kết "Tạo CV trực tuyến"). Mọi ô của khối thông tin đều bắt buộc, đánh dấu bằng dấu sao đỏ: họ tên, số điện thoại, ngày sinh, thành phố đang ở, giới thiệu bản thân và kỹ năng. Theo loại tài khoản có thêm các ô riêng. Sinh viên đăng ký bằng email trường (huy hiệu xanh lá) điền trường, ngành học, năm học. Tài khoản email khác chọn "Bạn là" Đã tốt nghiệp (huy hiệu xanh dương, điền trường, ngành đã học, năm tốt nghiệp) hoặc Tự do (huy hiệu xám, không có các ô này). Hồ sơ phải đủ mọi mục mới ứng tuyển được. Lần đầu lưu mà hồ sơ đã đủ, hộp thoại báo hồ sơ sẽ hiện cho nhà tuyển dụng, với hai nút "Đồng ý hiển thị" và "Tắt hiển thị hồ sơ".

![Màn hình hồ sơ cá nhân](anh/sv-ho-so)

#### Tạo CV trực tuyến

Trang `CvBuilderPage` chia hai phần: bên trái là biểu mẫu điền sẵn từ hồ sơ (họ tên, liên hệ, vị trí mong muốn, mục tiêu, kỹ năng, và các mục nhiều dòng Học vấn, Kinh nghiệm làm việc, Hoạt động, Chứng chỉ, mỗi mục tối đa 12 dòng), chọn một trong ba mẫu (Cổ điển, Hiện đại, Có ảnh). Bên phải là bản xem trước cập nhật sau 0,5 giây ngừng gõ. Ba nút: "Dùng làm CV của tôi" (tạo PDF và thay CV hiện tại), "Xem, tải PDF" và "Lưu nháp".

![Màn hình tạo CV trực tuyến](anh/sv-tao-cv)

#### Báo xấu tin tuyển dụng

Ở cuối trang chi tiết tin, nút "Báo xấu" mở hộp thoại nhập lý do (10 đến 1000 ký tự) gửi cho quản trị viên. Mỗi sinh viên báo một tin một lần, nhà tuyển dụng không biết ai báo. Khách bấm thì được dẫn sang đăng nhập.

![Màn hình báo xấu tin tuyển dụng](anh/sv-bao-xau)

#### Đánh giá của sinh viên

Dùng chung `ReviewsPage` với nhà tuyển dụng (xem mục Đánh giá ở phân hệ nhà tuyển dụng). Trang có ba tab: "Chờ đánh giá", "Bạn đã đánh giá" và "Đánh giá về bạn". Mỗi lần làm việc hiện nhãn tình trạng (Đang làm việc, Nhà tuyển dụng đã xác nhận làm xong kèm hạn bấm theo, Chờ nhà tuyển dụng xác nhận, Đánh giá trước ngày) và nút "Đã làm xong" cho sinh viên. Sau khi hai bên xác nhận, sinh viên đánh giá nhà tuyển dụng bằng số sao, hai tiêu chí (trả lương đúng hẹn, công việc đúng mô tả) và nhận xét. Chấm 1 hoặc 2 sao phải nhận xét từ 30 ký tự và kèm 1 đến 3 ảnh minh chứng. Đánh giá chưa hiện cho bên kia thì ghi "Chưa hiện cho bên kia, hiện khi bên kia đánh giá lại, hoặc ngày ...". Tab "Đánh giá về bạn" liệt kê các đánh giá nhà tuyển dụng viết về mình. Dưới mỗi đánh giá có nút "Phản hồi" (viết một lần) và, với đánh giá từ 3 sao trở xuống, nút "Báo cáo sai sự thật" kèm tường thuật và tối đa 3 ảnh. Đánh giá từ 4 sao không báo cáo được.

![Màn hình đánh giá của sinh viên](anh/sv-danh-gia)

#### Xóa tài khoản

Trang `DeleteAccountPage` (`/student/delete-account`, `/employer/delete-account`, dùng chung) nằm cuối menu. Đầu trang nêu các hậu quả khi xóa: không đăng nhập được nữa, hồ sơ, CV, ảnh đại diện, số điện thoại bị xóa, đánh giá đã viết, tin nhắn và giao dịch được giữ nhưng không còn ghi tên, email và số điện thoại không đăng ký lại được trong 90 ngày, phí đã thanh toán không hoàn lại. Nếu còn việc dang dở (sinh viên đang làm việc, nhà tuyển dụng còn tin đang hiển thị, chờ duyệt, chờ thanh toán hoặc còn sinh viên đang làm việc) thì khối "Chưa xóa được tài khoản" liệt kê lý do kèm liên kết tới mục cần xử lý. Khi không còn vướng gì, người dùng nhập lý do (tối thiểu 10 ký tự), bấm "Gửi mã xác nhận", nhập mã 6 số nhận qua email rồi bấm "Xóa tài khoản vĩnh viễn". Xóa xong web đăng xuất và về trang chủ.

#### Đánh giá dịch vụ

Thành phần `ServiceRating` xuất hiện ở các dịch vụ của hệ thống: hộp thoại thanh toán thành công và trang Lịch sử thanh toán (đăng tin trả phí, gói mở khóa), khung trợ lý AI và trang Việc làm phù hợp. Người dùng chấm 1 đến 5 sao và viết nhận xét, chấm 1 hoặc 2 sao phải nêu lý do từ 10 ký tự. Dịch vụ trả phí đánh giá theo từng giao dịch, dịch vụ dùng hằng ngày đánh giá một lần mỗi ngày.

### Phân hệ nhà tuyển dụng

Menu nhà tuyển dụng gồm: Tổng quan, Tin tuyển dụng, Tìm ứng viên, Theo dõi tuyển dụng, Lịch sử thanh toán, Đánh giá, Tin nhắn, Hồ sơ doanh nghiệp, Góp ý, Đổi mật khẩu, Xóa tài khoản. Tài khoản chưa được xác minh thấy dải thông báo trên mọi trang và bị khóa các mục ngoài Tổng quan, Hồ sơ doanh nghiệp, Góp ý, Đổi mật khẩu (`EmployerLayout`).

#### Tổng quan nhà tuyển dụng

Trang `EmployerDashboard` có đầu trang với ảnh đại diện, tên doanh nghiệp, dấu "Đã xác minh", số tin đang tuyển, số người đã nhận và hai nút "Tìm ứng viên", "Đăng tin". Khối "Việc cần làm" chỉ hiện việc nên xử lý ngay (hồ sơ đang chờ trả lời, tin sắp hết hạn mà chưa đủ người, tin đang chờ duyệt). Khối "Hồ sơ mới" liệt kê hồ sơ gần đây kèm trường, ngành, thời gian và nhãn trạng thái. Cột bên phải là "Tin đang tuyển" (5 tin mới nhất) với thanh đã nhận trên cần tuyển, lượt xem và số hồ sơ chờ.

![Màn hình tổng quan nhà tuyển dụng](anh/ntd-tong-quan)

#### Hồ sơ doanh nghiệp

Trang `CompanyProfilePage` gồm khối ảnh đại diện và khối thông tin doanh nghiệp: tên, lĩnh vực, quy mô, giới thiệu, mã số thuế (hoặc số CCCD của chủ cửa hàng), website, thành phố, địa chỉ, người phụ trách, số điện thoại, email liên hệ. Có nhãn trạng thái xác minh (chưa xác minh, đang chờ, đã xác minh, bị từ chối kèm lý do) và liên kết "Xem trang công khai". Đổi tên hoặc mã số thuế sau khi đã xác minh thì phải được xác minh lại.

![Màn hình hồ sơ doanh nghiệp](anh/ntd-ho-so)

#### Danh sách tin tuyển dụng

Trang `EmployerJobsPage` hiển thị mỗi tin là một thẻ: tên, nhãn loại tin, trạng thái, mức lương, thành phố, hạn nộp kèm "còn N ngày" (tô đỏ khi còn từ 3 ngày), thanh đã nhận trên cần tuyển và nút chính "Ứng viên" kèm số hồ sơ (tin chờ thanh toán thì là "Thanh toán"). Menu thao tác gồm "Sửa tin" (chỉ có với tin chờ duyệt, bị từ chối hoặc chờ thanh toán) và "Đóng tin" hoặc "Hủy tin" (có hỏi lại). Tin đã thanh toán không có nút sửa. Tin bị quản trị viên đóng do vi phạm hiện lý do dưới tin. Các tab lọc theo trạng thái (Tất cả, Đang tuyển, Chờ duyệt, Chờ thanh toán, Hết hạn, Đã đóng, Bị từ chối) hiển thị kèm số lượng. Có nhãn "Tin miễn phí" cho tin dùng lượt miễn phí.

![Màn hình danh sách tin tuyển dụng của nhà tuyển dụng](anh/ntd-tin-tuyen-dung)

#### Đăng và sửa tin tuyển dụng

Trang `JobFormPage` (`/employer/jobs/new`, `/employer/jobs/:id/edit`) gồm: vị trí tuyển dụng, ngành nghề, hình thức làm việc (bán thời gian hoặc thời vụ), ca làm việc (chọn ít nhất một trong sáng, chiều, tối, đêm), mức lương tối thiểu, tối đa và đơn vị (đồng mỗi giờ, ca hoặc tháng), khối "Thời gian làm" (số giờ mỗi ca, bắt buộc khi trả theo giờ, và số buổi mỗi tuần từ đến) kèm dòng "Ước tính thu nhập" tự tính, số lượng cần tuyển, hạn nộp hồ sơ, ngành học phù hợp (không bắt buộc), hồ sơ ứng tuyển (không cần CV hoặc yêu cầu CV), thành phố, địa chỉ làm việc, vị trí ghim trên bản đồ (tìm địa chỉ bằng Photon), mô tả, yêu cầu và quyền lợi (mỗi dòng một ý), ảnh đính kèm (tối đa 5 ảnh, web tự thu nhỏ trước khi tải lên) và loại tin (thường, nổi bật, tuyển gấp, kèm đơn giá mỗi ngày). Khối phí dự kiến tự cập nhật khi đổi hạn nộp, loại tin hoặc ảnh. Gửi xong tin ở trạng thái chờ duyệt. Khi sửa, tin luôn quay về chờ duyệt (form cảnh báo trước). Tin đã thanh toán không sửa được nữa. Tài khoản chưa xác minh bị chặn đăng tin và được dẫn sang hồ sơ doanh nghiệp.

![Màn hình đăng tin tuyển dụng](anh/ntd-dang-tin)

#### Thanh toán phí đăng tin

Sau khi quản trị viên duyệt, tin chuyển sang "Chờ thanh toán". Nhà tuyển dụng bấm "Thanh toán" để mở hộp thoại `PaymentDialog`: mã QR (VietQR do payOS tạo), số tài khoản, chủ tài khoản, số tiền, nội dung chuyển khoản, thời gian còn hiệu lực. Hộp thoại hỏi trạng thái mỗi 4 giây. Khi tiền về hiện "Thanh toán thành công", kèm ô chấm sao đánh giá dịch vụ, và tin hiển thị ngay. Mã hết hạn hoặc bị hủy cũng được báo. Dưới mã QR có dòng nhắc "Thanh toán là bạn đồng ý phí không được hoàn lại" kèm liên kết tới mục Không hoàn phí của Điều khoản sử dụng.

![Màn hình thanh toán phí đăng tin](anh/ntd-thanh-toan)

#### Danh sách ứng viên của tin

Trang `ApplicantsPage` (`/employer/jobs/:id/applicants`) hiển thị hồ sơ đã nộp vào một tin: ảnh đại diện, họ tên, trường, ngành, năm học, thành phố, giới thiệu, kỹ năng, điểm đánh giá, nút "Xem CV" (bản chụp lúc nộp) hoặc "Không có CV". Các tab lọc theo trạng thái (Tất cả, Chưa xem xét, Đã xem xét, Đã phỏng vấn, Đã tuyển dụng, Đã từ chối) kèm số lượng. Nhà tuyển dụng cập nhật trạng thái (Đã xem xét, Đã phỏng vấn), rồi Tuyển dụng hoặc Từ chối kèm phản hồi (không bắt buộc). Nút "Gửi email mời phỏng vấn" mở form thư điền sẵn mẫu để tự sửa (gửi lại cho cùng hồ sơ phải cách nhau tối thiểu 10 phút). Hồ sơ đã tuyển dụng có nút "Xác nhận làm xong, đánh giá". Danh sách xếp Sinh viên trước, rồi Đã tốt nghiệp, rồi Tự do, kèm huy hiệu của từng người. Tin đã nhận đủ số lượng thì không nhận thêm.

![Màn hình danh sách ứng viên của tin](anh/ntd-ung-vien)

#### Tìm ứng viên

Trang `CandidatesPage` (`/employer/candidates`) liệt kê các sinh viên đã bật cho phép tìm thấy hồ sơ, mỗi trang 10 người, thẻ xếp hai cột. Mỗi thẻ có ảnh đại diện, huy hiệu loại tài khoản (Sinh viên, Đã tốt nghiệp, Tự do), ngành, năm, trường, thành phố, điểm đánh giá, có CV hay không, tối đa 6 kỹ năng, dải 4 ca (ca ứng viên muốn làm được tô màu), nhãn "Đã xem". Danh sách luôn xếp Sinh viên trước, rồi Đã tốt nghiệp, rồi Tự do. Ô "Phù hợp với tin" cho chọn một tin đang tuyển để xếp ứng viên theo mức phù hợp kèm lý do, trong cùng một loại tài khoản. Ô nhỏ cạnh tiêu đề cho biết số lượt xem còn lại trong ngày (tối đa 10 hồ sơ mới mỗi ngày) hoặc hạn của gói mở khóa. Hết lượt thì hiện nút "Mở khóa 24 giờ" (thanh toán qua payOS bằng cùng hộp thoại mã QR).

![Màn hình tìm ứng viên](anh/ntd-tim-ung-vien)

#### Hồ sơ ứng viên chi tiết

Trang `CandidateDetailPage` (`/employer/candidates/:id`) hiển thị đầy đủ hồ sơ của ứng viên: thông tin liên hệ, ngày sinh, giới thiệu, kỹ năng, ca muốn làm, đánh giá và nút xem CV hiện tại (CV chỉ mở sau khi hồ sơ đã được mở). Nút "Mời ứng tuyển" cho chọn một tin đang tuyển. Mỗi sinh viên chỉ được mời vào một tin một lần và không được mời vào tin đã ứng tuyển hoặc đã đủ người. Đã xem đủ lượt trong ngày thì trang báo "Hôm nay bạn đã xem đủ 10 hồ sơ".

![Màn hình hồ sơ ứng viên chi tiết](anh/ntd-ho-so-ung-vien)

#### Theo dõi tuyển dụng

Trang `EmployerStatsPage` gồm một dải bốn số (Tin đang tuyển, Lượt xem tin, Hồ sơ nhận được, Đã nhận), biểu đồ cột hồ sơ nhận được trong 30 ngày gần nhất (`ColumnChart`) và bảng "Tiến độ từng tin đang tuyển": lượt xem, số hồ sơ, đã nhận kèm thanh tiến độ, hạn nộp kèm số ngày còn lại và nút "Ứng viên". Màn hình hẹp thì mỗi tin thành một thẻ.

![Màn hình theo dõi tuyển dụng](anh/ntd-theo-doi)

#### Lịch sử thanh toán

Trang `EmployerPaymentsPage` có dải ba số (Tổng đã thanh toán, Giao dịch thành công, Đang chờ thanh toán) và bảng giao dịch (`PaymentTable`): tin hoặc loại giao dịch, số tiền, trạng thái, nội dung chuyển khoản, mã đơn, ngày tạo. Giao dịch đang chờ có nút "Thanh toán tiếp" để mở lại mã QR.

![Màn hình lịch sử thanh toán](anh/ntd-lich-su-thanh-toan)

#### Đánh giá của nhà tuyển dụng

Trang `ReviewsPage` (`/employer/reviews`, dùng chung với sinh viên) có ba tab "Chờ đánh giá", "Bạn đã đánh giá" và "Đánh giá về bạn". Khi sinh viên làm xong hoặc nghỉ việc, nhà tuyển dụng bấm "Đã làm xong". Sinh viên cũng phải bấm, bên nào bấm trước thì bên kia có 7 ngày, quá hạn thì hệ thống tự xác nhận. Việc làm bao lâu cũng được. Sau khi hai bên xác nhận, mỗi bên có 7 ngày để đánh giá. Form đánh giá có số sao chung, hai tiêu chí (đúng giờ, thái độ), nhận xét (bắt buộc từ 30 ký tự khi chấm 1 hoặc 2 sao) và ảnh minh chứng (bắt buộc khi chấm 1 hoặc 2 sao). Đánh giá ẩn cho tới khi cả hai bên cùng đánh giá xong, hết 7 ngày thì hiện đánh giá của bên đã viết. Đánh giá về sinh viên cùng ảnh minh chứng được mọi nhà tuyển dụng xem ở hồ sơ ứng viên để tham khảo. Tab "Đánh giá về bạn" hiện đánh giá của sinh viên về doanh nghiệp, có nút "Phản hồi" và "Báo cáo sai sự thật" như sinh viên. Bấm vào ảnh minh chứng mở hộp xem ảnh lớn.

![Màn hình đánh giá](anh/ntd-danh-gia)

#### Góp ý

Trang `FeedbackPage` cho nhà tuyển dụng gửi góp ý, chọn loại (đề xuất ngành nghề mới, đề xuất địa điểm mới hoặc góp ý khác), nhập nội dung và xem lại các góp ý đã gửi kèm kết quả và phản hồi của quản trị viên. Mỗi tài khoản tối đa 5 góp ý đang chờ. Mục này dùng được cả khi chưa xác minh.

![Màn hình góp ý](anh/ntd-gop-y)

### Phân hệ quản trị viên

Menu quản trị viên gồm: Tổng quan, Thống kê báo cáo, Giao dịch, Kiểm duyệt tin, Báo xấu, Đánh giá, Phản hồi dịch vụ, Ngành nghề, Địa điểm, Góp ý, Người dùng, Tài khoản đã xóa, Giải trình tài khoản bị khóa, Đổi mật khẩu.

#### Tổng quan quản trị

Trang `AdminDashboard` có dải bốn số (Sinh viên, Nhà tuyển dụng, Tin đang tuyển, Lượt ứng tuyển), khối "Tin chờ duyệt" (bấm vào sang Kiểm duyệt), khối "Nhà tuyển dụng chờ xác minh" (nút Xác minh, Từ chối kèm lý do), khối "Doanh thu phí đăng tin" (tổng tiền, số giao dịch đã thanh toán, số tin chờ thanh toán, liên kết sang Giao dịch) và "Top ngành nghề" theo lượt ứng tuyển.

![Màn hình tổng quan quản trị](anh/qt-tong-quan)

#### Kiểm duyệt tin tuyển dụng

Trang `AdminJobsPage` có các tab theo trạng thái, mỗi tin hiển thị đầy đủ nội dung (ngành nghề, hình thức, ca, lương, số lượng, hạn nộp, yêu cầu CV, mô tả, yêu cầu, quyền lợi, vị trí trên bản đồ). Quản trị viên "Duyệt tin" hoặc "Từ chối" (nhập lý do gửi cho nhà tuyển dụng). Tin đã được sửa lại hiện khối màu vàng nêu số mục đã đổi, mỗi mục ghi bản cũ và bản mới. Tab "Đang tuyển" có nút "Gỡ tin" bắt buộc nhập lý do (5 đến 500 ký tự). Tin bị gỡ được đóng hẳn, không sửa hay gửi duyệt lại được và phí đã thanh toán không hoàn lại. Thẻ tin hiện thêm số giờ mỗi ca, số buổi mỗi tuần, ảnh đính kèm và ngành học phù hợp. Tin đã duyệt mà quá hạn nộp mang nhãn "Hết hạn".

![Màn hình kiểm duyệt tin tuyển dụng](anh/qt-kiem-duyet)

#### Quản lý người dùng

Trang `AdminUsersPage` liệt kê người dùng (10 dòng mỗi trang) với cột người dùng, vai trò, trạng thái, ngày tạo. Có ô tìm kiếm và bộ lọc vai trò. Nút "Khóa tài khoản" bắt buộc nhập lý do (tối thiểu 5 ký tự). Tài khoản bị khóa có nút "Mở khóa tài khoản", "Nhắn tin" và "Khóa tin nhắn". Nhà tuyển dụng chờ xác minh được xác minh hoặc từ chối ở trang Tổng quan.

![Màn hình quản lý người dùng](anh/qt-nguoi-dung)

#### Xử lý tin bị báo xấu

Trang `AdminReportsPage` gom theo tin: mỗi tin bị báo là một thẻ ghi tên tin, công ty, trạng thái, số lượt báo. Bên trong liệt kê từng lượt báo (lý do, người báo, ngày). Nút "Gỡ tin" (lý do gửi nhà tuyển dụng) hoặc "Bỏ qua" (ghi chú cho sinh viên đã báo). Có liên kết "Khóa tài khoản". Cả hai quyết định đều gửi thông báo cho người liên quan.

![Màn hình xử lý tin bị báo xấu](anh/qt-bao-xau)

#### Xử lý đánh giá bị báo cáo

Trang `AdminReviewsPage` chỉ hiện các đánh giá bị báo cáo, chia tab "Chờ xử lý", "Đã gỡ", "Giữ lại". Mỗi thẻ ghi người viết đánh giá và người báo cáo (nhà tuyển dụng hoặc sinh viên), tên công việc, hai cột "Đánh giá" (ngày, sao, nhận xét, ảnh minh chứng của người viết nếu có) và "Báo cáo" (ngày, lý do, ảnh minh chứng). Bấm vào ảnh mở hộp xem ảnh lớn có nút chuyển ảnh. Quản trị viên "Gỡ đánh giá" hoặc "Giữ lại" kèm ghi chú cho người báo cáo.

![Màn hình xử lý đánh giá bị báo cáo](anh/qt-danh-gia)

#### Quản lý ngành nghề

Trang `AdminCategoriesPage` (dùng khung `CatalogManager`) cho thêm, đổi tên, xóa ngành nghề. Tên không trùng (không phân biệt hoa thường). Ngành nghề đang có tin dùng thì không xóa được, chỉ đổi tên. Mỗi dòng ghi số tin đang dùng.

![Màn hình quản lý ngành nghề](anh/qt-nganh-nghe)

#### Quản lý địa điểm

Trang `AdminCitiesPage` có cùng giao diện với quản lý ngành nghề, áp dụng cho thành phố: thêm (xếp cuối danh sách), đổi tên (tin và hồ sơ đang dùng đổi theo), xóa (chỉ khi không có tin hoặc hồ sơ dùng).

![Màn hình quản lý địa điểm](anh/qt-dia-diem)

#### Xử lý góp ý

Trang `AdminFeedbackPage` liệt kê góp ý của nhà tuyển dụng theo trạng thái (chờ xem xét, đã tiếp nhận, không tiếp nhận). Với đề xuất ngành nghề hoặc địa điểm, nút "Tiếp nhận" thêm ngay vào danh mục (có thể sửa tên trước). Nút "Không tiếp nhận" kèm phản hồi. Nhà tuyển dụng nhận thông báo kết quả.

![Màn hình xử lý góp ý](anh/qt-gop-y)

#### Giao dịch thanh toán

Trang `AdminPaymentsPage` có dải ba số (Doanh thu phí đăng tin, Giao dịch đã thanh toán, Tổng số giao dịch) và bảng giao dịch của mọi nhà tuyển dụng (300 giao dịch gần nhất), lọc theo trạng thái (đã thanh toán, đang chờ, hết hạn, đã hủy). Cột loại phân biệt phí đăng tin và gói mở khóa xem hồ sơ ("Tìm ứng viên").

![Màn hình giao dịch thanh toán](anh/qt-giao-dich)

#### Thống kê và báo cáo

Trang `AdminStatsPage` (mục "Thống kê, báo cáo") trình bày như một báo cáo hoạt động nội bộ của doanh nghiệp. Phía trên là thanh chọn kỳ báo cáo (7 ngày, 30 ngày, 90 ngày, 12 tháng hoặc từ ngày đến ngày) và hai nút "Xuất Excel", "In báo cáo". Bản báo cáo gồm phần đầu (tên hệ thống, kỳ báo cáo, ngày lập, người lập) và các mục đánh số: I. Chỉ tiêu chính, dạng bảng có cột kỳ này, kỳ trước, chênh lệch và tỉ lệ thay đổi (tin đăng mới, lượt ứng tuyển, người dùng mới chia sinh viên và nhà tuyển dụng, giao dịch, doanh thu). II. Diễn biến theo ngày hoặc tháng, một biểu đồ cột chọn chỉ tiêu cần xem. III. Cơ cấu theo ngành nghề và địa điểm, kèm tỉ trọng. IV. Kết quả tuyển dụng (số lượt theo kết quả, tỉ lệ được nhận) và cơ cấu loại tin, doanh thu bình quân mỗi giao dịch. V. Nhà tuyển dụng tiêu biểu (tỉ lệ nhận) kèm một dòng hiệu quả gợi ý việc làm. Phụ lục là bảng số liệu chi tiết theo kỳ, trên màn hình thu gọn, khi in luôn hiện. Bản in luôn nền trắng (tạm tắt chế độ tối trong lúc in), ẩn thanh đầu trang, menu, bộ chọn kỳ và có chỗ ký của người lập báo cáo. File Excel (.xlsx, tạo bằng thư viện ExcelJS ngay trên trình duyệt) gồm đủ các mục như bản in, có định dạng cột, số và tỉ lệ.

![Màn hình thống kê và báo cáo](anh/qt-thong-ke)

#### Phản hồi dịch vụ

Trang `AdminServiceRatingsPage` có dải số điểm trung bình, số đánh giá và số đánh giá thấp của từng dịch vụ (đăng tin trả phí, mở khóa xem hồ sơ, trợ lý AI, gợi ý việc làm), danh sách nhận xét mới nhất có lọc theo dịch vụ, ghi rõ người đánh giá và vai trò.

#### Tài khoản đã xóa

Trang `AdminDeletionRequestsPage` liệt kê các tài khoản sinh viên, nhà tuyển dụng đã tự xóa: vai trò, mã người dùng, ngày xóa và lý do người dùng nêu. Trang chỉ để xem, không có bước duyệt. Mỗi lần có tài khoản bị xóa, quản trị viên nhận thông báo kèm lý do.

#### Giải trình của tài khoản bị khóa

Trang `AdminSupportPage` (mục "Giải trình tài khoản bị khóa") liệt kê các cuộc trò chuyện giải trình của tài khoản bị khóa. Quản trị viên đọc, trả lời, khóa hoặc mở khóa tài khoản và khóa tin nhắn ngay trong cuộc trò chuyện.

![Màn hình giải trình của tài khoản bị khóa](anh/qt-ho-tro)

## Kiểm thử và đánh giá kết quả

### Phương pháp kiểm thử

Hệ thống được kiểm thử ở mức API và mức giao diện. Mức API dùng các script Python trong thư mục `backend/tests/`. Mỗi script gọi trực tiếp API Gateway như một trình duyệt thật, đăng nhập bằng token của từng vai trò, thực hiện chuỗi thao tác của một chức năng rồi đối chiếu mã trạng thái HTTP, mã lỗi nghiệp vụ và dữ liệu trả về với kết quả mong đợi. Với các bước cần kiểm tra trạng thái trong cơ sở dữ liệu (ví dụ ngày đánh giá, số lượt xem hồ sơ), script đọc thẳng PostgreSQL để đối chiếu. Các script ghi dữ liệu đều tự trả dữ liệu về như cũ sau khi chạy xong. Mức giao diện được kiểm tra bằng cách mở tự động bốn vai trò trên Chrome không giao diện ở ba bề rộng 390 px, 768 px và 1280 px, tìm trang bị tràn ngang hoặc báo lỗi trên console.

Môi trường kiểm thử là máy phát triển chạy đủ 10 tiến trình Java, Kafka, Redis và PostgreSQL như mô tả ở mục môi trường triển khai. Các chức năng gọi dịch vụ ngoài (payOS, Gemini, Brevo) được kiểm thử với dịch vụ thật.

### Kết quả kiểm thử theo nhóm chức năng

| Nhóm chức năng | Script | Nội dung chính | Số mục | Kết quả |
|---|---|---|---|---|
| Đọc dữ liệu qua Gateway | `kiem_thu_doc.py` | 48 API đọc của cả 8 dịch vụ, phân quyền theo vai trò, chặn đường dẫn nội bộ | 48 | Đạt |
| Phân trang | `kiem_thu_phan_trang.py`, `kiem_thu_phan_trang_2.py` | Phân trang ở server, tổng số dòng, đổi trang và bộ lọc | 42 | Đạt |
| Ảnh đại diện | `kiem_thu_anh_dai_dien.py` | Kiểm tra định dạng và dung lượng, ảnh mặc định, quay về mặc định | 22 | Đạt |
| Yêu cầu CV | `kiem_thu_yeu_cau_cv.py` | Chặn ứng tuyển khi tin yêu cầu CV mà hồ sơ chưa có | Chưa ghi số mục | Đạt |
| Sửa tin tuyển dụng | `kiem_thu_sua_tin.py` | Sửa tin quay về chờ duyệt, tin đã tính phí không sửa được nữa, đổi loại tin khi chờ thanh toán, hủy mã thanh toán cũ | 42 | Đạt |
| Gỡ tin | `kiem_thu_go_tin.py` | Quản trị viên gỡ tin vi phạm thì tin bị đóng hẳn, không sửa được, đóng báo xấu liên quan | 19 | Đạt |
| Báo xấu tin | `kiem_thu_bao_xau.py` | Mỗi sinh viên báo một tin một lần, gỡ tin, bỏ qua | Chưa ghi số mục | Đạt |
| Thanh toán payOS | `kiem_thu_thanh_toan.py`, `kiem_thu_lich_su_thanh_toan.py` | Tạo mã QR thật, trạng thái giao dịch, lịch sử, doanh thu | 21 trở lên | Đạt |
| Mở khóa xem hồ sơ | `kiem_thu_mo_khoa_xem_ho_so.py` | Giới hạn 10 hồ sơ mỗi ngày, gói 24 giờ, không mua chồng | 19 | Đạt |
| Tìm ứng viên | `kiem_thu_tim_ung_vien.py` | Hồ sơ hiển thị, xếp theo độ phù hợp, mời ứng tuyển, giới hạn lượt xem | 48 | Đạt |
| Trạng thái hồ sơ | `kiem_thu_trang_thai_ho_so.py` | Đã xem xét, đã phỏng vấn, thư mời qua email, lượt xem hồ sơ | 35 | Đạt |
| Rút hồ sơ | `kiem_thu_rut_ho_so.py` | Rút kèm lý do, chỉ rút một lần mỗi tin, xóa bản chụp CV | 31 | Đạt |
| Gợi ý việc làm | `kiem_thu_goi_y.py` | Chấm điểm, nhánh AI và nhánh bảng từ khóa, không quan tâm, thống kê | 41 | Đạt |
| Tạo CV trực tuyến | `kiem_thu_tao_cv.py` | Điền sẵn từ hồ sơ, ba mẫu ra PDF, thoát ký tự HTML, đặt làm CV | 30 | Đạt |
| Trợ lý AI | `kiem_thu_tro_ly.py` | Gọi Gemini thật, giới hạn 40 câu mỗi ngày, tra dữ liệu | 16 | Đạt |
| Email thông báo | `kiem_thu_email_thong_bao.py` | Gửi email thật qua Brevo, tắt bật theo người dùng | 18 | Đạt |
| Thống kê | `kiem_thu_thong_ke.py`, `kiem_thu_theo_doi.py` | Số liệu theo kỳ đối chiếu với trang kiểm duyệt, theo dõi tuyển dụng | 54 | Đạt |
| Ngành nghề, địa điểm, góp ý | `kiem_thu_dia_diem.py`, `kiem_thu_gop_y.py` | Thêm, đổi tên, xóa, đồng bộ sang identity-service qua Kafka | 69 | Đạt |
| Đánh giá hai chiều | `kiem_thu_hai_ben_xac_nhan.py` | Hai bên cùng xác nhận, quá 7 ngày tự xác nhận, đánh giá ẩn tới khi cả hai viết, hết hạn thì hiện đánh giá một bên | 22 | Đạt |
| Phí theo ngày, đánh giá dịch vụ, ngành học phù hợp | `kiem_thu_cac_y_moi.py` | Phí đăng tin theo số ngày và dung lượng ảnh, đánh giá hai chiều và phản hồi, đánh giá dịch vụ, ngành học phù hợp | 52 | Đạt |
| Xóa tài khoản | `kiem_thu_xoa_tai_khoan.py` | Gửi mã, nhập mã, ẩn danh, chặn đăng ký lại 90 ngày theo email và số điện thoại, chặn khi còn việc dang dở | 18 | Đạt |
| Minh chứng đánh giá | `kiem_thu_minh_chung_danh_gia_thap.py`, `kiem_thu_minh_chung_bao_cao.py` | Ảnh bắt buộc khi chấm 1 đến 2 sao, ảnh kèm báo cáo, quyền xem ảnh (mọi nhà tuyển dụng xem được ảnh kèm đánh giá về sinh viên) | 40 | Đạt |
| Giải trình tài khoản bị khóa | `kiem_thu_giai_trinh.py` | Chỉ tài khoản bị khóa trao đổi được với quản trị viên | 10 | Đạt |
| Chịu lỗi | `kiem_thu_su_co.py` | Tắt notification-service, các dịch vụ khác vẫn chạy, thông báo được giao bù khi bật lại | Chưa ghi số mục | Đạt |

Bảng: Kết quả kiểm thử theo nhóm chức năng

Sau khi tách backend thành 8 dịch vụ (23/10/2026), 19 script và 517 mục kiểm thử được chạy lại ngay khi hệ thống vừa khởi động và đều cho kết quả đúng. Các script ghi dữ liệu được chạy từng lần riêng, mỗi lần chạy xong đều kiểm tra dữ liệu đã được trả về như cũ. Sau các thay đổi ngày 12 đến 14/11/2026 (đánh giá hai chiều, phí theo ngày, xóa tài khoản), các script liên quan được viết lại hoặc sửa theo và chạy lại, đều cho kết quả đúng.

### Kiểm thử giao diện và tương thích thiết bị

Nhóm mở tự động 43 trang của khách, sinh viên, nhà tuyển dụng và quản trị viên ở ba bề rộng màn hình. Kết quả cuối cùng là không còn trang nào tràn ngang hoặc báo lỗi trên console. Lần quét đầu tiên phát hiện 5 trang tràn ngang trên điện thoại do thẻ tin tìm việc và khối liên hệ ở trang công ty, đã được sửa. Chế độ sáng và tối đều được xem bằng ảnh chụp. Cách quét này chỉ phát hiện lỗi tràn và lỗi chạy, không thay được việc người thật dùng thử trên điện thoại.

### Đánh giá kết quả

**Đạt được.** Toàn bộ chức năng bắt buộc của đề tài chạy được qua API và giao diện cho cả ba vai trò. Các quy tắc nghiệp vụ quan trọng (không ứng tuyển một tin hai lần, không nhận vượt số lượng cần tuyển, chỉ nhà tuyển dụng đã xác minh mới đăng tin, tài khoản bị khóa chỉ được giải trình, đánh giá chỉ hiện khi cả hai bên cùng đánh giá xong hoặc hết hạn, không xóa được tài khoản khi còn việc dang dở) đều có mục kiểm thử riêng và được backend chặn ngay cả khi gọi thẳng API mà không qua giao diện. Hệ thống vẫn hoạt động khi một dịch vụ phụ ngừng chạy nhờ kiến trúc hướng sự kiện và bộ ngắt mạch.

**Hạn chế của phần kiểm thử.**

- Chưa có kiểm thử đơn vị JUnit và Mockito trong mã nguồn. Các script hiện kiểm thử hộp đen ở mức API.
- Chưa có bộ kiểm thử Postman và chưa có bài đo tải. Vì vậy chưa có số liệu về số người dùng đồng thời mà hệ thống chịu được.
- Các script phụ thuộc dữ liệu mẫu và dịch vụ ngoài đang hoạt động (payOS, Gemini, Brevo). Gói miễn phí của Brevo giới hạn 300 email mỗi ngày nên một số lần chạy phải giãn cách.
- Chưa thử chuyển khoản thật cho gói mở khóa xem hồ sơ. Luồng này dùng cùng cơ chế với phí đăng tin, phần phí đăng tin đã được thử bằng một giao dịch thật.

## Hướng dẫn sử dụng và triển khai

### Hướng dẫn cài đặt chạy trên máy

**Chạy ở chế độ phát triển.** Cần Java 21, Node.js 20 trở lên, Docker Desktop đang mở, PostgreSQL có database `viecsv` (các schema tạo bằng script trong `backend/init-scripts/microservice/`) và tệp `backend/local.properties` (xem mẫu ở mục cấu hình backend).

1. Mở Terminal ở thư mục gốc dự án, cài thư viện lần đầu: `npm install`.
2. Chạy toàn bộ hệ thống: `npm run dev`. Lệnh này bật Kafka và Redis bằng Docker (`docker compose up -d`), build các dịch vụ bằng Maven, rồi chạy Eureka, API Gateway (cổng 8080), tám dịch vụ (cổng 8081 đến 8088) và web (cổng 5173) trong cùng một Terminal. Nhấn Ctrl + C để tắt.
3. Chờ khoảng 2 đến 3 phút để các dịch vụ khởi động, rồi mở `http://localhost:5173`.
4. Đăng ký tài khoản bằng email thật (mã OTP gửi qua Brevo). Database mới chưa có quản trị viên: tạo quản trị viên bằng script `backend/init-scripts/microservice/tao-admin.sql` (dựng database mới theo `backend/init-scripts/README.md`).

**Triển khai thật.** Giao diện chạy trên Vercel, backend chạy trên Amazon EC2 bằng Docker Compose (xem `docs/07-trien-khai.md`). Toàn bộ backend gồm PostgreSQL, Kafka, Redis, Eureka, API Gateway, 8 dịch vụ và Caddy. Chỉ cổng 80 và 443 mở ra ngoài, database, Kafka, Redis và các dịch vụ chỉ nói chuyện với nhau trong mạng Docker.

1. Giao diện: tạo dự án Vercel từ kho mã GitHub, đặt thư mục gốc là `frontend`, đặt biến `VITE_API_URL` trỏ tới `https://api.<tên miền>/api`. Từ đó mỗi lần có mã mới trên nhánh chính, Vercel tự dựng lại và phát hành.
2. Backend: tạo máy Amazon EC2 8 GB RAM ở vùng Singapore, gắn địa chỉ IP cố định (Elastic IP), mở cổng 80 và 443 cho mọi người, cổng SSH chỉ cho địa chỉ của nhóm. Cài Docker và tải mã nguồn bằng `git clone`.
3. Tên miền: trỏ `api.<tên miền>` về địa chỉ IP cố định của máy.
4. Tạo tệp `.env` từ `.env.example`: điền `SITE_ADDRESS` (`api.<tên miền>`), `WEB_URL` (địa chỉ giao diện trên Vercel), `DB_PASSWORD`, `JWT_SECRET`, khóa Brevo, payOS, Gemini, và thông tin Amazon S3 (`S3_BUCKET`, `S3_REGION`, khóa truy cập).
5. Nạp database: `bash deploy/nap_du_lieu.sh` (xuất dữ liệu trên máy phát triển bằng `bash deploy/xuat_du_lieu.sh`).
6. Chạy hệ thống: `docker compose -f docker-compose.prod.yml --env-file .env up -d --build`. Lần đầu build mất khoảng 5 đến 10 phút, các dịch vụ khởi động thêm 2 đến 3 phút. Caddy tự lấy chứng chỉ HTTPS cho tên miền API.
7. Đặt webhook payOS tại `https://api.<tên miền>/api/payments/payos/webhook`.
8. Sao lưu: `deploy/sao_luu.sh` đặt trong `crontab` chạy mỗi đêm, sao lưu database rồi đẩy lên Amazon S3, giữ 14 bản gần nhất.
9. Cập nhật bản mới: chỉ cần đẩy mã lên nhánh chính. GitHub Actions chạy kiểm thử và build, rồi kết nối SSH vào máy chủ, lấy mã mới và khởi động lại các container bị ảnh hưởng. Các script database mới trong `backend/init-scripts/microservice/` được chạy tay trước khi bật bản mới.

### Hướng dẫn quy trình nghiệp vụ

Phần này tóm tắt các luồng chính cho người dùng. Hướng dẫn đầy đủ có sẵn trên web tại `/guide/student` và `/guide/employer`.

**Quy trình của sinh viên**

1. Đăng ký tài khoản sinh viên, nhập mã OTP gửi qua email, đăng nhập.
2. Vào "Hồ sơ của tôi", điền đủ mọi mục (họ tên, số điện thoại, ngày sinh, thành phố đang ở, giới thiệu, kỹ năng và các mục theo loại tài khoản). Tải CV (PDF, tối đa 5 MB) hoặc dùng mục "Tạo CV" để tạo CV trực tuyến theo một trong ba mẫu.
3. Tìm việc ở "Danh sách việc làm" bằng bộ lọc, ở "Việc gần tôi" trên bản đồ, hoặc xem "Việc làm phù hợp" do hệ thống gợi ý. Bấm "Lưu công việc này" để lưu tin quan tâm.
4. Mở trang chi tiết tin, bấm ứng tuyển, nhập lời nhắn rồi "Gửi hồ sơ" (CV hiện tại được gửi kèm, hoặc không cần nếu tin không yêu cầu).
5. Theo dõi trạng thái ở "Việc đã ứng tuyển" và qua cái chuông. Kiểm tra email (cả mục thư rác) để đọc thư mời phỏng vấn. Cần thì rút hồ sơ kèm lý do. Xem nhà tuyển dụng nào đã xem hồ sơ ở "Lượt xem hồ sơ".
6. Nhắn tin với nhà tuyển dụng sau khi đã nộp hồ sơ vào tin của họ.
7. Khi làm xong hoặc nghỉ việc, bấm "Đã làm xong" ở mục "Đánh giá", rồi đánh giá nhà tuyển dụng trong 7 ngày kể từ khi hai bên đã xác nhận. Xem đánh giá của nhà tuyển dụng ở tab "Đánh giá về bạn" và phản hồi nếu cần. Gặp tin có dấu hiệu lừa đảo thì bấm "Báo xấu". Có thể hỏi trợ lý AI bất cứ lúc nào, và xóa tài khoản ở mục "Xóa tài khoản" khi không còn việc dang dở.

**Quy trình của nhà tuyển dụng**

1. Đăng ký tài khoản nhà tuyển dụng, xác thực email, đăng nhập.
2. Điền đủ "Hồ sơ doanh nghiệp" (kể cả mã số thuế hoặc số CCCD) và chờ quản trị viên xác minh. Trước khi được xác minh chưa đăng tin được.
3. Bấm "Đăng tin mới", điền form (kể cả số giờ mỗi ca, số buổi mỗi tuần), chọn loại tin (thường 1.000 đ, nổi bật 1.500 đ, tuyển gấp 2.000 đ mỗi ngày hiển thị, cộng phí ảnh (mỗi ảnh 1.000 đồng cho mỗi MB, làm tròn lên theo từng ảnh (ảnh dưới 1 MB tính 1 MB), không đăng ảnh thì không tính). Tin thường đầu tiên hiển thị tối đa 7 ngày được miễn phí) rồi gửi duyệt.
4. Chờ quản trị viên duyệt. Tin được duyệt chuyển sang "Chờ thanh toán", bấm "Thanh toán" và quét mã QR để tin hiển thị (tin miễn phí hiển thị ngay khi được duyệt).
5. Mở danh sách ứng viên của tin, xem hồ sơ và CV, cập nhật trạng thái (Đã xem xét, Đã phỏng vấn), gửi email mời phỏng vấn khi cần, rồi Tuyển dụng hoặc Từ chối kèm phản hồi.
6. Dùng "Tìm ứng viên" để tìm sinh viên phù hợp và mời ứng tuyển (10 hồ sơ mới mỗi ngày. Muốn xem thêm thì mua gói mở khóa 24 giờ, 10.000 đ).
7. Theo dõi tiến độ ở "Theo dõi tuyển dụng", xem các khoản đã trả ở "Lịch sử thanh toán". Có thể sửa tin chưa thanh toán (tin quay về chờ duyệt) hoặc đóng tin. Tin đã thanh toán không sửa được và phí không hoàn lại.
8. Khi sinh viên làm xong hoặc nghỉ việc, bấm "Đã làm xong" (sinh viên cũng bấm, bên kia quá 7 ngày thì tự xác nhận), rồi đánh giá sinh viên trong 7 ngày. Xem đánh giá của sinh viên về doanh nghiệp ở tab "Đánh giá về bạn". Gửi góp ý (ví dụ đề xuất ngành nghề mới) ở mục "Góp ý".

**Quy trình của quản trị viên**

1. Đăng nhập, xem "Tổng quan" để biết tin chờ duyệt, nhà tuyển dụng chờ xác minh và doanh thu.
2. Xác minh hoặc từ chối nhà tuyển dụng (từ chối phải nêu lý do), duyệt hoặc từ chối tin tuyển dụng ở "Kiểm duyệt tin".
3. Xử lý "Báo xấu" (gỡ tin hoặc bỏ qua) và "Đánh giá bị báo cáo" (gỡ hoặc giữ lại).
4. Quản lý "Người dùng" (khóa tài khoản phải nhập lý do), trả lời giải trình của tài khoản bị khóa ở "Giải trình tài khoản bị khóa".
5. Quản lý "Ngành nghề", "Địa điểm" và xử lý "Góp ý" của nhà tuyển dụng.
6. Xem "Giao dịch" và "Thống kê, báo cáo". Xuất Excel hoặc in báo cáo khi cần.

<!-- NGUON: frontend/src/App.tsx; frontend/src/pages/**; frontend/src/components/**; frontend/src/lib/api.ts; frontend/src/lib/endpoints.ts; frontend/src/lib/chat.ts; frontend/vite.config.ts; frontend/Caddyfile; frontend/Dockerfile; frontend/package.json; backend/pom.xml; backend/api-gateway/src/main/resources/application.yml; backend/identity-service/src/main/resources/application.yml; backend/recruitment-service/src/main/resources/application.yml; backend/local.properties (chỉ tên biến); .env.example; docker-compose.yml; docker-compose.prod.yml; docs/07-trien-khai.md; docs/00-tong-quan.md -->
