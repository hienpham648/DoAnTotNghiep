# CHƯƠNG 3: PHÂN TÍCH THIẾT KẾ

## Mô hình kiến trúc hệ thống và công nghệ sử dụng

Hệ thống ViệcSV được xây dựng theo kiến trúc **Microservices kết hợp Event-Driven**. Phía người dùng là một ứng dụng web React tách riêng, giao tiếp với backend qua REST API và nhận tin nhắn, thông báo tức thì qua kênh WebSocket. Backend gồm tám dịch vụ Spring Boot độc lập đứng sau một API Gateway. Các dịch vụ trao đổi dữ liệu với nhau bằng sự kiện qua Kafka và bằng lời gọi REST nội bộ khi cần câu trả lời tức thì. Mỗi dịch vụ sở hữu một schema riêng trong cơ sở dữ liệu PostgreSQL và bên trong được phân lớp Controller, Service, Repository.

![Sơ đồ kiến trúc hệ thống ViệcSV](hinh/kien-truc-he-thong)

### Các thành phần của hệ thống

#### Ứng dụng web (Client)

Ứng dụng web viết bằng React 19, TypeScript, Vite và Tailwind CSS, dùng React Router để điều hướng, Axios để gọi API và Context API để quản lý trạng thái đăng nhập. Giao diện dùng được trên máy tính, máy tính bảng và điện thoại. Trình duyệt chỉ lưu phiên đăng nhập và chế độ sáng, tối. Mọi dữ liệu nghiệp vụ đều đọc từ backend. Bản đồ dùng thư viện Leaflet với nền bản đồ OpenStreetMap France, ô tìm địa chỉ dùng dịch vụ Photon. Tin nhắn và thông báo được máy chủ đẩy tới trình duyệt tức thì qua kết nối WebSocket (STOMP trên SockJS). Ứng dụng web được dựng và phân phối bởi Vercel, gọi thẳng tới tên miền API của backend.

#### Caddy

Caddy là máy chủ duy nhất mở cổng ra ngoài trên máy chủ backend (cổng 80 và 443). Caddy chuyển mọi yêu cầu có đường dẫn `/api/*` và kết nối WebSocket `/ws` sang API Gateway, và tự lấy, gia hạn chứng chỉ HTTPS cho tên miền API (dạng `api.<tên miền>`). Các tệp tĩnh của ứng dụng React không còn do Caddy phục vụ mà do Vercel phân phối, nên trình duyệt gọi thẳng tới tên miền API và API Gateway bật CORS cho địa chỉ của giao diện.

#### API Gateway

API Gateway (Spring Cloud Gateway, cổng 8080) là điểm vào duy nhất của backend và chỉ nằm trong mạng Docker. Gateway đảm nhiệm các việc sau.

- **Định tuyến theo đường dẫn:** mỗi nhóm đường dẫn `/api/...` được chuyển tới một dịch vụ thông qua địa chỉ `lb://<tên dịch vụ>` do Eureka cung cấp. Ví dụ `/api/auth/**` và `/api/student/profile` tới identity-service.`/api/chat/**` tới chat-service.`/api/notifications/**` tới notification-service.`/api/assistant/**` tới assistant-service. Các đường dẫn thanh toán tới payment-service. Đánh giá tới review-service. Báo xấu và góp ý tới moderation-service. Mọi API còn lại tới recruitment-service.
- **Kiểm tra JWT:** access token được kiểm tra chữ ký HMAC-SHA256, thời hạn, người phát hành và loại token. Yêu cầu không có token hợp lệ bị chặn ngay tại Gateway.
- **Phân quyền theo vai trò (RBAC):** vai trò lấy từ claim `role` của token. Đường dẫn `/api/student/**` chỉ dành cho `student`, `/api/employer/**` cho `employer`, `/api/admin/**` cho `admin`.`/api/chat/**`, `/api/support/**` và `/api/assistant/**` dành cho sinh viên và nhà tuyển dụng. Một số đường dẫn công khai: đăng ký, đăng nhập, quên mật khẩu, xem danh sách và chi tiết tin tuyển dụng, trang công ty, danh mục ngành nghề và thành phố, xem ảnh đại diện, và webhook của payOS (không có token, dịch vụ thanh toán tự kiểm tra chữ ký).
- **Giới hạn yêu cầu:** bộ lọc `RequestRateLimiter` đếm bằng Redis. Các API nhạy cảm (đăng nhập, đăng ký, gửi lại OTP, quên mật khẩu) được giới hạn chặt hơn theo địa chỉ IP (1 yêu cầu mỗi giây được cấp lại, tối đa 10 yêu cầu dồn dập). Các tuyến thông thường cho phép 20 yêu cầu mỗi giây, dồn dập tối đa 60. Tuyến trợ lý AI giới hạn 1 yêu cầu mỗi giây, tối đa 10.
- **Ngắt mạch (Resilience4j):** mỗi tuyến có `CircuitBreaker` với thời gian chờ 15 giây. Dịch vụ không trả lời thì Gateway chuyển sang `/fallback` và báo "hệ thống đang bận". Tuyến trợ lý AI có thời gian chờ riêng 90 giây vì câu trả lời của AI chậm.
- **Chặn đường dẫn nội bộ:** mọi đường dẫn không thuộc `/api/**` (trong đó có `/internal/**`) bị từ chối, nên các API nội bộ giữa dịch vụ không thể gọi từ bên ngoài.

