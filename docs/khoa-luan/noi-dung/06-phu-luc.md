# PHỤ LỤC

## Phụ lục A: Các thành phần và cổng của hệ thống

| Thành phần | Cổng | Vai trò |
|---|---|---|
| Web (Vite khi phát triển, Vercel khi triển khai) | 5173 | Giao diện React, trình duyệt truy cập |
| Caddy | 80, 443 | Cổng vào của backend trên máy chủ, HTTPS cho tên miền API, chuyển `/api` và `/ws` |
| API Gateway | 8080 | Cổng vào duy nhất của backend |
| Eureka Server | 8761 | Danh bạ dịch vụ |
| identity-service | 8081 | Tài khoản, hồ sơ sinh viên, hồ sơ doanh nghiệp, CV, xóa tài khoản |
| recruitment-service | 8082 | Tin tuyển dụng, ứng tuyển, tìm việc, gợi ý, tìm ứng viên |
| chat-service | 8083 | Nhắn tin (đẩy tức thì qua WebSocket), giải trình tài khoản bị khóa |
| notification-service | 8084 | Thông báo (đẩy tức thì qua WebSocket), email OTP và email thông báo |
| payment-service | 8085 | Phí đăng tin, payOS, giao dịch |
| review-service | 8086 | Lần làm việc, đánh giá hai chiều, báo cáo đánh giá |
| moderation-service | 8087 | Báo xấu tin, gỡ tin, góp ý, đánh giá dịch vụ |
| assistant-service | 8088 | Trợ lý AI (Gemini) |
| PostgreSQL | 5432 | Cơ sở dữ liệu `viecsv`, mỗi dịch vụ một schema |
| Kafka, Redis | 9092, 6379 | Sự kiện giữa các dịch vụ, giới hạn yêu cầu và bộ đếm |

## Phụ lục B: Tài khoản dùng thử

Hệ thống có bộ dữ liệu mẫu để trình bày gồm 30 sinh viên, 10 nhà tuyển dụng đã xác minh, 40 tin tuyển dụng, 124 đơn ứng tuyển và các đánh giá, giao dịch, báo cáo mẫu. Các tài khoản mẫu có email đuôi `@viecsv.test` và dùng chung một mật khẩu, được ghi trong tệp `backend/init-scripts/du-lieu-mau/README.md`. Dữ liệu mẫu chỉ phục vụ trình bày và có thể xóa bằng script `xoa_du_lieu_mau.sql`. Tài khoản quản trị viên được tạo riêng bằng script `backend/init-scripts/microservice/tao-admin.sql`.

# KẾ HOẠCH THỰC HIỆN

Đề tài: Hệ thống quản lý việc làm bán thời gian dành cho sinh viên. Sinh viên thực hiện: Phạm Quang Hiền (22632341), Phạm Ngọc Đăng (22640201). Giảng viên hướng dẫn: TS. Nguyễn Thị Hồng Lương.

| STT | Tuần | Thời gian | Công việc | Kết quả |
|---|---|---|---|---|
| 1 | Tuần 01 | 01/08/2026 - 07/08/2026 | Đăng ký đề tài, gặp giảng viên hướng dẫn, khảo sát các website tuyển dụng và tìm việc làm thêm | Xác định phạm vi đề tài và các chức năng chính |
| 2 | Tuần 02 | 08/08/2026 - 14/08/2026 | Xác định tác nhân, phân tích yêu cầu, luồng nghiệp vụ chính, chọn công nghệ | Danh sách yêu cầu và công nghệ |
| 3 | Tuần 03 - 04 | 15/08/2026 - 28/08/2026 | Thiết kế kiến trúc Microservices và Event-Driven, thiết kế cơ sở dữ liệu, vẽ use case | Kiến trúc, sơ đồ use case, thiết kế cơ sở dữ liệu |
| 4 | Tuần 05 | 29/08/2026 - 04/09/2026 | Khởi tạo dự án, đăng ký, đăng nhập, OTP qua email, quên và đổi mật khẩu, hồ sơ | Phân hệ tài khoản và hồ sơ |
| 5 | Tuần 06 - 07 | 05/09/2026 - 18/09/2026 | Đăng tin và kiểm duyệt, tìm việc theo tiêu chí, việc gần tôi trên bản đồ, ứng tuyển, duyệt hồ sơ | Luồng tuyển dụng chính |
| 6 | Tuần 08 - 10 | 19/09/2026 - 09/10/2026 | Nhắn tin, thông báo và email, phí đăng tin qua payOS, đánh giá, báo xấu, thống kê, trợ lý AI | Các chức năng còn lại của ba vai trò |
| 7 | Tuần 11 - 12 | 10/10/2026 - 23/10/2026 | Hoàn thiện giao diện responsive, tách backend thành 8 dịch vụ, gợi ý việc làm, tạo CV, tìm ứng viên | Hệ thống 8 dịch vụ, chức năng mở rộng |
| 8 | Tuần 13 - 14 | 24/10/2026 - 06/11/2026 | Đóng gói Docker, kiểm thử API, dữ liệu mẫu, chụp ảnh giao diện, viết báo cáo | Bản chạy bằng Docker, bộ script kiểm thử |
| 9 | Tuần 15 | 07/11/2026 - 13/11/2026 | Hoàn thiện theo góp ý của giảng viên: đánh giá hai chiều, phí đăng tin theo ngày và dung lượng ảnh, đánh giá dịch vụ, ba loại tài khoản sinh viên, ước tính thu nhập, xóa tài khoản | Hệ thống chốt chức năng |
| 10 | Tuần 16 - 17 | 14/11/2026 - 27/11/2026 | Chuyển lưu tệp sang Amazon S3, tin nhắn và thông báo tức thì bằng WebSocket, bật CORS, GitHub Actions, sao lưu ra ngoài máy | Bản có WebSocket, S3, CI/CD |
| 11 | Tuần 18 - 19 | 28/11/2026 - 11/12/2026 | Triển khai thật: giao diện trên Vercel, backend trên Amazon EC2, tên miền, HTTPS, webhook payOS, chạy thử toàn bộ | Hệ thống chạy thật |
| 12 | Tuần 20 | 12/12/2026 - 20/12/2026 | Hoàn thiện báo cáo, chuẩn bị bảo vệ | Báo cáo khóa luận |

