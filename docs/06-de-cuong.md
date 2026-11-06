# Đề cương xây dựng hệ thống quản lý việc làm bán thời gian dành cho sinh viên

| STT | Họ và Tên | Mã Số Sinh Viên | Lớp Học Phần |
|---|---|---|---|
| 1 | Phạm Quang Hiền | 22632341 | DHKTPM18B |
| 2 | Phạm Ngọc Đăng | 22640201 | DHKTPM18B |

## I. Giới thiệu hệ thống

Hệ thống là nền tảng web kết nối sinh viên cần việc làm bán thời gian với các doanh nghiệp, cửa hàng cần tuyển nhân sự thời vụ hoặc bán thời gian. Sinh viên tạo hồ sơ, tìm việc theo nhiều tiêu chí và ứng tuyển trực tuyến. Nhà tuyển dụng đăng tin, quản lý ứng viên, phản hồi hồ sơ và đánh giá sinh viên sau khi làm việc. Quản trị viên kiểm duyệt nội dung, quản lý người dùng và theo dõi hoạt động của toàn bộ hệ thống.

Hệ thống được xây dựng theo mô hình Client - Server. Backend theo kiến trúc Microservices kết hợp Event-Driven: các dịch vụ nghiệp vụ độc lập đứng sau một API Gateway, trao đổi sự kiện với nhau qua Kafka. Bên trong mỗi dịch vụ phân lớp Controller - Service - Repository, giúp mã nguồn dễ phát triển, kiểm thử, bảo trì và mở rộng.

Hệ thống có thu phí đăng tin bằng thanh toán trực tuyến, có trợ lý AI hỗ trợ người dùng, và có giao diện responsive dùng tốt trên máy tính, máy tính bảng và điện thoại.

### Các chức năng chính

- Đăng ký, đăng nhập bằng email, xác thực email bằng mã OTP.
- Khôi phục mật khẩu, đổi mật khẩu, quản lý tài khoản, ảnh đại diện.
- Sinh viên tạo và cập nhật hồ sơ: thông tin cá nhân, trường, ngành học, kỹ năng, CV dạng PDF.
- Nhà tuyển dụng quản lý hồ sơ doanh nghiệp và được quản trị viên xác minh trước khi đăng tin.
- Đăng, sửa, đóng tin tuyển dụng; quản trị viên kiểm duyệt tin trước khi hiển thị.
- Thu phí đăng tin theo ba loại tin (thường, nổi bật, tuyển gấp), thanh toán trực tuyến bằng mã QR qua payOS.
- Tìm kiếm và lọc việc làm theo từ khóa, khu vực, ngành nghề, hình thức làm việc, mức lương, yêu cầu CV.
- Tìm việc gần vị trí hiện tại trên bản đồ.
- Ứng tuyển trực tuyến kèm CV, theo dõi trạng thái hồ sơ.
- Nhà tuyển dụng quản lý danh sách ứng viên, duyệt và phản hồi hồ sơ, theo dõi quá trình tuyển dụng.
- Sinh viên đăng tin tìm việc kèm CV để nhà tuyển dụng chủ động liên hệ; nhà tuyển dụng chốt ứng viên từ tin tìm việc.
- Nhắn tin giữa sinh viên và nhà tuyển dụng.
- Nhà tuyển dụng đánh giá sinh viên sau khi làm việc, sinh viên báo cáo đánh giá sai sự thật kèm ảnh minh chứng.
- Báo cáo tin tuyển dụng vi phạm; nhà tuyển dụng gửi góp ý, đề xuất ngành nghề và địa điểm mới.
- Nhận thông báo trên web và qua email khi hồ sơ được duyệt, có ứng viên mới, tin được duyệt…
- Quản trị người dùng, xác minh nhà tuyển dụng, khóa tài khoản, quản lý danh mục ngành nghề và địa điểm.
- Thống kê, báo cáo hoạt động theo khoảng thời gian; danh sách giao dịch thanh toán.
- Trợ lý AI trả lời câu hỏi về việc làm và cách dùng hệ thống; trang hướng dẫn sử dụng.

### Định hướng kiến trúc

Hệ thống được xây dựng theo mô hình Client - Server. Frontend được phát triển bằng React, TypeScript và Tailwind CSS, giao tiếp với backend thông qua RESTful API. Mọi yêu cầu từ frontend đi qua một API Gateway.