#### Eureka (danh bạ dịch vụ)

Eureka Server (cổng 8761) lưu danh sách các bản dịch vụ đang chạy. Mỗi dịch vụ tự đăng ký khi khởi động. Gateway và lớp gọi nội bộ hỏi Eureka để biết địa chỉ cần gọi, nhờ đó thêm hoặc bớt bản chạy của một dịch vụ không phải sửa cấu hình.

#### Tám dịch vụ nghiệp vụ

Tám dịch vụ đều là ứng dụng Spring Boot 4 (Java 21), dùng Spring Security, Spring Data JPA và đăng ký với Eureka.

| Dịch vụ | Cổng | Trách nhiệm | Schema |
|---|---|---|---|
| identity-service | 8081 | Đăng ký, đăng nhập, OTP, JWT và refresh token, đổi và quên mật khẩu. Hồ sơ sinh viên (ba loại Sinh viên, Đã tốt nghiệp, Tự do), hồ sơ doanh nghiệp, xác minh nhà tuyển dụng. CV tải lên và tạo CV trực tuyến (PDF). Ảnh đại diện. Quản lý người dùng, khóa và mở khóa tài khoản. Xóa tài khoản bằng mã OTP, ẩn danh dữ liệu, chặn đăng ký lại 90 ngày | identity |
| recruitment-service | 8082 | Tin tuyển dụng (kèm số giờ mỗi ca, số buổi mỗi tuần, ước tính thu nhập, ảnh đính kèm), tìm việc, ứng tuyển và trạng thái hồ sơ, mời phỏng vấn qua email, việc đã lưu, gợi ý việc làm, tìm ứng viên và mời ứng tuyển, kiểm duyệt tin, danh mục ngành nghề và địa điểm, theo dõi tuyển dụng, thống kê | recruitment |
| chat-service | 8083 | Nhắn tin giữa sinh viên và nhà tuyển dụng (đẩy tin tức thì qua WebSocket), giải trình của tài khoản bị khóa với quản trị viên | chat |
| notification-service | 8084 | Thông báo ở cái chuông (đẩy tức thì qua WebSocket), gửi email thông báo và email mã OTP qua Brevo, cài đặt nhận email | notification |
| payment-service | 8085 | Phí đăng tin (tính theo số ngày hiển thị và dung lượng ảnh), gói mở khóa xem hồ sơ 24 giờ, tạo mã thanh toán và nhận webhook từ payOS, lịch sử giao dịch, doanh thu | payment |
| review-service | 8086 | Lần làm việc, xác nhận đã làm xong của hai bên, đánh giá hai chiều (ẩn tới khi cả hai viết xong), phản hồi đánh giá, báo cáo đánh giá kèm ảnh minh chứng | review |
| moderation-service | 8087 | Báo xấu tin tuyển dụng, gỡ tin vi phạm, góp ý của nhà tuyển dụng, đánh giá dịch vụ | moderation |
| assistant-service | 8088 | Trợ lý AI cho sinh viên và nhà tuyển dụng (gọi Gemini, tra dữ liệu qua REST nội bộ). Không có cơ sở dữ liệu | (không có) |

Bảng: Các dịch vụ nghiệp vụ của hệ thống

Tin tuyển dụng và đơn ứng tuyển được đặt chung trong recruitment-service để thao tác nhận ứng viên (kiểm tra số lượng cần tuyển, cập nhật trạng thái) nằm trọn trong một giao dịch cơ sở dữ liệu.

#### Kafka

