# Tổng quan đồ án: Hệ thống quản lý việc làm bán thời gian dành cho sinh viên

## Mô tả

Hệ thống web kết nối sinh viên cần việc làm bán thời gian với doanh nghiệp, cửa hàng cần tuyển nhân sự thời vụ hoặc bán thời gian.

- **Nhà tuyển dụng:** đăng tin tuyển dụng, quản lý hồ sơ ứng viên, theo dõi quá trình tuyển dụng, đánh giá nhân viên sau khi làm việc.
- **Sinh viên:** tạo hồ sơ cá nhân, tìm việc theo nhiều tiêu chí (vị trí, địa điểm, mức lương, thời gian làm việc), nộp hồ sơ trực tuyến, theo dõi trạng thái ứng tuyển.
- **Quản trị viên:** quản lý tài khoản, kiểm duyệt tin tuyển dụng, thống kê số lượng việc làm, số ứng viên và báo cáo hoạt động.

Giao diện thân thiện, responsive (máy tính, điện thoại, máy tính bảng).

## Chuẩn đầu ra (chức năng bắt buộc)

1. **Ứng dụng web hoàn chỉnh**, chạy ổn định, triển khai được thực tế, dùng tốt trên nhiều thiết bị.
2. **Sinh viên:**
   - Đăng ký, quản lý tài khoản cá nhân
   - Tạo và cập nhật hồ sơ (CV)
   - Tìm việc theo tiêu chí (vị trí, mức lương, địa điểm…)
   - Ứng tuyển trực tuyến, theo dõi trạng thái hồ sơ
3. **Nhà tuyển dụng:**
   - Đăng ký, quản lý tài khoản doanh nghiệp
   - Đăng tin tuyển dụng
   - Quản lý danh sách ứng viên
   - Duyệt và phản hồi hồ sơ ứng tuyển
4. **Quản trị hệ thống:**
   - Quản lý người dùng (sinh viên, nhà tuyển dụng)
   - Quản lý tin tuyển dụng, kiểm duyệt nội dung đăng tải
   - Thống kê số việc làm, ứng viên, lượt ứng tuyển
5. **Cơ sở dữ liệu** đầy đủ, đảm bảo toàn vẹn và bảo mật thông tin.
6. **Tài liệu:** báo cáo khóa luận (phân tích, thiết kế, cài đặt, kiểm thử) và hướng dẫn sử dụng.
7. **Khả năng mở rộng (không bắt buộc, làm sau):** gợi ý việc làm thông minh, chatbot hỗ trợ, tạo CV trực tuyến, phỏng vấn trực tuyến, ứng dụng di động.

## Sản phẩm cần nộp

- Tài liệu khảo sát, phân tích yêu cầu, đặc tả chức năng
- Thiết kế hệ thống: Use Case, Activity Diagram, Sequence Diagram, Class Diagram, thiết kế CSDL
- Mã nguồn hệ thống
- Báo cáo kiểm thử và đánh giá kết quả
- Báo cáo khóa luận và tài liệu hướng dẫn sử dụng

## Kiến trúc (đã chốt)

> **Cập nhật 03/10/2026:** backend đã chuyển từ monolith sang **Microservices + Event-Driven** (3 dịch vụ sau API Gateway, sự kiện qua Kafka). Các gạch đầu dòng bên dưới mô tả quyết định ban đầu; thiết kế hiện tại xem [04-microservice.md](04-microservice.md). Phần web, xác thực JWT, toàn vẹn dữ liệu khi nhận ứng viên vẫn như cũ.

- **Client–Server:** frontend tách riêng, gọi backend qua REST API. Web và app Android dùng chung một backend, một database.
- **Backend là monolith phân lớp** (Controller → Service → Repository), chia module theo nghiệp vụ: `auth`, `student`, `employer`, `job`, `application`, `admin`.
- **Không dùng microservice** (không API Gateway, service discovery, Kubernetes, Kafka…). Microservice chỉ nhắc tới ở phần "hướng phát triển".
- Toàn vẹn dữ liệu: transaction, ràng buộc UNIQUE (ví dụ: một sinh viên không ứng tuyển một tin hai lần), khóa bản ghi khi duyệt ứng viên có giới hạn số lượng.
- Xác thực bằng JWT (stateless).

## Tài khoản và xác thực (đã chốt)

