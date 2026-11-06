# Hướng dẫn chung cho mọi người viết phần báo cáo (đọc trước khi làm)

Nhóm đang viết **báo cáo khóa luận** cho hệ thống **ViệcSV** (quản lý việc làm bán thời gian cho sinh viên), nhóm Phạm Quang Hiền – Phạm Ngọc Đăng. Báo cáo viết **theo bố cục và phong cách của đồ án mẫu của nhóm bạn** (khóa luận KLTN Social). Làm theo các bước dưới đây, trả lời và viết **bằng tiếng Việt**.

## 1. Tài liệu phải đọc

1. `Z:\DoAnTotNghiep\docs\khoa-luan\README.md`: định dạng spec sơ đồ (JSON) và quy ước Markdown, **bắt buộc theo đúng**.
2. Đồ án mẫu (350 trang). Văn bản đã trích sẵn, có dấu `=====PAGE n=====`:
   `C:\Users\phamq\AppData\Local\Temp\claude\z--DoAnTotNghiep\66c0e721-40ba-4eee-9c26-f9efbd643358\scratchpad\ref\kl_pages.txt`
   Đọc đoạn cần thiết bằng Grep (tìm `=====PAGE 100=====`) rồi Read với offset/limit, **đừng đọc cả file**. Bố cục: Chương 1 trang 22–29, Chương 2 trang 30–76, Chương 3 từ trang 77 (kiến trúc 77–78, use case 78–99, mỗi use case ~5 trang từ trang 100, class từ 300, CSDL 325), Chương 4 trang 326–347, Chương 5 trang 348–350. Muốn xem hình của trang nào, dùng Python (đã cài PyMuPDF): `import pymupdf; d=pymupdf.open(r"C:\Users\phamq\AppData\Local\Temp\claude\z--DoAnTotNghiep\66c0e721-40ba-4eee-9c26-f9efbd643358\scratchpad\ref\kl.pdf"); d[102].get_pixmap(dpi=80).save("<ra.png>")` rồi Read ảnh (trang đánh số in = số trang pdf - 20).