Backend sử dụng Java Spring Boot và Spring Cloud, quản lý thư viện và đóng gói bằng Maven. Backend gồm các thành phần:

- API Gateway: cổng vào duy nhất, định tuyến yêu cầu, kiểm tra JWT và vai trò, giới hạn số yêu cầu, ngắt mạch khi một dịch vụ không trả lời.
- Eureka: danh bạ dịch vụ, các dịch vụ tự đăng ký khi khởi động.
- identity-service: tài khoản, xác thực, hồ sơ sinh viên và doanh nghiệp, CV, ảnh đại diện, quản lý người dùng.
- recruitment-service: tin tuyển dụng, tìm kiếm, ứng tuyển, tin tìm việc, chốt ứng viên, đánh giá, phí đăng tin và thanh toán, kiểm duyệt, thống kê, danh mục, trợ lý AI.
- communication-service: nhắn tin, thông báo, gửi email.

Các dịch vụ báo sự kiện cho nhau qua Apache Kafka (thay đổi tài khoản và hồ sơ, yêu cầu tạo thông báo, yêu cầu gửi email); chỉ những chỗ cần câu trả lời ngay mới gọi REST nội bộ. Bên trong mỗi dịch vụ chia ba lớp:

- Controller nhận yêu cầu và kiểm tra dữ liệu đầu vào.
- Service xử lý nghiệp vụ và quản lý transaction.
- Repository truy cập cơ sở dữ liệu bằng Spring Data JPA.

Hệ thống sử dụng JWT Access Token và Refresh Token để xác thực người dùng theo kiểu không lưu phiên (stateless). API Gateway kiểm tra token và vai trò; từng dịch vụ kiểm tra lại token và quyền trên dữ liệu của mình bằng Spring Security. Có ba vai trò: Sinh viên, Nhà tuyển dụng và Quản trị viên.

Dữ liệu được lưu trong PostgreSQL, mỗi dịch vụ sở hữu một schema riêng và không đọc bảng của dịch vụ khác. Tính toàn vẹn được đảm bảo bằng:

- khóa ngoại, ràng buộc UNIQUE, CHECK;
- transaction;
- khóa bản ghi khi duyệt ứng viên, để không nhận vượt số lượng cần tuyển.

Redis dùng để giới hạn số yêu cầu tại API Gateway, giữ trạng thái khóa tài khoản và đếm lượt xem tin. Email được gửi qua dịch vụ Brevo. Thanh toán qua payOS. Trợ lý AI dùng Google Gemini. Bản đồ dùng Leaflet với nền OpenStreetMap. CV và hình ảnh hiện lưu trong kho file trên máy chủ; dự kiến chuyển lên AWS S3 hoặc Cloudinary. Kafka và Redis chạy bằng Docker; toàn bộ hệ thống được đóng gói bằng Docker Compose khi triển khai.

## II. Mục tiêu hệ thống

- Xây dựng nền tảng kết nối sinh viên với việc làm bán thời gian, thời vụ.
- Giúp sinh viên tìm việc nhanh theo nhiều tiêu chí và theo vị trí trên bản đồ.
- Giúp nhà tuyển dụng đăng tin, tìm ứng viên, quản lý hồ sơ ứng tuyển và theo dõi quá trình tuyển dụng hiệu quả.
- Tạo nguồn thu duy trì hệ thống bằng phí đăng tin, thanh toán trực tuyến.
- Tăng độ tin cậy giữa hai bên bằng đánh giá sau khi làm việc và cơ chế báo cáo đánh giá sai sự thật.
- Bảo vệ tài khoản bằng xác thực email OTP, JWT và phân quyền theo vai trò.
- Kiểm duyệt tin tuyển dụng, tin tìm việc, xác minh nhà tuyển dụng và xử lý báo cáo vi phạm để hạn chế tin lừa đảo.
- Đảm bảo toàn vẹn dữ liệu bằng ràng buộc cơ sở dữ liệu và transaction.
- Cung cấp thống kê, báo cáo hoạt động cho quản trị viên.
- Hỗ trợ người dùng bằng trợ lý AI và trang hướng dẫn sử dụng.
- Hệ thống chịu lỗi tốt và dễ mở rộng nhờ kiến trúc Microservices: một dịch vụ ngừng thì các dịch vụ khác vẫn hoạt động.
- Giao diện thân thiện, responsive trên nhiều thiết bị, có chế độ sáng và tối.
- Mở rộng sang ứng dụng Android dùng chung backend (dự kiến).

