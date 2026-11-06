# Bảng kế hoạch thực hiện chính

**Đề tài:** XÂY DỰNG HỆ THỐNG QUẢN LÝ VIỆC LÀM BÁN THỜI GIAN DÀNH CHO SINH VIÊN

**Sinh viên thực hiện:** Phạm Quang Hiền (22632341) - Phạm Ngọc Đăng (22640201)

**GVHD:** TS. Nguyễn Thị Hồng Lương

*Cập nhật ngày 08/10/2026 (tuần 10) theo hệ thống đã xây dựng.*

| STT | Tuần | Thời gian | Công việc | Giai đoạn |
|---|---|---|---|---|
| 1 | Tuần 01 | 01/08/2026 - 07/08/2026 | 1. Đăng ký đề tài và gặp GVHD (TS. Nguyễn Thị Hồng Lương) để ký xác nhận.<br>2. Khảo sát các website tuyển dụng, tìm việc làm thêm tương tự để nắm quy trình nghiệp vụ của đề tài.<br>3. Xác định và phân tích các chức năng chính của hệ thống cho sinh viên, nhà tuyển dụng và quản trị viên.<br>4. Lên kế hoạch thực hiện đề tài trong vòng 15 tuần (thêm bảng kế hoạch dự phòng).<br>5. Nghiên cứu kiến trúc Client - Server, kiến trúc Microservices, Event-Driven và các công nghệ liên quan. | Thu thập và phân tích yêu cầu |
| 2 | Tuần 02 | 08/08/2026 - 14/08/2026 | 1. Xác định các nhóm tác nhân (khách, sinh viên, nhà tuyển dụng, quản trị viên) và các chức năng chính của hệ thống.<br>2. Phân tích yêu cầu chi tiết và thiết kế luồng nghiệp vụ chính: đăng ký, đăng tin, kiểm duyệt, ứng tuyển, duyệt hồ sơ.<br>3. Lựa chọn công nghệ phù hợp: Spring Boot, Spring Cloud và Kafka cho backend, React cho frontend, PostgreSQL cho cơ sở dữ liệu. | Phân tích yêu cầu |
| 3 | Tuần 03 - Tuần 04 | 15/08/2026 - 28/08/2026 | 1. Xây dựng kiến trúc tổng thể cho hệ thống (Client - Server, backend Microservices + Event-Driven: API Gateway, Eureka, ba dịch vụ identity, recruitment, communication, trao đổi sự kiện qua Kafka; mỗi dịch vụ phân lớp Controller - Service - Repository, RESTful API).<br>2. Thiết kế cơ sở dữ liệu PostgreSQL, mỗi dịch vụ một schema riêng (sơ đồ ERD, khóa chính, khóa ngoại, ràng buộc toàn vẹn dữ liệu).<br>3. Vẽ các sơ đồ Use Case, Activity Diagram, Sequence Diagram, Class Diagram.<br>4. Thiết kế giao diện người dùng (UI/UX) responsive cho máy tính, điện thoại, máy tính bảng.<br>5. Thiết kế cơ chế xác thực và bảo mật (JWT access token và refresh token, mã hóa mật khẩu BCrypt, xác thực email bằng OTP, phân quyền theo vai trò). | Thiết kế |
| 4 | Tuần 05 | 29/08/2026 - 04/09/2026 | 1. Khởi tạo dự án: API Gateway, Eureka, ba dịch vụ Spring Boot, Kafka và Redis (Docker), frontend React và cơ sở dữ liệu PostgreSQL.<br>2. Hiện thực chức năng đăng ký, đăng nhập, xác thực email bằng mã OTP (Brevo), khôi phục mật khẩu và đổi mật khẩu.<br>3. Hiện thực chức năng quản lý hồ sơ sinh viên (thông tin cá nhân, trường, ngành học, kỹ năng, tải lên CV dạng PDF).<br>4. Hiện thực chức năng quản lý hồ sơ doanh nghiệp của nhà tuyển dụng. | Hiện thực |
| 5 | Tuần 06 - Tuần 07 | 05/09/2026 - 18/09/2026 | 1. Hiện thực chức năng đăng tin tuyển dụng và kiểm duyệt tin của quản trị viên.<br>2. Hiện thực chức năng tìm kiếm, lọc việc làm theo từ khóa, khu vực, ngành nghề, mức lương, ca làm và tìm việc gần vị trí trên bản đồ.<br>3. Hiện thực chức năng ứng tuyển trực tuyến kèm CV và theo dõi trạng thái hồ sơ.<br>4. Hiện thực chức năng quản lý danh sách ứng viên, duyệt và phản hồi hồ sơ ứng tuyển (giới hạn theo số lượng cần tuyển).<br>5. Báo cáo tiến độ Giữa kỳ (Đợt 1) cho giảng viên hướng dẫn. | Hiện thực |
| 6 | Tuần 08 - Tuần 10 | 19/09/2026 - 09/10/2026 | 1. Hiện thực chức năng sinh viên đăng tin tìm việc và nhà tuyển dụng chốt ứng viên; nhắn tin giữa sinh viên và nhà tuyển dụng.<br>2. Hiện thực hệ thống thông báo trên web và gửi email khi có việc quan trọng (hồ sơ được duyệt, ứng viên mới, tin được duyệt…).<br>3. Hiện thực chức năng quản trị hệ thống: quản lý người dùng (khóa tài khoản), xác minh nhà tuyển dụng, xử lý báo cáo tin vi phạm, quản lý danh mục ngành nghề và địa điểm, xử lý góp ý của nhà tuyển dụng.<br>4. Hiện thực thu phí đăng tin (tin thường, nổi bật, tuyển gấp) và thanh toán trực tuyến qua payOS; lịch sử thanh toán và danh sách giao dịch.<br>5. Hiện thực đánh giá sinh viên sau khi làm việc (nhà tuyển dụng đánh giá, sinh viên phản hồi), báo cáo đánh giá sai sự thật kèm ảnh minh chứng.<br>6. Hiện thực thống kê, báo cáo cho quản trị viên (theo khoảng thời gian, xuất CSV) và theo dõi quá trình tuyển dụng cho nhà tuyển dụng.<br>7. Hiện thực trợ lý AI hỗ trợ sinh viên và nhà tuyển dụng (Gemini), trang hướng dẫn sử dụng, ảnh đại diện.<br>8. Báo cáo tiến độ Giữa kỳ (Đợt 2) cho giảng viên hướng dẫn. | Hiện thực |
| 7 | Tuần 11 - Tuần 12 | 10/10/2026 - 23/10/2026 | 1. Rà soát và hoàn thiện giao diện web responsive (máy tính, máy tính bảng, điện thoại), chế độ sáng / tối; chỉnh sửa theo góp ý của GVHD.<br>2. Cập nhật bộ sơ đồ thiết kế theo hệ thống đã xây dựng: Use Case và đặc tả use case, Activity Diagram, Sequence Diagram, Class Diagram, thiết kế cơ sở dữ liệu (ba schema), sơ đồ kiến trúc.<br>3. Thử nghiệm thanh toán thật qua payOS từ đầu đến cuối.<br>4. Chức năng mở rộng, thực hiện nếu còn thời gian: ứng dụng Android bằng React Native (Expo) cho sinh viên và thông báo đẩy (Firebase Cloud Messaging); lưu trữ CV, hình ảnh trên dịch vụ đám mây (AWS S3 hoặc Cloudinary); nhắn tin thời gian thực bằng WebSocket. | Hiện thực |
| 8 | Tuần 13 - Tuần 14 | 24/10/2026 - 06/11/2026 | 1. Đóng gói toàn bộ hệ thống bằng Docker, Docker Compose (API Gateway, Eureka, ba dịch vụ, Kafka, Redis, PostgreSQL, web) và thiết lập môi trường triển khai.<br>2. Kiểm thử đơn vị (Unit Test với JUnit 5, Mockito), kiểm thử API qua API Gateway (Postman và bộ script kiểm thử tự động) và kiểm thử hệ thống (System Test).<br>3. Kiểm tra ràng buộc toàn vẹn dữ liệu, kiểm thử bảo mật (xác thực, phân quyền tại Gateway và tại từng dịch vụ), kiểm thử khả năng chịu lỗi (giới hạn yêu cầu, ngắt mạch khi một dịch vụ ngừng) và đo tải hệ thống (Load Test).<br>4. Sửa lỗi và cải tiến hệ thống dựa trên kết quả kiểm thử. | Kiểm thử hệ thống |
| 9 | Tuần 15 | 07/11/2026 - 13/11/2026 | 1. Triển khai hệ thống lên môi trường máy chủ thực tế (VPS chạy Docker Compose, tên miền, HTTPS).<br>2. Hoàn thiện toàn bộ tài liệu Báo cáo Khóa luận tốt nghiệp và tài liệu hướng dẫn sử dụng theo đúng chuẩn.<br>3. Chuẩn bị slide thuyết trình và dựng video demo các chức năng của sản phẩm.<br>4. Báo cáo nghiệm thu sản phẩm với GVHD và hoàn tất khóa luận. | Triển khai hệ thống |