- **Đăng ký, đăng nhập bằng email + mật khẩu**, xác thực email bằng OTP gửi qua Brevo. Dùng được với mọi loại email (Gmail, Yahoo, Outlook, email trường).
- **Quên mật khẩu:** OTP qua email, dùng chung luồng OTP với đăng ký.
- Quy tắc OTP: hết hạn sau 5–10 phút, sai quá 5 lần thì hủy mã, gửi lại cách nhau tối thiểu 60 giây, dùng một lần. Khi email không tồn tại vẫn báo chung chung, không để lộ email nào đã đăng ký.
- **Số điện thoại:** chỉ là trường thông tin trong hồ sơ để nhà tuyển dụng liên hệ. Không dùng để đăng nhập, không xác thực.
- **Tùy chọn nếu còn thời gian:** nút "Đăng nhập bằng Google".
- **Hướng phát triển (không làm):** đăng nhập bằng số điện thoại + OTP SMS (tốn phí mỗi tin, cần đăng ký brandname với nhà mạng).

## Công nghệ

Chốt ngày 26/09/2026, tổng hợp từ các bộ công nghệ nhóm tham khảo. Lấy phần phù hợp với kiến trúc monolith, bỏ phần dành cho microservice.

- **Web:** React 19 + TypeScript + Vite + Tailwind CSS + React Router + Axios, quản lý trạng thái bằng Context API
- **App Android:** React Native (Expo). App tập trung vào sinh viên, nhà tuyển dụng có bản rút gọn, không làm phần quản trị.
- **Backend:** Java 21 + Spring Boot 4 (4.1.1) + Spring Security + Spring Data JPA + Maven. REST API. Dùng bản 4 vì Spring Initializr không còn cung cấp bản 3; cách viết code gần như giống bản 3.
- **Xác thực:** JWT (access token + refresh token), mật khẩu băm bằng BCrypt
- **Database:** PostgreSQL 18, quản lý bằng **HeidiSQL**. Thiết kế: [02-database.md](02-database.md)
- **Thanh toán:** payOS (chuyển khoản qua mã VietQR, tiền vào thẳng tài khoản ngân hàng của nhóm), chốt 05/10/2026
- **Dịch vụ:** Firebase Cloud Messaging (thông báo đẩy lên app), AWS S3 hoặc Cloudinary (lưu CV, ảnh), Brevo (email OTP), Docker + Docker Compose
- **Kiểm thử:** JUnit 5 + Mockito (backend), Postman (API)
- **Quản lý mã nguồn:** Git + GitHub
- **Bản đồ:** Leaflet + nền bản đồ OpenStreetMap France (tên đường tiếng Việt) + tìm địa chỉ bằng Photon, đều miễn phí, không cần key. Không dùng máy chủ tile.openstreetmap.org (một số mạng ở Việt Nam chặn) và CARTO (đã yêu cầu API key). Nút "Chỉ đường" mở Google Maps (không cần key).
- **Tùy chọn nếu còn thời gian:** WebSocket (SockJS + STOMP) cho thông báo realtime trên web, Redis (rate limit gửi OTP, cache), FastAPI (gợi ý việc làm bằng AI)
- **Không dùng** (chỉ nhắc ở phần hướng phát triển): Spring Cloud Gateway, Eureka, Kafka, Kubernetes, MongoDB, WebRTC / Coturn (video call), MFA 2FA
- **Triển khai:** chưa chọn (VPS, Render hoặc EC2)

## Cấu trúc thư mục

```
DoAnTotNghiep/
├── docs/      ghi chú, phân tích, thiết kế
├── web/       giao diện web (React + TypeScript + Vite + Tailwind)
├── database/  script SQL cho PostgreSQL (tạo bảng, dữ liệu mẫu)
├── backend/   Java Spring Boot (đã có API đăng ký, xem backend/README.md)
└── mobile/    (chưa làm) React Native (Expo)
```