## III. Phạm vi tác nhân

### 1. Khách (Guest)

Người dùng chưa đăng nhập. Quyền hạn:

- Đăng ký tài khoản sinh viên hoặc nhà tuyển dụng.
- Đăng nhập hệ thống.
- Xem và tìm kiếm tin tuyển dụng, tìm việc gần vị trí, xem trang doanh nghiệp.
- Xem tin tìm việc của sinh viên.
- Xem trang hướng dẫn sử dụng.

### 2. Sinh viên

Người tìm việc làm bán thời gian. Quyền hạn:

- Quản lý hồ sơ cá nhân, kỹ năng, CV, ảnh đại diện.
- Tìm kiếm, lọc, lưu việc làm và xem việc gần vị trí.
- Ứng tuyển, hủy ứng tuyển, theo dõi trạng thái hồ sơ.
- Đăng, sửa, đóng tin tìm việc kèm CV.
- Nhắn tin với nhà tuyển dụng.
- Xem đánh giá của nhà tuyển dụng về mình sau khi làm việc, phản hồi, báo cáo đánh giá từ 3 sao trở xuống nếu sai sự thật.
- Báo cáo tin tuyển dụng vi phạm.
- Hỏi đáp với trợ lý AI.
- Nhận thông báo trên web và qua email.

### 3. Nhà tuyển dụng

Doanh nghiệp, cửa hàng cần tuyển người. Quyền hạn:

- Quản lý hồ sơ doanh nghiệp, ảnh đại diện.
- Đăng, sửa, đóng tin tuyển dụng (sau khi được quản trị viên xác minh); thanh toán phí đăng tin, xem lịch sử thanh toán.
- Quản lý danh sách ứng viên, xem CV, nhận hoặc từ chối hồ sơ kèm phản hồi.
- Xem tin tìm việc của sinh viên, chốt ứng viên.
- Theo dõi quá trình tuyển dụng (lượt xem, số hồ sơ, tiến độ từng tin).
- Nhắn tin với sinh viên.
- Xác nhận sinh viên đã hoàn thành công việc, đánh giá sinh viên.
- Gửi góp ý, đề xuất ngành nghề và địa điểm mới cho quản trị viên.
- Hỏi đáp với trợ lý AI.
- Nhận thông báo trên web và qua email.

### 4. Quản trị viên

Người quản lý toàn bộ hệ thống. Quyền hạn:

- Kiểm duyệt tin tuyển dụng và tin tìm việc; gỡ tin đang hiển thị khi vi phạm.
- Xác minh hoặc từ chối nhà tuyển dụng.
- Xử lý báo cáo tin vi phạm và đánh giá bị báo cáo.
- Quản lý người dùng: khóa, mở khóa tài khoản; trao đổi với tài khoản bị khóa.
- Quản lý danh mục ngành nghề, địa điểm; xử lý góp ý của nhà tuyển dụng.
- Xem thống kê, báo cáo hoạt động và danh sách giao dịch thanh toán.

## IV. Chức năng hệ thống theo nhóm

### 1. Chức năng tài khoản và xác thực

- UC-AU01 - Đăng ký: Đăng ký tài khoản sinh viên hoặc nhà tuyển dụng bằng email, mật khẩu, họ tên và số điện thoại. Không cho phép tự đăng ký tài khoản quản trị viên.
- UC-AU02 - Xác thực email: Nhập mã OTP 6 số gửi qua email. Mã hết hạn sau 5 phút, nhập sai 5 lần thì hủy mã, gửi lại cách nhau tối thiểu 60 giây.
- UC-AU03 - Đăng nhập: Kiểm tra mật khẩu bằng BCrypt, cấp JWT Access Token và Refresh Token.
- UC-AU04 - Khôi phục mật khẩu: Nhập email, nhập mã OTP, đặt mật khẩu mới. Đăng xuất khỏi mọi thiết bị. Không để lộ email nào đã đăng ký.
- UC-AU05 - Đổi mật khẩu: Nhập mật khẩu cũ và mật khẩu mới khi đang đăng nhập.
- UC-AU06 - Đăng xuất: Thu hồi Refresh Token và kết thúc phiên đăng nhập.
- UC-AU07 - Phân quyền: Phân quyền Sinh viên, Nhà tuyển dụng, Quản trị viên tại API Gateway và tại từng dịch vụ bằng Spring Security và JWT.
- UC-AU08 - Ảnh đại diện: Tài khoản mới được gán ngẫu nhiên một hình có sẵn; người dùng tải ảnh của mình lên (JPG, PNG, WebP) hoặc quay về hình có sẵn.

