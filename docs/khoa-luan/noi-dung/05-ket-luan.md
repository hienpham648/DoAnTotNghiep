# CHƯƠNG 5: KẾT LUẬN VÀ HƯỚNG PHÁT TRIỂN

## Kết quả đạt được

Đề tài đã xây dựng được hệ thống web ViệcSV kết nối sinh viên cần việc làm bán thời gian với doanh nghiệp, cửa hàng cần tuyển nhân sự. Hệ thống gồm ứng dụng web React và backend gồm 8 dịch vụ Spring Boot (identity, recruitment, chat, notification, payment, review, moderation, assistant) đứng sau API Gateway, trao đổi sự kiện qua Kafka, mỗi dịch vụ dùng một schema PostgreSQL riêng, đóng gói bằng Docker Compose. Giao diện được triển khai trên Vercel, backend trên một máy Amazon EC2 8 GB ở vùng Singapore, tệp tải lên lưu trên Amazon S3. Bảng dưới đối chiếu kết quả với chuẩn đầu ra của đề tài.

| Yêu cầu | Kết quả |
|---|---|
| Ứng dụng web hoàn chỉnh, chạy ổn định, triển khai được thực tế, dùng được trên nhiều thiết bị | Đã hoàn thành. Web responsive (máy tính, máy tính bảng, điện thoại), có sáng, tối. Đã triển khai thật: giao diện trên Vercel, backend và cơ sở dữ liệu trên Amazon EC2 bằng Docker Compose, tệp trên Amazon S3, cập nhật tự động bằng GitHub Actions, sao lưu mỗi đêm ra ngoài máy chủ. |
| Sinh viên: đăng ký, quản lý tài khoản cá nhân | Đã hoàn thành. Đăng ký có xác thực email bằng OTP, đăng nhập bằng JWT, quên và đổi mật khẩu, ảnh đại diện, tự xóa tài khoản bằng mã xác nhận. Ba loại tài khoản sinh viên (Sinh viên, Đã tốt nghiệp, Tự do). |
| Sinh viên: tạo và cập nhật hồ sơ (CV) | Đã hoàn thành. Hồ sơ cá nhân, tải CV PDF, tạo CV trực tuyến với 3 mẫu và xuất PDF. |
| Sinh viên: tìm việc theo tiêu chí (vị trí, mức lương, địa điểm...) | Đã hoàn thành. Lọc theo từ khóa, ngành nghề, khu vực, mức lương, hình thức, loại tin, yêu cầu CV. Việc gần tôi trên bản đồ. Gợi ý việc làm thông minh. |
| Sinh viên: ứng tuyển trực tuyến, theo dõi trạng thái hồ sơ | Đã hoàn thành. Ứng tuyển kèm CV, theo dõi trạng thái theo tiến trình, rút hồ sơ, xem nhà tuyển dụng đã xem hồ sơ, thông báo ở cái chuông và email. |
| Nhà tuyển dụng: đăng ký, quản lý tài khoản doanh nghiệp | Đã hoàn thành. Hồ sơ doanh nghiệp kèm quy trình xác minh của quản trị viên. |
| Nhà tuyển dụng: đăng tin tuyển dụng | Đã hoàn thành. Đăng, sửa, đóng tin, kèm số giờ mỗi ca, số buổi mỗi tuần và ước tính thu nhập. Ba loại tin có phí tính theo số ngày hiển thị và dung lượng ảnh, thanh toán qua payOS (mỗi tài khoản miễn phí một tin thường). |
| Nhà tuyển dụng: quản lý danh sách ứng viên, duyệt và phản hồi hồ sơ | Đã hoàn thành. Cập nhật trạng thái hồ sơ, tuyển dụng hoặc từ chối kèm phản hồi, mời phỏng vấn qua email, tìm ứng viên và mời ứng tuyển, theo dõi quá trình tuyển dụng. |
| Quản trị: quản lý người dùng | Đã hoàn thành. Khóa, mở khóa tài khoản (bắt buộc nêu lý do), xác minh nhà tuyển dụng. |
| Quản trị: quản lý tin tuyển dụng, kiểm duyệt nội dung | Đã hoàn thành. Duyệt, từ chối, gỡ tin. Xử lý tin bị báo xấu và đánh giá bị báo cáo. Quản lý ngành nghề, địa điểm, góp ý. |
| Quản trị: thống kê số việc làm, ứng viên, lượt ứng tuyển | Đã hoàn thành. Thống kê theo khoảng thời gian, biểu đồ, xuất CSV, in PDF, xem giao dịch. |
| Cơ sở dữ liệu đầy đủ, toàn vẹn, bảo mật | Đã hoàn thành. PostgreSQL, mỗi dịch vụ một schema, ràng buộc khóa ngoại và UNIQUE, transaction và khóa bản ghi khi nhận ứng viên. Mật khẩu băm bằng BCrypt. JWT access token và refresh token xoay vòng. |
| Tài liệu: báo cáo khóa luận, hướng dẫn sử dụng | Báo cáo khóa luận này. Hướng dẫn sử dụng có trang riêng trên web cho sinh viên và nhà tuyển dụng. |
| Mở rộng: gợi ý việc làm thông minh, chatbot hỗ trợ, tạo CV trực tuyến | Đã hoàn thành cả ba (Gemini cho trợ lý AI và so độ gần ngành học với nội dung tin). |
| Mở rộng: phỏng vấn trực tuyến, ứng dụng di động | Không thực hiện, ghi ở hướng phát triển. Nhà tuyển dụng mời phỏng vấn bằng email. |