Trong `web/src/`:
- `pages/public`, `pages/auth`, `pages/student`, `pages/employer`, `pages/admin`: các màn hình theo vai trò
- `components/`: thành phần dùng chung (Header, layout, JobCard, badge…)
- `context/`: `AuthContext` (đăng nhập), `SavedJobsContext` (việc đã lưu, lấy từ API)
- `assets/`: ảnh gốc (`LogoViecSV.jpg`, `LogoStudent.jpg`, `LogoHr.jpg`) và bản đã xử lý dùng trên web (xóa nền caro, cắt gọn): `logo.png`, `avatar-student.png` (hình đại diện mọi sinh viên), `avatar-employer.png` (hình đại diện mọi nhà tuyển dụng); favicon ở `web/public/favicon.png`
- `lib/endpoints.ts`: các hàm gọi API backend; `types.ts`: kiểu dữ liệu trả về từ API
- Không còn dữ liệu giả: mọi nội dung hiển thị (việc làm, hồ sơ, tin nhắn, thông báo, ngành nghề, thành phố…) đều đọc từ PostgreSQL qua backend. Trình duyệt chỉ lưu phiên đăng nhập và chế độ sáng / tối (localStorage).

## Cách chạy project

Cần Java 21 trở lên, Node.js 20 trở lên, PostgreSQL đang chạy và file `backend/local.properties` (xem [backend/README.md](../backend/README.md)).

Mở Terminal ở thư mục gốc dự án, lần đầu cài thư viện:

```
npm install
```

Các lần sau chỉ cần một lệnh, chạy Kafka và Redis (Docker), Eureka, API Gateway (cổng 8080), ba dịch vụ và web (cổng 5173) trong cùng một Terminal, nhấn Ctrl + C để tắt. Cần Docker Desktop đang mở, database `viecsv` và file `services/local.properties` (xem [04-microservice.md](04-microservice.md)):

```
npm run dev
```

Chờ đến khi các dịch vụ khởi động xong (khoảng 1 phút) rồi mở http://localhost:5173. Đăng nhập bằng tài khoản đã đăng ký (không còn tài khoản mẫu hay nút đăng nhập nhanh). Mã OTP gửi thật qua email (Brevo). Database mới chưa có quản trị viên: xem bước tạo admin trong [02-database.md](02-database.md).

## Ghi chú bản hiện tại

- Toàn bộ web đã đọc và ghi dữ liệu thật qua backend (PostgreSQL), không còn dữ liệu ảo.
- Tên "ViệcSV" chỉ là tên tạm, nhóm đổi tùy ý.
- File CV lưu trong thư mục `backend/uploads` (không đưa lên Git). Khi đưa lên máy chủ thật phải sao lưu thư mục này cùng database.
- Chưa làm: tải logo doanh nghiệp, đánh giá nhân viên (UC22), quản lý danh mục ngành nghề (UC27), gửi email khi hồ sơ được duyệt.

## Tiến độ

> Cập nhật sau mỗi buổi làm việc: đã xong gì, đang làm gì, việc tiếp theo.