### 2. Chức năng hồ sơ

- UC-PR01 - Quản lý hồ sơ sinh viên: Cập nhật họ tên, số điện thoại, ngày sinh, trường, ngành học, năm học, thành phố, giới thiệu, kỹ năng.
- UC-PR02 - Quản lý CV: Tải lên, xem, thay, xóa CV dạng PDF (tối đa 5 MB, kiểm tra đúng định dạng PDF).
- UC-PR03 - Quản lý hồ sơ doanh nghiệp: Cập nhật tên, mã số thuế, lĩnh vực, quy mô, địa chỉ, người phụ trách, số điện thoại, website, giới thiệu.
- UC-PR04 - Hồ sơ bắt buộc: Sinh viên phải cập nhật đủ số điện thoại, trường, ngành học, năm học, thành phố mới được ứng tuyển và đăng tin tìm việc. Doanh nghiệp phải đủ thông tin và mã số thuế mới được xét xác minh.

### 3. Chức năng tin tuyển dụng và tìm việc

- UC-JO01 - Đăng tin tuyển dụng: Nhập vị trí, ngành nghề, mức lương, ca làm, số lượng cần tuyển, hạn nộp, địa chỉ, vị trí trên bản đồ; chọn hình thức (bán thời gian hoặc thời vụ), yêu cầu CV hay không, và loại tin. Tin ở trạng thái chờ duyệt.
- UC-JO02 - Sửa tin: Sửa xong tin quay về chờ duyệt; quản trị viên thấy rõ những mục đã sửa.
- UC-JO03 - Đóng tin: Nhà tuyển dụng ngừng tuyển.
- UC-JO04 - Tìm kiếm, lọc việc làm: Theo từ khóa, ngành nghề, khu vực, hình thức, yêu cầu CV, loại tin, mức lương; sắp xếp theo mới nhất hoặc sắp hết hạn; tin tuyển gấp và nổi bật xếp trước; kết quả chia trang.
- UC-JO05 - Việc gần tôi: Tìm việc trong bán kính 1-20 km quanh vị trí hiện tại hoặc một điểm chọn trên bản đồ, sắp gần nhất trước.
- UC-JO06 - Xem chi tiết tin: Mô tả, yêu cầu, quyền lợi, bản đồ và nút chỉ đường, việc làm tương tự.
- UC-JO07 - Lưu việc làm: Lưu tin để xem lại.
- UC-JO08 - Ẩn tin đủ người, tin hết hạn: Tin đã nhận đủ số lượng hoặc quá hạn nộp không còn hiện ở danh sách, không nhận thêm hồ sơ.

### 4. Chức năng phí đăng tin và thanh toán

- UC-PA01 - Loại tin và phí: Tin thường 10.000 đ, tin nổi bật 15.000 đ, tin tuyển gấp 20.000 đ. Mỗi tài khoản được miễn phí tin thường đầu tiên.
- UC-PA02 - Thanh toán: Tin được quản trị viên duyệt thì chuyển sang chờ thanh toán; nhà tuyển dụng quét mã QR chuyển khoản qua payOS; hệ thống nhận kết quả và cho tin hiển thị. Duyệt trước, thu sau nên không phát sinh hoàn tiền.
- UC-PA03 - Lịch sử thanh toán: Nhà tuyển dụng xem các giao dịch của mình, mở lại mã QR của giao dịch đang chờ.
- UC-PA04 - Danh sách giao dịch: Quản trị viên xem mọi giao dịch, lọc theo trạng thái, xem doanh thu.

### 5. Chức năng ứng tuyển và quản lý ứng viên