Bảng: Đối chiếu kết quả với chuẩn đầu ra của đề tài

Ngoài các yêu cầu trên, hệ thống còn có nhắn tin giữa sinh viên và nhà tuyển dụng, đánh giá hai chiều sau khi làm việc (hai bên cùng xác nhận đã làm xong, đánh giá ẩn tới khi cả hai viết xong) kèm các cơ chế hạn chế đánh giá sai sự thật (đánh giá thấp phải có ảnh minh chứng, phản hồi và báo cáo đánh giá), đánh giá dịch vụ, báo xấu tin tuyển dụng, góp ý của nhà tuyển dụng, email thông báo, tin nhắn và thông báo tức thì qua WebSocket.

Về kiểm thử, nhóm đã viết các script Python gọi API qua Gateway (thư mục `backend/tests/`) cho từng nhóm chức năng và đã chạy trong quá trình phát triển. Kết quả chi tiết được trình bày ở mục Kiểm thử và đánh giá kết quả của Chương 4.

## Hạn chế

- **Một máy chủ.** Toàn bộ backend chạy trên một máy Amazon EC2 bằng Docker Compose, máy ngừng thì backend ngừng. Chưa có nhiều bản dịch vụ trên nhiều máy. Tệp tải lên và bản sao lưu nằm trên Amazon S3 nên dữ liệu vẫn khôi phục được khi máy hỏng.
- **Chưa giám sát tập trung.** Hiện chỉ có kiểm tra tình trạng (health check) của từng dịch vụ và nhật ký của container. Chưa có Prometheus, Grafana hay log tập trung.
- **Kiểm thử chưa đầy đủ.** Kiểm thử hiện là các script gọi API. Trong mã nguồn chưa có kiểm thử đơn vị JUnit, chưa có bộ kiểm thử Postman và chưa có bài đo tải để đánh giá hiệu năng.
- **Đánh giá sai sự thật chỉ xử lý bằng báo cáo.** Hệ thống không tự phát hiện đánh giá sai. Người bị đánh giá phải báo cáo kèm tường thuật và ảnh, quản trị viên quyết định dựa trên lời và ảnh của hai bên. Một bên bấm "Đã làm xong" khi bên kia chưa đi làm thì bên kia chỉ có cách báo cáo đánh giá. Việc làm bán thời gian kéo dài nhiều tháng chỉ được đánh giá một lần, khi kết thúc.
- **Loại tài khoản tự khai.** Loại Đã tốt nghiệp và Tự do do người dùng tự chọn nên hệ thống không kiểm chứng được. Chỉ huy hiệu Sinh viên được kiểm chứng, nhờ mã OTP gửi về email trường (đuôi .edu.vn hoặc .udn.vn).
- **Thanh toán đơn giản.** Phí đã thanh toán không được hoàn lại trong mọi trường hợp và hệ thống không xuất hóa đơn, nội dung này được ghi trong Điều khoản sử dụng. Tin đã thanh toán không sửa được nữa, muốn đổi nội dung thì đóng tin và đăng tin mới.
- **Hạn chế của kiến trúc sự kiện.** Sự kiện được phát sau khi ghi database nhưng không cùng transaction, nên nếu Kafka ngừng quá 2 phút đúng lúc phát thì sự kiện có thể mất (chưa dùng mẫu Outbox). Bên nhận xử lý "ít nhất một lần" nên hiếm khi một thông báo bị tạo hai lần. Thao tác cần hai dịch vụ (ví dụ gỡ tin bị báo xấu) không nằm trong một transaction và chưa dùng saga. Nếu bước sau lỗi thì người dùng bấm lại để hoàn tất.
- **Một số hạn chế khác.** Lần làm việc tới review-service qua Kafka nên có thể chậm một chút mới hiện ở mục Đánh giá. Email OTP gửi qua Kafka nên nếu Brevo lỗi, người dùng không thấy báo lỗi ngay mà phải bấm "Gửi lại mã". API nội bộ `/internal/**` không yêu cầu token, dựa vào việc Gateway không cho bên ngoài gọi vào và các dịch vụ nằm trong mạng riêng.
- **Phụ thuộc dịch vụ miễn phí.** Trợ lý AI dùng gói miễn phí của Gemini nên mỗi câu trả lời mất khoảng 7 đến 25 giây, có hạn mức mỗi ngày và nội dung gửi đi có thể được nhà cung cấp dùng để cải thiện mô hình. Email Brevo gói miễn phí giới hạn 300 email mỗi ngày.

## Hướng phát triển