3. Thông tin hệ thống ViệcSV: **mã nguồn là nguồn sự thật**. `Z:\DoAnTotNghiep\docs\00-tong-quan.md` (nhật ký tiến độ, dài; có chức năng đã bỏ nên cần đối chiếu mã) và `Z:\DoAnTotNghiep\docs\04-microservice.md`, `docs\02-database.md` (cũ, có chỗ lỗi thời). Mã: `Z:\DoAnTotNghiep\backend\<tên>-service\src\main\java\vn\viecsv\<tên>\…` (identity 8081, recruitment 8082, chat 8083, notification 8084, payment 8085, review 8086, moderation 8087, assistant 8088, api-gateway 8080, common-lib), web `Z:\DoAnTotNghiep\frontend\src\` (pages theo vai trò, `lib/endpoints.ts`, `lib/labels.ts`), database `Z:\DoAnTotNghiep\backend\init-scripts\microservice\*.sql`, `docker-compose.prod.yml`, `deploy/`.

## 2. Nguyên tắc về độ chính xác (rất quan trọng)

- **Mọi chi tiết phải kiểm chứng trong mã nguồn**: đường dẫn API, tên lớp, tên phương thức, tên bảng/cột, mã lỗi, giới hạn số, thời gian hết hạn, thông báo hiển thị. Không bịa. Không chắc thì mở mã đọc lại; vẫn không chắc thì ghi `[CẦN XÁC NHẬN: …]` trong văn bản và nói trong báo cáo cuối.
- **Chỉ mô tả hệ thống như đang chạy.** Các chức năng đã bỏ **không được xuất hiện**: sinh viên đăng tin tìm việc, nhà tuyển dụng "chốt ứng viên", lịch hẹn phỏng vấn trên trang (chỉ còn gửi email mời phỏng vấn), liên hệ quản trị viên (chỉ còn giải trình khi tài khoản bị khóa), tranh chấp "đã làm xong", quy tắc "3 đánh giá mới tính điểm", lịch rảnh trong hồ sơ, đăng nhập Google, OTP qua SMS, phỏng vấn trực tuyến, WebRTC. Mã cũ `backend/` (monolith) không dùng.
- **Đánh giá một chiều (02/11/2026)**: chỉ nhà tuyển dụng đánh giá sinh viên. Sinh viên KHÔNG đánh giá nhà tuyển dụng, không có điểm đánh giá công ty. Nhà tuyển dụng xác nhận làm xong (hoặc tự coi là xong 14 ngày sau khi nhận), rồi có 14 ngày để đánh giá (số sao, hai tiêu chí đúng giờ và thái độ, nhận xét; chấm 1-2 sao phải có nhận xét từ 30 ký tự và 1-3 ảnh minh chứng). Đánh giá hiện ngay cho sinh viên (không còn công bố hai chiều). Sinh viên phản hồi một lần dưới đánh giá, và báo cáo sai sự thật được với đánh giá từ 3 sao trở xuống (tường thuật 10-1000 ký tự, tối đa 3 ảnh, mã lỗi REPORT_NOT_ALLOWED nếu từ 4 sao). Quản trị viên gỡ hoặc giữ lại. Mã: backend/review-service (ReviewService, ReviewVisibility, ReviewController), frontend/src/pages/account/ReviewsPage.tsx.
- **Quy tắc chữ (bắt buộc)**: không dùng dấu chấm phẩy ; và không dùng dấu gạch dài – hoặc — trong văn bản (chỉ dùng - ngắn). Tách câu bằng dấu chấm hoặc dấu phẩy.
- **Chưa làm (chỉ là kế hoạch)**: WebSocket, Cloudinary/S3, Prometheus/Grafana, CI/CD. Không mô tả như đã có; hiện tin nhắn và thông báo dùng **hỏi định kỳ (polling)**, file lưu ở thư mục `uploads`.
- **Kiến trúc**: microservices + event-driven (8 dịch vụ). Văn bản nộp **không nhắc monolith** hay quá trình chuyển đổi.
- **Không bịa số liệu** (khảo sát, thời gian, người dùng). Không có thì không viết.
- Văn phong: trang trọng, mệnh đề rõ ràng, giống đồ án mẫu; câu ngắn; thuật ngữ tiếng Anh giữ nguyên khi quen thuộc (token, API, JWT, Kafka…). Tên tác nhân thống nhất: **Sinh viên**, **Nhà tuyển dụng**, **Quản trị viên**, **Hệ thống**; dịch vụ ngoài: **Brevo** (email), **payOS** (thanh toán), **Gemini** (AI), **OpenStreetMap/Photon** (bản đồ).

## 3. Danh sách 41 use case (mã cố định, theo sơ đồ use case 3 tác nhân của nhóm)

Sơ đồ gốc: `docs\01-use-case-3-tac-nhan.html` (đã duyệt, không đổi). Quan hệ: «include» và «extend» ghi bên cạnh.

| Mã | Tên | Tác nhân | Ghi chú quan hệ |
|---|---|---|---|
| UC001 | Đăng ký tài khoản | Sinh viên, Nhà tuyển dụng | «include» UC002 |
| UC002 | Xác thực email bằng OTP | (được UC001, UC004 gọi) | |
| UC003 | Đăng nhập, đăng xuất | Sinh viên, Nhà tuyển dụng, Quản trị viên | UC004 «extend» UC003 |
| UC004 | Quên mật khẩu | Sinh viên, Nhà tuyển dụng | «include» UC002 |
| UC005 | Đổi mật khẩu | Cả ba | |
| UC006 | Quản lý hồ sơ cá nhân | Sinh viên | UC007, UC008 «extend» UC006 (cũng gồm ảnh đại diện, bật/tắt cho nhà tuyển dụng tìm thấy hồ sơ) |
| UC007 | Đăng tải CV | Sinh viên | extend UC006 |
| UC008 | Tạo CV trực tuyến | Sinh viên | extend UC006 |
| UC009 | Tìm kiếm việc làm | Sinh viên | UC010 «extend» UC009 |
| UC010 | Tìm việc gần tôi | Sinh viên | extend UC009 |
| UC011 | Xem gợi ý việc làm thông minh | Sinh viên | |
| UC012 | Xem tin tuyển dụng | Sinh viên | UC013, UC014, UC015 «extend» UC012 |
| UC013 | Lưu việc làm | Sinh viên | extend UC012 |
| UC014 | Báo cáo tin vi phạm | Sinh viên | extend UC012 |
| UC015 | Ứng tuyển việc làm | Sinh viên | extend UC012 |
| UC016 | Theo dõi hồ sơ ứng tuyển | Sinh viên | UC017 «extend» UC016 |
| UC017 | Hủy ứng tuyển (rút hồ sơ) | Sinh viên | extend UC016 |
| UC018 | Quản lý hồ sơ doanh nghiệp | Nhà tuyển dụng | |
| UC019 | Đăng tin tuyển dụng | Nhà tuyển dụng | UC020 «extend» UC019 |
| UC020 | Thanh toán phí đăng tin | Nhà tuyển dụng (+ payOS) | extend UC019 |
| UC021 | Quản lý tin tuyển dụng | Nhà tuyển dụng | UC022, UC023 «extend» UC021 |
| UC022 | Sửa tin tuyển dụng | Nhà tuyển dụng | extend UC021 |
| UC023 | Đóng tin tuyển dụng | Nhà tuyển dụng | extend UC021 |
| UC024 | Duyệt hồ sơ ứng tuyển | Nhà tuyển dụng | UC025 «extend» UC024 (gồm cập nhật trạng thái hồ sơ) |
| UC025 | Mời phỏng vấn qua email | Nhà tuyển dụng (+ Brevo) | extend UC024 |
| UC026 | Theo dõi quá trình tuyển dụng | Nhà tuyển dụng | |
| UC027 | Xem thông báo | Sinh viên, Nhà tuyển dụng (+ Quản trị viên) | thông báo ở cái chuông và email |
| UC028 | Nhắn tin trao đổi | Sinh viên, Nhà tuyển dụng | |
| UC029 | Hỏi đáp với trợ lý AI | Sinh viên, Nhà tuyển dụng (+ Gemini) | |
| UC030 | Xác nhận hoàn thành công việc | Nhà tuyển dụng | |
| UC031 | Đánh giá sau khi làm việc | Nhà tuyển dụng (đánh giá sinh viên, một chiều), Sinh viên (xem, phản hồi) | UC032 «extend» UC031 |
| UC032 | Báo cáo đánh giá sai | Sinh viên (chỉ đánh giá từ 3 sao trở xuống) | extend UC031 |
| UC033 | Quản lý người dùng | Quản trị viên | UC034 «extend» UC033 |
| UC034 | Khóa, mở khóa tài khoản | Quản trị viên | extend UC033 |
| UC035 | Xác minh nhà tuyển dụng | Quản trị viên | |
| UC036 | Kiểm duyệt tin tuyển dụng | Quản trị viên | UC037 «extend» UC036 |
| UC037 | Gỡ tin vi phạm | Quản trị viên | extend UC036 |
| UC038 | Xử lý tin bị báo cáo | Quản trị viên | |
| UC039 | Xử lý khiếu nại về đánh giá | Quản trị viên | |
| UC040 | Quản lý ngành nghề, địa điểm | Quản trị viên | |
| UC041 | Xem thống kê, báo cáo | Quản trị viên | |

Các chức năng thật có trong hệ thống nhưng **không vẽ thành use case riêng** (mô tả như luồng con hoặc luồng thay thế trong use case gần nhất, hoặc ở Chương 2): tìm ứng viên và mời ứng tuyển + mở khóa xem hồ sơ 24 giờ (nhà tuyển dụng), góp ý của nhà tuyển dụng và xử lý góp ý, lịch sử thanh toán, xuất CSV/PDF thống kê, tùy chỉnh gợi ý, xem nhà tuyển dụng đã xem hồ sơ, phản hồi đánh giá, nhận xét giải trình khi tài khoản bị khóa.

## 4. Cách làm một sơ đồ cho đúng

1. Đọc mã theo chuỗi thật: trang web (`frontend/src/pages/...`) → hàm trong `lib/endpoints.ts` → tuyến ở Gateway (`backend/api-gateway`) → Controller → Service → Repository/entity → sự kiện Kafka (nếu có) → dịch vụ nhận. Tên lớp và phương thức trong sơ đồ sequence **phải là tên có thật**.
2. Viết spec JSON theo `README.md`, chạy `node cong-cu/render.js hinh/<tên>.json` (đặt `NODE_PATH=C:/Users/phamq/AppData/Local/Temp/claude/z--DoAnTotNghiep/66c0e721-40ba-4eee-9c26-f9efbd643358/scratchpad/shot/node_modules` trong Bash), **mở PNG bằng Read để xem**, sửa tới khi sạch (không đè chữ, không tràn, đường nối hợp lý).
3. Kiểm tra chéo: số bước trong bảng luồng chính = số bước trong activity; mọi nhánh lỗi trong activity có trong luồng thay thế/ngoại lệ; mã lỗi và thông báo trong sơ đồ là chuỗi có thật trong mã.
4. Cuối mỗi tệp Markdown ghi `<!-- NGUON: … -->` liệt kê các file mã đã dùng làm căn cứ.

## 5. Báo cáo khi xong

Trả lời **tối đa 120 từ**: các file đã tạo; chỗ nào `[CẦN XÁC NHẬN]`; điều gì trong mã khác với tài liệu `docs/` (nếu có). Không dán lại nội dung đã viết.