- UC-AP01 - Ứng tuyển: Nộp hồ sơ kèm lời nhắn, tự đính kèm bản chụp CV hiện tại. Mỗi sinh viên chỉ ứng tuyển một tin một lần. Tin yêu cầu CV thì phải có CV trong hồ sơ.
- UC-AP02 - Theo dõi hồ sơ: Xem trạng thái chờ duyệt, được nhận, không phù hợp, kèm phản hồi.
- UC-AP03 - Hủy ứng tuyển: Hủy hồ sơ khi chưa được xử lý.
- UC-AP04 - Quản lý ứng viên: Nhà tuyển dụng xem danh sách ứng viên theo từng tin, thông tin, CV và điểm đánh giá của ứng viên.
- UC-AP05 - Duyệt và phản hồi hồ sơ: Nhận hoặc từ chối kèm phản hồi. Khóa bản ghi để không nhận vượt số lượng cần tuyển.
- UC-AP06 - Theo dõi quá trình tuyển dụng: Lượt xem tin, số hồ sơ nhận được, số chờ xử lý, tiến độ đã nhận trên số cần tuyển của từng tin.

### 6. Chức năng tin tìm việc của sinh viên

- UC-PO01 - Đăng tin tìm việc: Sinh viên nhập tiêu đề, ngành nghề, khu vực, ca có thể làm, mức lương mong muốn, giới thiệu. Tự đính kèm CV. Tối đa 3 tin đang hiển thị hoặc chờ duyệt.
- UC-PO02 - Sửa, đóng tin tìm việc: Sửa xong tin quay về chờ duyệt.
- UC-PO03 - Xem danh sách tin tìm việc: Lọc theo từ khóa, thành phố, ngành nghề, ca làm; xem chi tiết tin kèm thông tin liên hệ và CV.
- UC-PO04 - Chốt ứng viên: Nhà tuyển dụng đã được xác minh chốt sinh viên để bắt đầu trao đổi.

### 7. Chức năng nhắn tin và thông báo

- UC-CH01 - Nhắn tin sinh viên - nhà tuyển dụng: Sinh viên nhắn được sau khi ứng tuyển; nhà tuyển dụng nhắn được sau khi chốt hoặc nhận hồ sơ ứng viên.
- UC-CH02 - Theo dõi tin chưa đọc: Hiện số tin chưa đọc trên thanh đầu trang và menu.
- UC-NO01 - Thông báo cho sinh viên: Hồ sơ được nhận / không phù hợp, tin tìm việc được duyệt / từ chối, được nhà tuyển dụng chốt, được xác nhận hoàn thành công việc.
- UC-NO02 - Thông báo cho nhà tuyển dụng: Có ứng viên mới, tin được duyệt / từ chối / bị gỡ, tin chờ thanh toán, thanh toán thành công, doanh nghiệp được xác minh / từ chối.
- UC-NO03 - Thông báo cho quản trị viên: Có tin tuyển dụng, tin tìm việc mới chờ duyệt; có báo cáo, góp ý mới.
- UC-NO04 - Trạng thái thông báo: Dấu đỏ chỉ hiện khi còn thông báo chưa xem; bấm vào thông báo mở đúng trang liên quan.
- UC-NO05 - Email thông báo: Việc quan trọng được gửi thêm qua email; người dùng tự tắt, bật.
- UC-NO06 - Nhắn tin thời gian thực bằng WebSocket và thông báo đẩy lên ứng dụng di động bằng Firebase Cloud Messaging (dự kiến).

### 8. Chức năng đánh giá

- UC-RV01 - Xác nhận hoàn thành công việc: Nhà tuyển dụng xác nhận sinh viên đã làm xong (không xác nhận thì 14 ngày sau khi nhận tự coi là xong), từ lúc đó đánh giá được sinh viên.
- UC-RV02 - Đánh giá sinh viên sau khi làm việc: nhà tuyển dụng chấm 1-5 sao kèm nhận xét (chấm 1-2 sao phải có lý do và ảnh minh chứng). Đánh giá chỉ có một chiều, sinh viên không đánh giá nhà tuyển dụng. Đánh giá về sinh viên do chính sinh viên đó, nhà tuyển dụng và quản trị viên xem.
- UC-RV03 - Báo cáo đánh giá sai sự thật: Sinh viên báo cáo đánh giá từ 3 sao trở xuống, gửi tường thuật và tối đa 3 ảnh minh chứng. Ảnh chỉ quản trị viên xem được.
- UC-RV04 - Xử lý đánh giá bị báo cáo: Quản trị viên gỡ đánh giá hoặc giữ lại kèm ghi chú; hai bên được báo kết quả.