Kafka (chế độ KRaft, một nút) là hàng đợi sự kiện giữa các dịch vụ. Bên phát gửi sự kiện sau khi dữ liệu của mình đã thay đổi. Bên nhận tự xử lý, nên bên phát không phải biết ai quan tâm và không bị chậm khi bên nhận tạm ngừng (sự kiện được giữ lại và xử lý bù khi dịch vụ chạy lại). Tên topic được định nghĩa trong lớp `Topics` của thư viện dùng chung `common-lib`.

| Topic | Bên phát | Bên nhận | Nội dung |
|---|---|---|---|
| identity.user | identity | chat, notification | Tài khoản được tạo, đổi tên, khóa, mở khóa |
| identity.student | identity | recruitment, chat, moderation, review | Hồ sơ sinh viên thay đổi (kể cả trạng thái cho phép nhà tuyển dụng tìm thấy hồ sơ) |
| identity.company | identity | recruitment, chat, moderation, review | Hồ sơ doanh nghiệp thay đổi, được xác minh hoặc từ chối |
| recruitment.city | recruitment | identity, chat | Danh mục thành phố được thêm, đổi tên, xóa |
| recruitment.work | recruitment | review | Nhà tuyển dụng nhận một hồ sơ, bắt đầu một lần làm việc |
| payment.paid | payment | recruitment | Phí đăng tin hoặc gói mở khóa đã được thanh toán |
| notification.requested | identity, recruitment, payment, review, moderation | notification | Yêu cầu tạo thông báo (và email nếu là loại quan trọng) cho một người dùng |
| email.requested | identity, recruitment | notification | Yêu cầu gửi email: mã OTP, thư mời phỏng vấn |

Bảng: Các topic Kafka, bên phát và bên nhận

Các dịch vụ cần dữ liệu của dịch vụ khác (ví dụ tên và trường của sinh viên) giữ một **bản sao chỉ đọc** được cập nhật từ các sự kiện `identity.student`, `identity.company`, nên không phải gọi sang identity-service ở mỗi yêu cầu.

#### Redis

Redis dùng cho các việc cần truy cập nhanh và có thời hạn tự hết:

- Gateway đếm yêu cầu để giới hạn tốc độ.
- Danh sách tài khoản bị khóa (khóa `viecsv:locked:<mã người dùng>`): identity-service ghi, mọi dịch vụ đọc.
- recruitment-service đếm lượt xem tin (một người xem lại trong 30 phút chỉ tính một lượt) và đếm số hồ sơ ứng viên nhà tuyển dụng đã mở trong ngày.
- assistant-service đếm số câu hỏi mỗi ngày của từng người dùng và lưu ngữ cảnh cuộc trò chuyện có thời hạn.

#### PostgreSQL

Cơ sở dữ liệu PostgreSQL 18 dùng một database tên `viecsv`, chia thành bảy schema: `identity`, `recruitment`, `chat`, `notification`, `payment`, `review` và `moderation` (assistant-service không có database). Mỗi dịch vụ kết nối với `currentSchema` của riêng mình và chỉ đọc ghi schema đó. Giữa các schema không có khóa ngoại. Mối liên hệ được giữ bằng mã (ví dụ `user_id`) và bằng các bản sao cập nhật qua sự kiện. Toàn vẹn dữ liệu trong từng dịch vụ được đảm bảo bằng giao dịch và ràng buộc UNIQUE.

#### Kho file

Các tệp do người dùng tải lên (CV, ảnh đại diện, ảnh tin tuyển dụng, ảnh minh chứng báo cáo và đánh giá, bản chụp CV khi ứng tuyển) được lưu qua giao diện `FileStorage` của `common-lib`. Hệ thống có hai cách cài đặt. Cài đặt `LocalFileStorage` lưu vào thư mục trên ổ đĩa, dùng khi chạy thử trên máy cá nhân (đường dẫn đặt bằng biến `STORAGE_DIR`). Cài đặt lưu lên Amazon S3 dùng khi triển khai thật, chọn bằng cấu hình môi trường. Cơ sở dữ liệu chỉ lưu khóa của tệp nên đổi nơi lưu không phải sửa mã nghiệp vụ. Các dịch vụ identity, recruitment và review dùng kho này. Nhờ tệp nằm trên Amazon S3, máy chủ backend không giữ dữ liệu tệp và việc sao lưu tệp do dịch vụ của Amazon đảm nhiệm.

#### Dịch vụ bên ngoài