- [x] Chốt kiến trúc
- [x] Chốt công nghệ frontend (React + React Native)
- [x] Chốt backend: Java Spring Boot (26/09/2026, thay cho NestJS)
- [ ] Phân tích yêu cầu, vẽ Use Case: [01-use-case.md](01-use-case.md). Sơ đồ use case tổng quát vẽ lại theo hệ thống đã làm (03/10/2026): 32 use case, 4 tác nhân (bỏ tác nhân "Người dùng" và quan hệ kế thừa theo góp ý của giảng viên), 2 hệ thống ngoài (Brevo, OpenStreetMap), xem [01-use-case-diagram.html](01-use-case-diagram.html), ảnh để chèn báo cáo: [01-use-case-diagram.png](01-use-case-diagram.png). Có thêm bản rút gọn 14 use case bám theo đề tài, chờ nhóm duyệt: [01-use-case-diagram-rut-gon.html](01-use-case-diagram-rut-gon.html). Còn chốt với giảng viên dùng bản nào và viết đặc tả từng use case
- [x] Dựng giao diện web cơ bản với dữ liệu mẫu (25/09/2026)
- [x] Thiết kế CSDL phần 1: tài khoản và hồ sơ 3 vai trò (26/09/2026), script trong `database/`
- [x] Thiết kế CSDL phần 2: bảng OTP `email_otps` (26/09/2026), file `database/03_auth.sql`
- [x] Backend: API đăng ký + xác thực email bằng OTP, nối với trang đăng ký trên web (26/09/2026)
- [x] Gửi email OTP thật qua Brevo, người gửi viecsv@gmail.com (26/09/2026). Đã test: thư vào hộp thư chính
- [x] Đăng nhập, làm mới phiên, đăng xuất bằng JWT + refresh token xoay vòng, nối với trang đăng nhập trên web (26/09/2026). Bảng `refresh_tokens` trong `database/04_refresh_tokens.sql`
- [x] Quên mật khẩu 3 bước: nhập email → nhập mã (nhận vé đổi mật khẩu 10 phút, dùng một lần) → đặt mật khẩu mới, đăng xuất khỏi mọi thiết bị (26/09/2026)
- [x] Đổi mật khẩu khi đang đăng nhập (UC09): nhập mật khẩu cũ + mới, thiết bị khác bị đăng xuất (26/09/2026)
- [x] Thiết kế CSDL phần 4: ngành nghề, tin tuyển dụng, ca làm, đơn ứng tuyển, việc đã lưu (26/09/2026), `database/05_jobs.sql` (kèm 6 ngành nghề ban đầu)
- [ ] Thiết kế CSDL: đánh giá nhân viên, thông báo
- [x] Backend + web dùng dữ liệu thật cho cả 3 vai trò (26/09/2026): tìm việc, ứng tuyển, hồ sơ, việc đã lưu; đăng tin, duyệt ứng viên (chặn nhận vượt số lượng); kiểm duyệt tin, xác minh nhà tuyển dụng, khóa tài khoản, thống kê
- [x] Hồ sơ doanh nghiệp (UC17): thông tin, liên hệ, mã số thuế; đổi tên hoặc mã số thuế sau khi đã xác minh thì phải xác minh lại (26/09/2026). Cột `contact_email` thêm bằng `database/07_company_contact.sql`
- [x] Bản đồ và "Việc gần tôi" (26/09/2026): nhà tuyển dụng ghim vị trí khi đăng tin; sinh viên tìm việc trong bán kính 1–20 km quanh vị trí hiện tại hoặc điểm chọn trên bản đồ, sắp gần nhất trước; trang chi tiết tin có bản đồ và nút chỉ đường. Tọa độ thêm bằng `database/08_job_location.sql`
- [x] CV dạng PDF (26/09/2026): sinh viên tải lên / xem / thay / xóa (tối đa 5 MB, kiểm tra đúng là PDF); ứng tuyển tự gửi kèm CV hiện tại và lưu "bản chụp" nên đổi CV sau đó không ảnh hưởng hồ sơ đã nộp; chỉ nhà tuyển dụng của tin đó xem được. Lưu file qua interface `FileStorage` (hiện lưu thư mục `backend/uploads`, đổi sang S3 / Cloudinary chỉ cần viết lớp mới). Cột thêm bằng `database/09_cv_files.sql`
- [x] Gợi ý việc làm (26/09/2026), trang "Gợi ý cho bạn" (trang mặc định của sinh viên): chấm điểm theo quy tắc, 50% hợp lịch rảnh + 25% cùng thành phố + 25% hợp ngành học / kỹ năng (bảng từ khóa trong `RecommendationService`); không gợi ý việc không trùng ca rảnh, khác thành phố, đã ứng tuyển; mỗi việc có điểm % và lý do. Hồ sơ sinh viên có thêm ô "Thành phố đang ở" (cột `city` có sẵn)
- [x] Sinh viên đăng tin tìm việc kèm CV (26/09/2026). Ca làm việc chốt 4 ca: sáng, chiều, tối, đêm (bỏ ca cuối tuần), dùng chung cho tin tuyển dụng, tin tìm việc và lịch rảnh. Tin qua kiểm duyệt của quản trị viên, tối đa 3 tin đang hiển thị / chờ duyệt mỗi sinh viên, tự đính bản chụp CV hiện tại. Trang công khai "Sinh viên tìm việc" (lọc từ khóa, thành phố, ngành nghề, ca) và mục trên trang chủ; chỉ nhà tuyển dụng / quản trị viên xem được email, số điện thoại, CV. Script `database/10_student_posts.sql`
- [x] Chốt ứng viên và nhắn tin (26/09/2026). Sinh viên nhắn được sau khi nộp hồ sơ vào tin của nhà tuyển dụng; nhà tuyển dụng phải chốt ứng viên trước (nút "Chốt ứng viên" trên tin tìm việc, hoặc "Nhận" hồ sơ ứng tuyển), có mục "Ứng viên đã chốt". Mỗi cặp sinh viên - nhà tuyển dụng một cuộc trò chuyện; số tin chưa đọc hiện trên thanh đầu trang và menu. Web hỏi server định kỳ (3 giây khi đang mở cuộc trò chuyện, 20 giây cho số chưa đọc); nâng cấp lên WebSocket nếu còn thời gian. Script `database/11_chat.sql`
- [x] Tin đã nhận đủ người (số đơn "Được nhận" bằng số lượng cần tuyển) không còn hiện ở trang chủ, tìm việc, việc gần tôi, gợi ý, trang công ty; không nhận thêm đơn. Trang chi tiết vẫn mở được (báo "đã tuyển đủ người") để sinh viên đã ứng tuyển xem lại (27/09/2026). Điều kiện nằm chung trong `JobSearch.open`
- [x] Hồ sơ doanh nghiệp bắt buộc thành phố, địa chỉ, người phụ trách, số điện thoại (27/09/2026); lĩnh vực, quy mô, mô tả, mã số thuế, website không bắt buộc. Đăng ký vẫn chỉ cần tên, email, mật khẩu; hồ sơ còn thiếu thì trang Tổng quan của nhà tuyển dụng nhắc "Bổ sung ngay"
- [x] Liên hệ quản trị viên và xử lý tài khoản bị khóa (27/09/2026). Sinh viên, nhà tuyển dụng có mục "Liên hệ quản trị viên" dùng mọi lúc; quản trị viên có "Hỗ trợ người dùng" (hộp thư chung, khóa / mở khóa ngay trong cuộc trò chuyện, nhắn trước từ trang Người dùng). Tài khoản bị khóa vẫn đăng nhập được nhưng chỉ ở trang "Tài khoản bị khóa" để nhắn tin giải trình; backend chặn mọi API khác (`LockedAccountFilter`, kiểm tra trạng thái trong database ở mỗi yêu cầu nên có hiệu lực ngay); mở khóa thì trang tự chuyển về bình thường. Script `database/12_support.sql`
- [x] Thông báo ở cái chuông (UC10, 27/09/2026): dấu đỏ chỉ hiện khi còn thông báo chưa xem, mở chuông là tính đã xem. Sinh viên: hồ sơ được nhận / từ chối, tin tìm việc được duyệt / từ chối, được nhà tuyển dụng chốt, tài khoản được mở khóa. Nhà tuyển dụng: ứng viên mới, tin được duyệt / từ chối, doanh nghiệp được xác minh / từ chối. Quản trị viên: tin tuyển dụng, tin tìm việc mới chờ duyệt. Bấm vào thông báo mở đúng trang liên quan. Script `database/13_notifications.sql`
- [x] Rà soát dữ liệu (27/09/2026): bỏ hết dữ liệu viết cứng trên web. Danh sách thành phố chuyển vào bảng `cities` (API `/api/cities`), các cột thành phố có khóa ngoại tới danh mục; bỏ `data/mock.ts`; nút đăng nhập nhanh chỉ còn ở bản chạy thử. Đã kiểm tra bằng cách thao tác qua API rồi đọc thẳng database. Script `database/14_cities.sql`
- [x] Xóa dữ liệu mẫu (27/09/2026): xóa 11 tài khoản mẫu và 10 tin mẫu khỏi database, chỉ giữ tài khoản tạo tay (phamquanghien648@gmail.com, ninjagarua648@gmail.com, viecsv@gmail.com) và dữ liệu của họ; bỏ nút đăng nhập nhanh. Script mẫu chuyển sang `database/du-lieu-mau/` (không bắt buộc); ngành nghề chuyển vào `05_jobs.sql`; thêm `database/tao-admin.sql` để tạo quản trị viên
- [x] Logo mới (đầu sư tử) cho thanh đầu trang, trang đăng nhập / đăng ký và favicon (27/09/2026)
- [x] Hình đại diện theo vai trò thay cho chữ viết tắt (27/09/2026): sinh viên hình người, nhà tuyển dụng hình tòa nhà; hiện ở thẻ việc làm, thẻ tin tìm việc, trang công ty, chi tiết tin, tin nhắn, hộp thư hỗ trợ và cạnh tên trên thanh đầu trang (component `Avatar`)
- [x] Doanh nghiệp phải được quản trị viên xác minh mới đăng tin tuyển dụng và chốt ứng viên được (27/09/2026): backend chặn (mã lỗi `COMPANY_NOT_VERIFIED`), trang đăng tin báo lý do và dẫn sang Hồ sơ doanh nghiệp; tin đã đăng trước đó giữ nguyên
- [x] Sinh viên phải cập nhật đủ hồ sơ mới ứng tuyển / đăng tin tìm việc được (27/09/2026): bắt buộc số điện thoại, trường, ngành học, năm học, thành phố đang ở, ít nhất 1 buổi rảnh (ngày sinh, giới thiệu, kỹ năng, CV không bắt buộc). Backend chặn (mã `PROFILE_INCOMPLETE`, `StudentProfile.missingForApplying()`), web báo còn thiếu gì và dẫn sang trang Hồ sơ (`lib/profile.ts`); lưu hồ sơ vẫn cho lưu dần
- [x] Khóa tin nhắn, tách riêng khóa tài khoản (27/09/2026): dùng khi sinh viên / nhà tuyển dụng spam, quấy rối quản trị viên. Quản trị viên khóa / mở (có lý do) ở trang Người dùng và hộp thư Hỗ trợ người dùng; người bị khóa không gửi được tin cho quản trị viên nữa (vẫn đọc được, backend chặn, mã `CHAT_LOCKED`), mọi chức năng khác kể cả chat với sinh viên / nhà tuyển dụng vẫn bình thường; có thông báo khi bị khóa / mở. Script `database/15_chat_lock.sql`
- [ ] Dựng app Android (Expo)
- [x] Trang chủ đổi bố cục (03/10/2026): dải tìm kiếm có thêm ô ngành nghề, cột ngành nghề, mục "Việc làm tuyển gấp" (tin sắp hết hạn, lọc theo thành phố); thanh đầu trang có menu thả xuống "Việc làm"
- [x] Đăng ký bắt buộc nhập số điện thoại cho cả sinh viên và nhà tuyển dụng (03/10/2026): lưu thẳng vào hồ sơ (cột `phone` có sẵn, không đổi database), backend kiểm tra cùng quy tắc với số điện thoại trong hồ sơ. Số điện thoại vẫn chỉ để liên hệ, không dùng đăng nhập, không xác thực
- [x] Chuyển backend sang kiến trúc Microservices + Event-Driven (03/10/2026, thay cho monolith; thiết kế, cách chạy, kết quả kiểm thử và hạn chế: [04-microservice.md](04-microservice.md), sơ đồ: [03-kien-truc-microservice.html](03-kien-truc-microservice.html)). Mã nguồn trong thư mục `services/`: Eureka, API Gateway (kiểm tra JWT, RBAC, giới hạn yêu cầu bằng Redis, ngắt mạch) và ba dịch vụ identity, recruitment, communication trao đổi sự kiện qua Kafka. Database mới `viecsv` chia ba schema (script `database/microservice/`). `npm run dev` giờ chạy hệ thống mới; bản monolith giữ trong `backend/`, chạy bằng `npm run dev:monolith`. Chưa làm: WebSocket, Cloudinary / S3, giám sát, đóng gói Docker cho các dịch vụ Java, phân trang
- [x] Hình thức làm việc của tin tuyển dụng (03/10/2026): nhà tuyển dụng chọn "Bán thời gian" (làm lâu dài theo ca) hoặc "Thời vụ" (làm ngắn hạn theo đợt) khi đăng tin, đúng hai hình thức đề tài nêu. Hiện trên thẻ việc làm và trang chi tiết tin, lọc được ở trang tìm việc (`?type=`). Cột `employment_type` trong `recruitment.jobs`, script `database/microservice/03_hinh_thuc_lam_viec.sql`; tin cũ mặc định là bán thời gian. Chỉ làm ở bản microservice, bản monolith trong `backend/` không có trường này
- [x] Trang chi tiết tin tuyển dụng đổi bố cục (03/10/2026): đường dẫn phía trên, khối thông tin và nút ứng tuyển ở đầu trang, bảng "Thông tin chung", từ khoá bấm được, thẻ công ty và "Việc làm tương tự" (cùng ngành nghề) ở cột phải, thanh tóm tắt dính khi cuộn
- [x] Bỏ bảng "Lịch rảnh trong tuần" khỏi hồ sơ sinh viên (03/10/2026, thay cho quyết định ngày 26–27/09): thời gian làm việc (ca, số buổi mỗi tuần) do nhà tuyển dụng ghi trong tin và phần Yêu cầu, sinh viên tự đối chiếu. Hồ sơ để ứng tuyển chỉ còn bắt buộc số điện thoại, trường, ngành học, năm học, thành phố. Gợi ý việc làm đổi cách tính: 50% cùng thành phố + 50% hợp ngành học / kỹ năng. Trang ứng viên của nhà tuyển dụng không còn hiện lịch rảnh. Bảng `student_availabilities` và dữ liệu cũ vẫn giữ trong database, chỉ không dùng tới. Chỉ sửa ở bản microservice
- [x] Xác minh tài khoản nhà tuyển dụng chặt hơn (03/10/2026): mã số thuế là bắt buộc trong hồ sơ doanh nghiệp, nhập mã số thuế công ty (10 số, hoặc 10 số kèm -3 số chi nhánh) hoặc số CCCD 12 số của chủ cửa hàng. Tài khoản chưa xác minh thấy dải thông báo trên mọi trang (còn thiếu thông tin / đang chờ duyệt / bị từ chối kèm lý do) và bị khóa các mục Tin tuyển dụng, Ứng viên đã chốt, Tin nhắn; vẫn dùng được Tổng quan, Hồ sơ doanh nghiệp, Liên hệ quản trị viên, Đổi mật khẩu (`EmployerLayout`). Quản trị viên chỉ thấy và chỉ duyệt được hồ sơ đã đủ thông tin (`Company.missingForVerification()` ở identity-service). Hệ thống chỉ kiểm tra định dạng và không trùng; đối chiếu mã số thuế thật hay không là việc của quản trị viên. Lưu ý: doanh nghiệp đã xác minh mà đổi tên hoặc mã số thuế thì về trạng thái chờ duyệt và cũng bị khóa các mục trên cho tới khi được duyệt lại
- [x] Báo xấu tin tuyển dụng (04/10/2026): nút "Báo xấu" ở cuối trang chi tiết tin, sinh viên nhập lý do (10–1000 ký tự) gửi cho quản trị viên, mỗi sinh viên báo một tin một lần; khách bấm thì sang đăng nhập; nhà tuyển dụng không biết ai báo. Quản trị viên có mục "Báo xấu" (chờ xem xét / đã gỡ tin / đã bỏ qua, có số lượt báo của từng tin): "Gỡ tin" thì tin không còn hiển thị, nhà tuyển dụng nhận lý do, mọi báo xấu đang chờ của tin đó được đóng và sinh viên đã báo được báo kết quả; "Bỏ qua" thì tin giữ nguyên và sinh viên được báo. Thông báo đi qua Kafka như các thông báo khác. Bảng `recruitment.job_reports`, script `database/microservice/04_bao_xau.sql`, mã trong `recruitment-service/.../report`, kiểm thử: `services/kiem-thu/kiem_thu_bao_xau.py`. Chỉ làm ở bản microservice
- [x] Phí đăng tin và thanh toán trực tuyến qua payOS (05/10/2026, theo góp ý của giảng viên: đăng tin phải thu phí để có chi phí duy trì). Ba loại tin: thường 10.000 đ, nổi bật 15.000 đ, tuyển gấp 20.000 đ; nhà tuyển dụng chọn khi đăng. Mỗi tài khoản được miễn phí một tin thường (tin thường đầu tiên được duyệt). Luồng: đăng tin → quản trị viên duyệt → "Chờ thanh toán" → quét mã QR chuyển khoản → tin hiển thị; duyệt trước thu sau nên không phải hoàn tiền. Tìm việc xếp tuyển gấp → nổi bật → thường; mục "Việc làm tuyển gấp" ở trang chủ chỉ lấy tin loại tuyển gấp (trước đây là tin sắp hết hạn); "Việc gần tôi" và "Gợi ý cho bạn" không bị chen. Quản trị viên có tab "Chờ thanh toán" và số doanh thu ở trang Tổng quan. 12 tin mẫu: 4 tin đổi thành tuyển gấp, 4 tin nổi bật để có dữ liệu trình bày; các tin cũ coi như đã thanh toán. Chi tiết và cách cấu hình khóa: [04-microservice.md](04-microservice.md) mục 12. Đã đăng ký payOS (kênh "ViecSV", tài khoản MB), khóa nằm trong `services/local.properties`; tạo mã thanh toán thật đã chạy được. **Còn lại:** chuyển khoản thử một giao dịch thật tới lúc tin hiển thị. Chỉ làm ở bản microservice