### 9. Chức năng kiểm duyệt và an toàn

- UC-MO01 - Kiểm duyệt tin tuyển dụng: Duyệt hoặc từ chối kèm lý do; gỡ tin đang hiển thị khi phát hiện vi phạm.
- UC-MO02 - Kiểm duyệt tin tìm việc của sinh viên.
- UC-MO03 - Xác minh nhà tuyển dụng: Doanh nghiệp chưa được xác minh thì chưa đăng tin, chưa chốt ứng viên được. Đổi tên hoặc mã số thuế thì phải xác minh lại.
- UC-MO04 - Báo cáo tin vi phạm: Sinh viên báo cáo tin tuyển dụng kèm lý do; quản trị viên gỡ tin hoặc bỏ qua, người báo được báo kết quả. Nhà tuyển dụng không biết ai báo.
- UC-MO05 - Khóa tài khoản: Người bị khóa vẫn đăng nhập được nhưng chỉ nhắn tin với quản trị viên để giải trình; mọi chức năng khác bị chặn ngay.
- UC-MO06 - Bảo vệ dữ liệu: Mật khẩu và mã OTP chỉ lưu dạng băm; CV trong hồ sơ ứng tuyển chỉ nhà tuyển dụng của tin đó xem được; giới hạn số yêu cầu để chống dò mật khẩu và spam.

### 10. Chức năng quản trị

- UC-AD01 - Quản lý người dùng: Tìm kiếm, lọc theo vai trò, khóa / mở khóa tài khoản.
- UC-AD02 - Thống kê, báo cáo: Số tin đăng, lượt ứng tuyển, người dùng mới, doanh thu theo khoảng thời gian; phân bố theo ngành nghề, địa điểm; xuất file CSV và bản in.
- UC-AD03 - Quản lý danh mục ngành nghề, địa điểm: Thêm, đổi tên, xóa.
- UC-AD04 - Xử lý góp ý: Tiếp nhận đề xuất ngành nghề, địa điểm của nhà tuyển dụng (thêm thẳng vào danh mục) hoặc không tiếp nhận, kèm phản hồi.

### 11. Chức năng hỗ trợ người dùng

- UC-SP01 - Trợ lý AI: Sinh viên và nhà tuyển dụng hỏi đáp về việc làm, hồ sơ, cách dùng hệ thống. Trợ lý tra dữ liệu thật của hệ thống (tin đang tuyển, hồ sơ của người hỏi) để trả lời. Giới hạn số câu hỏi mỗi ngày.
- UC-SP02 - Hướng dẫn sử dụng: Trang hướng dẫn riêng cho sinh viên và cho nhà tuyển dụng.

## V. Kiến trúc hệ thống

### Mô hình tổng thể: Client - Server, backend Microservices + Event-Driven

- Client: web React chạy trên trình duyệt; ứng dụng Android React Native (dự kiến).
- API Gateway: cổng vào duy nhất của backend.
- Các dịch vụ: identity-service, recruitment-service, communication-service, đăng ký với Eureka.
- Kafka: hàng đợi sự kiện giữa các dịch vụ.
- Cơ sở dữ liệu: PostgreSQL, mỗi dịch vụ một schema, chỉ backend được truy cập.
- Redis: bộ đếm và trạng thái dùng chung.

### Các lớp bên trong mỗi dịch vụ

- Controller: nhận yêu cầu HTTP, kiểm tra dữ liệu đầu vào, trả kết quả JSON.
- Service: xử lý nghiệp vụ, quản lý transaction, phát sự kiện.
- Repository: truy cập cơ sở dữ liệu bằng Spring Data JPA.

### Các dịch vụ và dữ liệu sở hữu