| Dịch vụ | Dùng để | Bên gọi |
|---|---|---|
| Brevo | Gửi email mã OTP, email thông báo, thư mời phỏng vấn | notification-service |
| payOS | Tạo mã thanh toán VietQR, nhận webhook báo tiền về | payment-service |
| Gemini (Google AI) | Trợ lý AI. Vector hóa nội dung (embedding) để gợi ý việc làm và tìm ứng viên | assistant-service, recruitment-service |
| OpenStreetMap France, Photon | Nền bản đồ, tìm địa chỉ | Trình duyệt |

Bảng: Các dịch vụ bên ngoài

### Cách các dịch vụ giao tiếp

Hệ thống dùng hai cách giao tiếp giữa dịch vụ, chọn theo nhu cầu.

**Đẩy tức thì tới trình duyệt (WebSocket).** Tin nhắn và thông báo được chat-service và notification-service đẩy tới trình duyệt qua kết nối WebSocket dùng giao thức STOMP trên SockJS, nên người nhận thấy ngay mà không phải tải lại. Trình duyệt kết nối thẳng tới tên miền API (đường dẫn `/ws`) và xác thực bằng access token của mình. Khi có thông báo mới, notification-service nhận sự kiện từ Kafka rồi đẩy tới đúng người nhận.

**Sự kiện (bất đồng bộ qua Kafka).** Dùng khi bên phát không cần chờ kết quả: thông báo cho người dùng, đồng bộ hồ sơ, báo thanh toán thành công, báo bắt đầu một lần làm việc. Ví dụ khi payOS báo tiền về, payment-service ghi giao dịch rồi phát `payment.paid`, recruitment-service nhận và cho tin hiển thị. Nếu recruitment-service đang tạm dừng, sự kiện được giữ lại và xử lý khi chạy lại.

**REST nội bộ (đồng bộ).** Dùng khi cần câu trả lời ngay. Lời gọi đi tới các đường dẫn `/internal/...` (ví dụ `/internal/billing/jobs/{id}` để payment-service hỏi giá và trạng thái tin, `/internal/reviews/student-stats` để recruitment-service lấy điểm đánh giá, `/internal/assistant/...` để assistant-service tra tin và hồ sơ). Lớp `InternalClient` trong `common-lib` đảm nhiệm: hỏi Eureka địa chỉ một bản đang chạy, đặt thời gian chờ ngắn, bọc bộ ngắt mạch. Dịch vụ kia không trả lời thì báo lỗi 503 "Hệ thống đang bận" ngay, còn lỗi 4xx của dịch vụ kia được chuyển nguyên cho người dùng. Các đường dẫn `/internal/**` bị Gateway chặn nên chỉ gọi được trong mạng nội bộ.

### Bảo mật

- **Mật khẩu** được băm bằng BCrypt. Đăng ký và quên mật khẩu xác thực qua mã OTP gửi email (hết hạn sau 5 phút, tối đa 5 lần nhập sai, gửi lại cách nhau 60 giây).
- **JWT:** khi đăng nhập, identity-service cấp access token (hiệu lực 15 phút, chứa vai trò trong claim `role`) và refresh token (hiệu lực 7 ngày, xoay vòng: mỗi lần làm mới được cấp token mới). Vé đổi mật khẩu là token riêng với claim `token_use` khác, không dùng thay access token được. Xác thực là stateless, không lưu phiên ở máy chủ.
- **Kiểm tra hai lớp:** Gateway kiểm tra token và vai trò ở cổng vào. Mỗi dịch vụ tự kiểm tra lại token và quyền trên dữ liệu của mình (ví dụ chỉ nhà tuyển dụng sở hữu tin mới xem được CV của ứng viên).
- **LockedAccountFilter:** tài khoản bị khóa vẫn đăng nhập được nhưng chỉ gọi được `/api/auth/**` và `/api/support/**` (giải trình với quản trị viên). Mọi API khác trả 403 kèm mã `ACCOUNT_LOCKED`. Trạng thái khóa đọc từ Redis ở mỗi yêu cầu nên khóa hoặc mở khóa có hiệu lực ngay trên toàn hệ thống.
- **Chống lạm dụng:** giới hạn tốc độ tại Gateway, giới hạn số câu hỏi AI mỗi ngày, kiểm tra loại tệp tải lên bằng các byte đầu của tệp, kiểm tra chữ ký webhook của payOS.
- Gateway tắt CSRF vì API dùng token trong header, không dùng cookie.

### Triển khai thực tế

Hệ thống được triển khai tách thành hai phần.