## Các công nghệ được sử dụng trong kế hoạch thực hiện trên

| Nhóm | Công nghệ sử dụng |
|---|---|
| Backend | Java 21, Spring Boot 4<br>Spring Cloud: API Gateway, Eureka (danh bạ dịch vụ), bộ ngắt mạch (Resilience4j)<br>Spring Security (JWT access token + refresh token, mật khẩu băm BCrypt)<br>Spring Data JPA (Hibernate), Maven<br>Apache Kafka (trao đổi sự kiện giữa các dịch vụ)<br>RESTful API, kiến trúc Microservices + Event-Driven; mỗi dịch vụ phân lớp Controller → Service → Repository |
| Frontend | React 19, TypeScript, Vite<br>Tailwind CSS 4, Axios, React Router<br>Leaflet, OpenStreetMap (bản đồ, tìm việc gần vị trí) |
| Database | PostgreSQL (dữ liệu chính, mỗi dịch vụ một schema riêng), quản lý bằng HeidiSQL<br>Redis (giới hạn số yêu cầu tại API Gateway, trạng thái khóa tài khoản, đếm lượt xem tin và lượt hỏi trợ lý AI) |
| Service | Brevo (gửi email mã OTP và email thông báo)<br>payOS (thanh toán phí đăng tin bằng mã VietQR)<br>Google Gemini (trợ lý AI)<br>Docker, Docker Compose (chạy Kafka, Redis; đóng gói và triển khai toàn hệ thống) |
| Mở rộng (nếu còn thời gian) | React Native (Expo), ứng dụng Android<br>Firebase Cloud Messaging (thông báo đẩy lên ứng dụng di động)<br>AWS S3 hoặc Cloudinary (lưu trữ đám mây CV, hình ảnh)<br>WebSocket: SockJS, STOMP (nhắn tin, thông báo thời gian thực) |