- API Gateway: định tuyến, kiểm tra JWT và vai trò, giới hạn số yêu cầu bằng Redis, ngắt mạch. Không có dữ liệu riêng.
- identity-service (schema identity): đăng ký, OTP, đăng nhập, JWT, Refresh Token, khôi phục / đổi mật khẩu, hồ sơ sinh viên, hồ sơ doanh nghiệp, CV, ảnh đại diện, quản lý người dùng, xác minh doanh nghiệp. Bảng: users, student_profiles, skills, student_skills, companies, admin_profiles, email_otps, refresh_tokens.
- recruitment-service (schema recruitment): tin tuyển dụng, tìm kiếm, bản đồ, ứng tuyển, việc đã lưu, tin tìm việc, chốt ứng viên, đánh giá, báo cáo vi phạm, góp ý, danh mục, phí và thanh toán, thống kê, trợ lý AI. Bảng: jobs, job_shifts, applications, saved_jobs, student_posts, student_post_shifts, candidate_picks, reviews, job_reports, feedbacks, payments, categories, cities.
- communication-service (schema communication): nhắn tin, trao đổi với tài khoản bị khóa, thông báo, gửi email. Bảng: conversations, messages, support_threads, support_messages, notifications, email_settings.
- Kho lưu file: CV, bản chụp CV, ảnh đại diện, ảnh minh chứng (hiện lưu trên máy chủ, dự kiến AWS S3 hoặc Cloudinary).

### Sự kiện qua Kafka

- identity.user, identity.student, identity.company: identity-service báo thay đổi tài khoản và hồ sơ để hai dịch vụ còn lại cập nhật bản sao dữ liệu của mình.
- recruitment.city: recruitment-service báo thay đổi danh mục địa điểm.
- notification.requested: identity-service và recruitment-service yêu cầu tạo thông báo; communication-service tạo thông báo và gửi email nếu là việc quan trọng.
- email.requested: identity-service yêu cầu gửi email mã OTP.

### Nguyên tắc quản lý dữ liệu

- Mỗi dịch vụ sở hữu một schema, không đọc bảng của dịch vụ khác; dữ liệu cần dùng chung được giữ bản sao và cập nhật qua sự kiện.
- Toàn vẹn dữ liệu bằng khóa ngoại, UNIQUE (ví dụ: một sinh viên không ứng tuyển một tin hai lần), CHECK (ví dụ: lương tối đa ≥ lương tối thiểu).
- Các thao tác quan trọng chạy trong transaction; khóa bản ghi khi duyệt ứng viên để không vượt số lượng cần tuyển. Sự kiện chỉ được phát sau khi transaction ghi dữ liệu thành công.
- Mật khẩu và mã OTP chỉ lưu dạng băm BCrypt, không lưu dạng gốc.
- File không lưu trong cơ sở dữ liệu, chỉ lưu đường dẫn; khi ứng tuyển lưu "bản chụp" CV để hồ sơ đã nộp không đổi.
- Khóa bí mật (JWT, email, thanh toán, AI) đặt ngoài mã nguồn, không đưa lên kho mã.

## VI. Luồng hoạt động chính

### 1. Luồng đăng ký và xác thực email

1. Người dùng nhập tên, email, số điện thoại, mật khẩu và chọn vai trò trên React.
2. Yêu cầu qua API Gateway tới identity-service; dịch vụ tạo tài khoản ở trạng thái chưa xác thực, băm mật khẩu bằng BCrypt.
3. identity-service sinh mã OTP 6 số, lưu bản băm vào PostgreSQL và phát sự kiện yêu cầu gửi email lên Kafka.
4. communication-service nhận sự kiện và gọi API Brevo gửi mã về email người dùng.
5. Người dùng nhập mã, identity-service kiểm tra thời hạn và số lần nhập sai.
6. Mã đúng thì tài khoản được kích hoạt; identity-service phát sự kiện để các dịch vụ khác biết tài khoản mới.

### 2. Luồng đăng nhập

1. React gửi email và mật khẩu qua API Gateway tới identity-service.
2. identity-service kiểm tra tài khoản trong PostgreSQL và kiểm tra mật khẩu bằng BCrypt.
3. identity-service cấp JWT Access Token (15 phút) và Refresh Token (7 ngày, lưu trong cơ sở dữ liệu).
4. React gửi Access Token trong các yêu cầu tiếp theo; API Gateway kiểm tra token và vai trò rồi mới chuyển yêu cầu tới dịch vụ.
5. Access Token hết hạn thì React dùng Refresh Token để lấy cặp token mới (token cũ bị thu hồi).

### 3. Luồng đăng tin, kiểm duyệt và thanh toán