- **Giám sát:** Spring Actuator, Prometheus và Grafana để theo dõi tình trạng dịch vụ và có số liệu cho bài đo tải, kèm nhật ký tập trung.
- **Kiểm thử và đo tải:** bổ sung JUnit 5 và Mockito cho backend, Postman cho API và bài đo tải.
- **Đánh giá định kỳ:** với việc làm bán thời gian dài hạn, cho đánh giá theo từng kỳ (ví dụ mỗi 30 ngày) thay vì một lần khi kết thúc.
- **Thanh toán:** gia hạn hoặc nâng loại tin bằng cách trả thêm phần chênh lệch, hoàn phí theo số ngày còn lại khi tin bị gỡ nhầm, xuất hóa đơn điện tử.
- **Kiểm chứng loại tài khoản:** cho tải bằng tốt nghiệp để quản trị viên xác nhận loại Đã tốt nghiệp.
- **Ứng dụng di động Android** (React Native hoặc Expo) dùng chung API hiện có.
- **Phỏng vấn trực tuyến** (WebRTC) ngay trong hệ thống, thay cho việc hẹn qua email.
- **Đăng nhập bằng Google**, kèm xử lý hỏi vai trò ở lần đăng nhập đầu và gộp tài khoản cùng email.
- **OTP qua SMS** và xác thực nhiều lớp (MFA).
- **Kubernetes và nhiều máy chủ:** chạy nhiều bản mỗi dịch vụ để tăng khả năng chịu lỗi và mở rộng.
- **Mẫu Outbox và saga:** bảo đảm sự kiện không mất và các thao tác liên dịch vụ nhất quán.
- **Gợi ý thông minh hơn:** lọc cộng tác ("sinh viên giống bạn cũng ứng tuyển") và email báo việc mới theo bộ lọc đã lưu.

# TÀI LIỆU THAM KHẢO

**Tiếng Việt**

[1]. payOS, (11-2026), *Tài liệu payOS*, https://payos.vn/docs/

**Tiếng Anh**

[2]. Apache Software Foundation, (11-2026), *Apache Kafka documentation*, https://kafka.apache.org/documentation/

[3]. Brevo, (11-2026), *Brevo developers*, https://developers.brevo.com/

[4]. Caddy, (11-2026), *Caddy documentation*, https://caddyserver.com/docs/

[5]. Docker Inc., (11-2026), *Docker documentation*, https://docs.docker.com/

[6]. Google, (11-2026), *Gemini API documentation*, https://ai.google.dev/gemini-api/docs

[7]. Jones, M., Bradley, J., Sakimura, N., (2015), *JSON Web Token (JWT), RFC 7519, Internet Engineering Task Force*, https://www.rfc-editor.org/rfc/rfc7519

[8]. Komoot, (11-2026), *Photon geocoder*, https://photon.komoot.io/

[9]. Leaflet, (11-2026), *Leaflet documentation*, https://leafletjs.com/

[10]. Meta Platforms, (11-2026), *React documentation*, https://react.dev/

[11]. OpenStreetMap Foundation, (11-2026), *OpenStreetMap*, https://www.openstreetmap.org/

[12]. PostgreSQL Global Development Group, (11-2026), *PostgreSQL documentation*, https://www.postgresql.org/docs/

[13]. Redis Ltd., (11-2026), *Redis documentation*, https://redis.io/docs/

[14]. Resilience4j, (11-2026), *Resilience4j documentation*, https://resilience4j.readme.io/

[15]. Tailwind Labs, (11-2026), *Tailwind CSS documentation*, https://tailwindcss.com/docs

[16]. Vite, (11-2026), *Vite guide*, https://vite.dev/guide/

[17]. VMware (Broadcom), (11-2026), *Spring Boot reference documentation*, https://docs.spring.io/spring-boot/

[18]. VMware (Broadcom), (11-2026), *Spring Cloud Gateway*, https://spring.io/projects/spring-cloud-gateway

[19]. VMware (Broadcom), (11-2026), *Spring Cloud Netflix (Eureka)*, https://spring.io/projects/spring-cloud-netflix

[20]. VMware (Broadcom), (11-2026), *Spring Data JPA*, https://spring.io/projects/spring-data-jpa

[21]. VMware (Broadcom), (11-2026), *Spring Security reference*, https://docs.spring.io/spring-security/reference/

[22]. Amazon Web Services, (11-2026), *Amazon EC2 và Amazon S3 documentation*, https://docs.aws.amazon.com/

[23]. GitHub, (11-2026), *GitHub Actions documentation*, https://docs.github.com/actions

[24]. Vercel, (11-2026), *Vercel documentation*, https://vercel.com/docs

[25]. VMware (Broadcom), (11-2026), *Spring Framework: WebSocket và STOMP*, https://docs.spring.io/spring-framework/reference/web/websocket.html

<!-- NGUON: docs/00-tong-quan.md (chuẩn đầu ra, mục "Hệ thống chốt cho báo cáo"); docs/04-microservice.md mục 11 (hạn chế đã biết); docs/07-trien-khai.md (hạn chế); frontend/src/lib/chat.ts (chu kỳ hỏi định kỳ); backend/identity-service/src/main/resources/application.yml; backend/tests/ ; không có thư mục src/test trong services -->