## Kiến trúc hệ thống

Project dùng mô hình Client - Server, trong đó backend theo kiến trúc Microservices + Event-Driven.

**1. Client - Server (tổng thể):**

- Client: web React, là ứng dụng một trang (SPA) chạy trên trình duyệt. Ứng dụng Android (React Native) là phần mở rộng.
- Server: các dịch vụ Spring Boot đứng sau một API Gateway, cung cấp REST API trả dữ liệu dạng JSON.
- Database: PostgreSQL, chỉ backend được truy cập.
- Frontend và backend tách riêng, giao tiếp qua HTTP. Mọi yêu cầu từ client đi qua API Gateway.

**2. Backend: Microservices + Event-Driven.** Backend gồm các thành phần:

- API Gateway: cổng vào duy nhất; định tuyến, kiểm tra JWT và vai trò, giới hạn số yêu cầu (đếm bằng Redis), ngắt mạch khi một dịch vụ không trả lời.
- Eureka: danh bạ dịch vụ; các dịch vụ tự đăng ký khi khởi động, Gateway tra ở đây để chuyển yêu cầu.
- identity-service: tài khoản, đăng nhập, hồ sơ sinh viên và doanh nghiệp, CV, ảnh đại diện, quản lý người dùng.
- recruitment-service: tin tuyển dụng, tìm kiếm, ứng tuyển, chốt ứng viên, đánh giá, phí đăng tin và thanh toán, kiểm duyệt, thống kê, danh mục, trợ lý AI.
- communication-service: nhắn tin, thông báo, gửi email.
- Kafka: các dịch vụ báo sự kiện cho nhau (thay đổi tài khoản và hồ sơ, yêu cầu tạo thông báo, yêu cầu gửi email) thay vì gọi trực tiếp. Chỉ hai chỗ cần câu trả lời ngay mới gọi REST nội bộ.
- Mỗi dịch vụ sở hữu một schema riêng trong PostgreSQL và không đọc bảng của dịch vụ khác; dữ liệu cần dùng chung được giữ bản sao, cập nhật qua sự kiện.

Bên trong mỗi dịch vụ chia 3 lớp:

- Controller: nhận yêu cầu HTTP, kiểm tra dữ liệu đầu vào, trả kết quả;
- Service: xử lý nghiệp vụ (luật ứng tuyển, duyệt tin, thanh toán, khóa tài khoản…), quản lý transaction;
- Repository: đọc, ghi database qua Spring Data JPA.

**3. Đặc điểm đi kèm:**

- Stateless: xác thực bằng JWT, server không lưu phiên, nên mỗi dịch vụ chạy được nhiều bản song song khi cần mở rộng.
- Chịu lỗi: một dịch vụ ngừng thì các dịch vụ khác vẫn hoạt động; sự kiện chờ trong Kafka cho tới khi dịch vụ nhận hoạt động lại.
- Chia theo ba miền nghiệp vụ (tài khoản, tuyển dụng, liên lạc). Ứng tuyển, nhận ứng viên và thanh toán nằm chung một dịch vụ để giữ được transaction. Tách nhỏ hơn (ví dụ dịch vụ thanh toán riêng) để ở phần hướng phát triển.