1. Nhà tuyển dụng đã được xác minh nhập thông tin tin tuyển dụng và chọn loại tin.
2. recruitment-service lưu tin với trạng thái chờ duyệt và phát sự kiện thông báo cho quản trị viên.
3. Quản trị viên duyệt hoặc từ chối kèm lý do.
4. Tin được duyệt chuyển sang chờ thanh toán (trừ tin thường đầu tiên được miễn phí). Nhà tuyển dụng mở mã QR do payOS tạo và chuyển khoản.
5. payOS báo kết quả về hệ thống; recruitment-service kiểm tra chữ ký, ghi nhận giao dịch và cho tin hiển thị công khai.
6. Nhà tuyển dụng nhận thông báo ở từng bước.

### 4. Luồng ứng tuyển và duyệt hồ sơ

1. Sinh viên có hồ sơ đủ thông tin tìm việc và bấm ứng tuyển.
2. recruitment-service kiểm tra tin còn hạn, chưa đủ người, sinh viên chưa ứng tuyển tin này, và có CV nếu tin yêu cầu.
3. Dịch vụ lưu đơn kèm bản chụp CV và phát sự kiện thông báo cho nhà tuyển dụng.
4. Nhà tuyển dụng xem hồ sơ, CV, bấm nhận hoặc từ chối.
5. Khi nhận, dịch vụ khóa bản ghi tin để đếm số người đã nhận, không vượt số lượng cần tuyển.
6. Sinh viên nhận thông báo và email kết quả; hai bên có thể nhắn tin trao đổi.

### 5. Luồng tin tìm việc và chốt ứng viên

1. Sinh viên đăng tin tìm việc kèm CV, quản trị viên kiểm duyệt.
2. Tin được duyệt hiển thị ở mục Danh sách ứng viên.
3. Nhà tuyển dụng đã xác minh xem tin và bấm chốt ứng viên.
4. recruitment-service gọi communication-service tạo cuộc trò chuyện và phát sự kiện thông báo cho sinh viên.

### 6. Luồng đánh giá và báo cáo đánh giá

1. Sau khi sinh viên làm xong, nhà tuyển dụng bấm xác nhận hoàn thành công việc.
2. Hai bên chấm sao và viết nhận xét cho nhau.
3. Bên bị đánh giá thấy không đúng thì gửi báo cáo kèm tường thuật và ảnh minh chứng.
4. Quản trị viên xem báo cáo, gỡ đánh giá hoặc giữ lại; hai bên nhận thông báo kết quả.

### 7. Luồng khóa tài khoản và giải trình

1. Quản trị viên khóa tài khoản vi phạm kèm lý do; identity-service ghi trạng thái khóa vào Redis.
2. Bộ lọc ở từng dịch vụ kiểm tra trạng thái ở mỗi yêu cầu, chặn ngay mọi chức năng trừ nhắn tin giải trình.
3. Người bị khóa đăng nhập vào trang "Tài khoản bị khóa" để nhắn tin giải trình.
4. Quản trị viên trao đổi và quyết định mở khóa; trang người dùng tự trở lại bình thường.

## VII. Stack công nghệ tổng hợp

- Frontend: React 19, TypeScript, Vite, Tailwind CSS 4, React Router, Axios.
- Quản lý trạng thái: Context API.
- Bản đồ: Leaflet, OpenStreetMap, Photon (tìm địa chỉ).
- Backend: Java 21, Spring Boot 4, Spring Security, Spring Data JPA, Maven.
- Hạ tầng microservice: Spring Cloud Gateway (API Gateway), Eureka (danh bạ dịch vụ), Resilience4j (ngắt mạch).
- Trao đổi sự kiện: Apache Kafka.
- Kiến trúc: Client - Server, Microservices + Event-Driven, RESTful API.
- Xác thực: JWT Access Token, Refresh Token, BCrypt, OTP qua email.
- Cơ sở dữ liệu: PostgreSQL, quản lý bằng HeidiSQL.
- Bộ đếm, trạng thái dùng chung: Redis.
- Gửi email: Brevo.
- Thanh toán: payOS (mã VietQR).
- Trợ lý AI: Google Gemini.
- Đóng gói, triển khai: Docker, Docker Compose.
- Kiểm thử: JUnit 5, Mockito, Postman.
- Logging: SLF4J, Logback.
- Quản lý mã nguồn: Git, GitHub.
- Mở rộng (dự kiến): React Native (Expo) cho ứng dụng Android; WebSocket (SockJS, STOMP) cho nhắn tin thời gian thực; Firebase Cloud Messaging cho thông báo đẩy; AWS S3 hoặc Cloudinary cho lưu trữ file.