# NHẬT KÝ LÀM VIỆC

| Thời gian | Nội dung thực hiện | Người thực hiện | Ghi chú |
|---|---|---|---|
| 01/08/2026 - 14/08/2026 | Chốt đề tài, khảo sát hệ thống tương tự, phân tích yêu cầu | Cả nhóm | Gặp giảng viên hướng dẫn |
| 15/08/2026 - 04/09/2026 | Thiết kế kiến trúc và cơ sở dữ liệu, dựng dự án, hiện thực tài khoản | Cả nhóm | |
| 05/09/2026 - 18/09/2026 | Hiện thực đăng tin, kiểm duyệt, tìm việc, ứng tuyển | Cả nhóm | |
| 19/09/2026 - 09/10/2026 | Nhắn tin, thông báo, thanh toán payOS, đánh giá, thống kê, trợ lý AI | Cả nhóm | Bản đầu của quy tắc đánh giá |
| 10/10/2026 - 23/10/2026 | Tách 8 dịch vụ, gợi ý việc làm, tạo CV, tìm ứng viên | Cả nhóm | |
| 24/10/2026 - 06/11/2026 | Đóng gói Docker, kiểm thử, dữ liệu mẫu, thống nhất cách triển khai | Cả nhóm | Chốt giao diện trên Vercel, backend trên AWS |
| 07/11/2026 | Chụp ảnh giao diện, viết mục kiểm thử, hoàn thiện báo cáo | Cả nhóm | |
| 08/11/2026 - 13/11/2026 | Làm theo góp ý của giảng viên: phí theo ngày và dung lượng ảnh, đánh giá hai chiều, đánh giá dịch vụ, ba loại tài khoản, ước tính thu nhập, xóa tài khoản, cập nhật báo cáo | Cả nhóm | Chốt đánh giá hai chiều có hai bên cùng xác nhận |
| 14/11/2026 - 27/11/2026 | Lưu tệp trên Amazon S3, WebSocket, CORS, GitHub Actions, sao lưu ra ngoài máy | Cả nhóm | |
| 28/11/2026 - 11/12/2026 | Triển khai giao diện trên Vercel và backend trên Amazon EC2, chạy thử | Cả nhóm | |
| 12/12/2026 - 20/12/2026 | Hoàn thiện báo cáo, chuẩn bị bảo vệ | Cả nhóm | |

# ĐĨA CD/USB CHƯƠNG TRÌNH/CODE

Đĩa hoặc USB nộp kèm báo cáo gồm các thư mục sau.

| Thư mục | Nội dung |
|---|---|
| `backend/` | Mã nguồn 8 dịch vụ, API Gateway, Eureka, thư viện dùng chung, script cơ sở dữ liệu và script kiểm thử |
| `frontend/` | Mã nguồn giao diện web React |
| `deploy/` | Script xuất, nạp và sao lưu dữ liệu khi triển khai |
| `.github/workflows/` | Quy trình GitHub Actions: kiểm thử, build và cập nhật máy chủ tự động |
| `docs/` | Tài liệu, sơ đồ thiết kế và nội dung báo cáo |
| `docker-compose.yml`, `docker-compose.prod.yml` | Chạy hệ thống trên máy và khi triển khai |
| Báo cáo khóa luận (tệp Word) | Bản báo cáo hoàn chỉnh |