**Giao diện web trên Vercel.** Thư mục `frontend` được nối với kho mã trên GitHub. Mỗi lần có mã mới trên nhánh chính, Vercel tự dựng lại giao diện và phát hành. Giao diện dùng địa chỉ dạng `<tên>.vercel.app`, có HTTPS sẵn. Trình duyệt gọi thẳng tới tên miền API (một biến cấu hình của giao diện) chứ không đi qua bộ chuyển tiếp của Vercel, để các câu trả lời lâu của trợ lý AI không bị cắt và kết nối WebSocket nối thẳng được.

**Backend trên Amazon EC2.** Toàn bộ backend chạy trên một máy EC2 8 GB RAM ở vùng Singapore bằng Docker Compose (tệp `docker-compose.prod.yml`). Chỉ container Caddy mở cổng 80 và 443, các container còn lại chỉ giao tiếp trong mạng Docker. Mỗi dịch vụ Java được giới hạn bộ nhớ đống (khoảng 190 đến 300 MB) và đặt múi giờ Việt Nam. Nhóm Security Group của máy chỉ mở cổng 80, 443 cho mọi người và cổng SSH cho địa chỉ của nhóm. Máy dùng một địa chỉ IP cố định (Elastic IP) để tên miền API trỏ vào.

| Nhóm | Container | Ghi chú |
|---|---|---|
| Hạ tầng | postgres | PostgreSQL 18, dữ liệu trong volume `postgres-data`, có kiểm tra sức khỏe |
| Hạ tầng | kafka | Apache Kafka 3.9.1, chế độ KRaft |
| Hạ tầng | redis | Redis 7, giới hạn bộ nhớ 128 MB |
| Hạ tầng | eureka | Danh bạ dịch vụ |
| Cổng vào | api-gateway | Chỉ trong mạng Docker, bật CORS cho địa chỉ giao diện trên Vercel |
| Dịch vụ nghiệp vụ | identity-service, recruitment-service, chat-service, notification-service, payment-service, review-service, moderation-service, assistant-service | 8 container, tệp tải lên lưu trên Amazon S3 |
| Cổng ra ngoài | caddy | HTTPS tự động cho tên miền API, chuyển `/api` và `/ws` sang Gateway |

Bảng: Các container của hệ thống khi triển khai

Khóa bí mật (mật khẩu database, khóa JWT, khóa Brevo, payOS, Gemini, khóa truy cập S3) nằm trong tệp `.env` trên máy chủ, không đưa lên Git. Địa chỉ webhook của payOS trỏ về tên miền API. Hệ thống dùng khoảng 4,3 GB RAM nên máy 8 GB là đủ.

**Tích hợp và triển khai liên tục (CI/CD).** Nhóm dùng GitHub Actions. Mỗi lần đẩy mã lên nhánh chính, quy trình tự động chạy kiểm thử và build backend, giao diện, rồi nếu đạt thì kết nối SSH vào máy chủ, lấy mã mới và khởi động lại các container bị ảnh hưởng. Nhờ đó cập nhật hệ thống không phải làm tay.

**Sao lưu.** Tập lệnh `deploy/sao_luu.sh` chạy mỗi đêm bằng lịch của hệ điều hành, sao lưu database PostgreSQL rồi đẩy bản sao ra Amazon S3 ở ngoài máy chủ, giữ 14 bản gần nhất. Tệp tải lên đã nằm sẵn trên S3. Các tập lệnh `deploy/xuat_du_lieu.sh` và `deploy/nap_du_lieu.sh` hỗ trợ xuất và nạp dữ liệu khi chuyển máy chủ.

### Giám sát

Mỗi dịch vụ có điểm kiểm tra sức khỏe để Docker và Compose biết dịch vụ còn sống, và nhật ký của từng container xem được bằng lệnh của Docker. Hệ thống chưa có giám sát tập trung bằng Prometheus và Grafana, mục này ghi ở hướng phát triển.

<!-- NGUON: docker-compose.prod.yml; frontend/Caddyfile; backend/api-gateway/src/main/resources/application.yml; backend/api-gateway/src/main/java/vn/viecsv/gateway/SecurityConfig.java, ResilienceConfig.java; backend/common-lib/src/main/java/vn/viecsv/common/events/Topics.java, client/InternalClient.java, security/LockedAccountFilter.java, LockedAccounts.java, storage/FileStorage.java, JwtConstants.java; backend/*/src/main/resources/application.yml; EventConsumer/ReplicaConsumer/PaymentEventConsumer/CityConsumer các dịch vụ; identity-service Notifications.java, EmailSender.java; frontend/src/lib/geo.ts, components/map/MapParts.tsx -->
