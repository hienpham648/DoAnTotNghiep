# Phân tích Use Case

> Cập nhật 08/10/2026 theo hệ thống đã làm: 4 tác nhân, 4 hệ thống ngoài, 39 use case (38 use case chia thành 18 nhóm chức năng, và UC19 là use case chỉ được use case khác gọi).
> - **Sơ đồ đầy đủ (sơ đồ chính, mọi use case trên một hình):** [01-use-case-diagram.html](01-use-case-diagram.html), ảnh chèn báo cáo [01-use-case-diagram.png](01-use-case-diagram.png).
> - Sơ đồ tổng quát 18 nhóm chức năng (bản gom gọn): [01-use-case-tong-quat.html](01-use-case-tong-quat.html), ảnh [01-use-case-tong-quat.png](01-use-case-tong-quat.png).
> - Sơ đồ phân rã, mỗi tác nhân một hình: [01-use-case-phan-ra.html](01-use-case-phan-ra.html), ảnh: [Khách](01-use-case-phan-ra-khach.png), [Sinh viên](01-use-case-phan-ra-sinh-vien.png), [Nhà tuyển dụng](01-use-case-phan-ra-nha-tuyen-dung.png), [Quản trị viên](01-use-case-phan-ra-quan-tri-vien.png).
> - Cả ba dùng chung một cách đánh mã và một bộ tên, nên đem bản nào đi trình bày cũng khớp với bảng bên dưới.

## 1. Tác nhân (Actor)

| Tác nhân | Mô tả |
|---|---|
| **Khách** | Người chưa đăng nhập. Xem, tìm kiếm việc làm, xem tin tìm việc của sinh viên, đăng ký tài khoản. |
| **Sinh viên** | Tìm việc, tạo hồ sơ, ứng tuyển, theo dõi kết quả, đăng tin tìm việc, đánh giá nơi làm việc. |
| **Nhà tuyển dụng** | Doanh nghiệp, cửa hàng. Đăng tin và trả phí đăng tin, duyệt ứng viên, đánh giá sinh viên sau khi làm việc. |
| **Quản trị viên** | Quản lý người dùng, kiểm duyệt nội dung, quản lý danh mục, hỗ trợ người dùng, xem thống kê. |
| *Dịch vụ email (Brevo)* | Hệ thống ngoài: gửi mã OTP khi đăng ký, khôi phục mật khẩu; gửi email kèm các thông báo quan trọng. |
| *Bản đồ (OpenStreetMap)* | Hệ thống ngoài: nền bản đồ cho tìm việc gần tôi và ghim vị trí nơi làm việc. |
| *Cổng thanh toán (payOS)* | Hệ thống ngoài: tạo mã QR chuyển khoản và báo kết quả thanh toán phí đăng tin. |
| *Dịch vụ AI (Gemini)* | Hệ thống ngoài: trả lời câu hỏi của trợ lý AI. |

Không dùng tác nhân "Người dùng" và không vẽ quan hệ kế thừa giữa các tác nhân (theo góp ý của giảng viên hướng dẫn). Các use case dùng chung nối thẳng với từng tác nhân.

## 2. Danh sách Use Case

Quy tắc đặt tên: tên use case bắt đầu bằng động từ và nói rõ làm với cái gì. Các thao tác thêm, sửa, đóng của cùng một đối tượng được gộp thành một use case "Quản lý…"; cột Mô tả ghi rõ use case đó gồm những gì, để chức năng nào của phần mềm cũng tìm được trong bảng. Mã gồm mã nhóm và thứ tự trong nhóm, ví dụ UC12.2 là use case thứ hai của nhóm UC12; nhóm chỉ có một use case thì dùng luôn mã nhóm (UC02, UC03, UC07, UC08, UC10, UC11, UC14, UC18).

### 2.1. Khách

| Nhóm chức năng | Use case | Mô tả |
|---|---|---|
| **UC01 Tìm kiếm và xem việc làm** | UC01.1 Tìm kiếm việc làm | theo từ khóa, khu vực, ngành nghề, hình thức, yêu cầu CV, loại tin, mức lương |
|  | UC01.2 Tìm việc làm gần tôi | trong bán kính 1–20 km quanh vị trí hiện tại hoặc một điểm chọn trên bản đồ |
|  | UC01.3 Xem chi tiết tin tuyển dụng | mô tả, yêu cầu, quyền lợi, bản đồ nơi làm việc, việc làm tương tự |
|  | UC01.4 Xem thông tin nhà tuyển dụng | trang công ty, các tin đang tuyển, điểm và nhận xét đánh giá |
| **UC02 Xem tin tìm việc của sinh viên** | UC02 Xem tin tìm việc của sinh viên | xem danh sách (lọc theo từ khóa, thành phố, ngành nghề, ca làm) và chi tiết từng tin |
| **UC03 Đăng ký tài khoản** | UC03 Đăng ký tài khoản | tài khoản sinh viên hoặc nhà tuyển dụng; phải xác thực email (UC19) |

Sinh viên và nhà tuyển dụng đã đăng nhập cũng dùng được UC01, UC02.

### 2.2. Dùng chung

| Nhóm chức năng | Use case | Mô tả | Tác nhân |
|---|---|---|---|
| **UC04 Đăng nhập và quản lý tài khoản** | UC04.1 Đăng nhập, đăng xuất | đăng nhập bằng email và mật khẩu | Sinh viên, Nhà tuyển dụng, Quản trị viên |
|  | UC04.2 Khôi phục mật khẩu | khi quên mật khẩu; phải xác thực email (UC19) rồi đặt mật khẩu mới | Sinh viên, Nhà tuyển dụng, Quản trị viên |
|  | UC04.3 Quản lý tài khoản cá nhân | đổi mật khẩu; sinh viên và nhà tuyển dụng còn cập nhật ảnh đại diện, và nhắn giải trình với quản trị viên khi tài khoản bị khóa | Sinh viên, Nhà tuyển dụng, Quản trị viên |
| **UC05 Nhắn tin và nhận thông báo** | UC05.1 Xem thông báo | ở cái chuông; việc quan trọng có thêm email, tự tắt / bật được | Sinh viên, Nhà tuyển dụng, Quản trị viên |
|  | UC05.2 Nhắn tin trao đổi | giữa sinh viên và nhà tuyển dụng, sau khi ứng tuyển hoặc được chốt | Sinh viên, Nhà tuyển dụng |
|  | UC05.3 Gửi góp ý cho quản trị viên | đề xuất ngành nghề, địa điểm mới hoặc góp ý khác; xem phản hồi của quản trị viên | Nhà tuyển dụng |
| **UC06 Đánh giá sau khi làm việc** | UC06.1 Đánh giá sau khi làm việc | chấm 1–5 sao và viết nhận xét về bên còn lại | Sinh viên, Nhà tuyển dụng |
|  | UC06.2 Báo cáo đánh giá sai sự thật | tường thuật và gửi kèm tối đa 3 ảnh minh chứng | Sinh viên, Nhà tuyển dụng |
| **UC07 Hỏi đáp với trợ lý AI** | UC07 Hỏi đáp với trợ lý AI | tìm việc, góp ý hồ sơ, viết tin tuyển dụng, cách dùng web | Sinh viên, Nhà tuyển dụng |

### 2.3. Sinh viên

| Nhóm chức năng | Use case | Mô tả |
|---|---|---|
| **UC08 Quản lý hồ sơ và CV** | UC08 Quản lý hồ sơ và CV | cập nhật thông tin cá nhân, trường, ngành học, kỹ năng; tải lên, thay, xóa file CV |
| **UC09 Ứng tuyển và theo dõi hồ sơ** | UC09.1 Ứng tuyển việc làm | gửi hồ sơ kèm lời nhắn; CV trong hồ sơ được gửi kèm |
|  | UC09.2 Theo dõi hồ sơ ứng tuyển | xem trạng thái (chờ duyệt, được nhận, không phù hợp) và phản hồi; hủy hồ sơ đang chờ |
|  | UC09.3 Lưu việc làm | đánh dấu tin để xem lại sau |
|  | UC09.4 Báo cáo tin tuyển dụng vi phạm | nút "Báo xấu" ở trang chi tiết tin, nêu lý do |
| **UC10 Quản lý tin tìm việc** | UC10 Quản lý tin tìm việc | đăng, sửa, đóng tin tìm việc của mình |

### 2.4. Nhà tuyển dụng

| Nhóm chức năng | Use case | Mô tả |
|---|---|---|
| **UC11 Quản lý hồ sơ doanh nghiệp** | UC11 Quản lý hồ sơ doanh nghiệp | cập nhật thông tin, mã số thuế; hồ sơ đủ thông tin được gửi xác minh |
| **UC12 Quản lý tin tuyển dụng** | UC12.1 Quản lý tin tuyển dụng | đăng (chọn loại tin, ghim vị trí trên bản đồ), sửa, đóng tin |
|  | UC12.2 Thanh toán phí đăng tin | quét mã QR chuyển khoản sau khi tin được duyệt; xem lịch sử thanh toán |
| **UC13 Quản lý ứng viên** | UC13.1 Duyệt hồ sơ ứng tuyển | xem danh sách ứng viên của từng tin, nhận hoặc từ chối kèm phản hồi |
|  | UC13.2 Chốt ứng viên từ tin tìm việc | chọn sinh viên đã đăng tin tìm việc |
|  | UC13.3 Xác nhận hoàn thành công việc | xác nhận sinh viên đã làm xong; sau đó hai bên mới đánh giá được |
| **UC14 Theo dõi quá trình tuyển dụng** | UC14 Theo dõi quá trình tuyển dụng | lượt xem, số hồ sơ, tiến độ từng tin |

### 2.5. Quản trị viên

| Nhóm chức năng | Use case | Mô tả |
|---|---|---|
| **UC15 Quản lý người dùng** | UC15.1 Quản lý tài khoản người dùng | xem danh sách, khóa / mở khóa tài khoản, khóa / mở khóa tin nhắn |
|  | UC15.2 Xác minh nhà tuyển dụng | duyệt hoặc từ chối hồ sơ doanh nghiệp |
|  | UC15.3 Trao đổi với tài khoản bị khóa | đọc và trả lời giải trình của tài khoản đang bị khóa, quyết định mở khóa |
| **UC16 Kiểm duyệt nội dung** | UC16.1 Kiểm duyệt tin tuyển dụng | duyệt, từ chối, gỡ tin đang hiển thị |
|  | UC16.2 Kiểm duyệt tin tìm việc | duyệt hoặc từ chối |
|  | UC16.3 Xử lý báo cáo tin vi phạm | gỡ tin hoặc bỏ qua báo cáo |
|  | UC16.4 Xử lý đánh giá bị báo cáo | gỡ hoặc giữ lại đánh giá, xem ảnh minh chứng |
| **UC17 Quản lý danh mục** | UC17.1 Quản lý danh mục | thêm, đổi tên, xóa ngành nghề và địa điểm |
|  | UC17.2 Xử lý góp ý của nhà tuyển dụng | tiếp nhận (thêm vào danh mục) hoặc không tiếp nhận |
| **UC18 Thống kê, báo cáo** | UC18 Xem thống kê, báo cáo | thống kê theo khoảng thời gian, xuất CSV / bản in, xem giao dịch thanh toán |

Quản trị viên cũng dùng UC04.1, UC04.2, UC04.3, UC05.1.

### 2.6. Use case được gọi

| Use case | Mô tả |
|---|---|
| UC19 Xác thực email bằng mã OTP | Hệ thống gửi mã tới email, người dùng nhập mã (hết hạn sau vài phút, sai quá 5 lần thì hủy). Tác nhân không gọi trực tiếp; được UC03 và UC04.2 gọi. |

### 2.7. Quan hệ

| Quan hệ | Ý nghĩa |
|---|---|
| UC03 Đăng ký tài khoản **«include»** UC19 Xác thực email bằng mã OTP | Đăng ký luôn phải qua bước nhập mã gửi tới email. |
| UC04.2 Khôi phục mật khẩu **«include»** UC19 Xác thực email bằng mã OTP | Khôi phục mật khẩu cũng luôn qua bước đó, nên bước nhập mã tách thành một use case dùng chung. |
| UC01.2 Tìm việc làm gần tôi **«extend»** UC01.1 Tìm kiếm việc làm | Tìm theo vị trí là lựa chọn thêm, dùng hoặc không. |
| Nhóm chức năng **«include»** use case của nhóm | Chỉ dùng trong sơ đồ phân rã. |
| UC19 nối với Dịch vụ email | Mã OTP gửi qua Brevo (sơ đồ tổng quát và phân rã không vẽ UC19 nên nối Brevo thẳng với UC03, UC04.2). |
| UC01.2 nối với Bản đồ | Nền bản đồ OpenStreetMap. UC12.1 cũng dùng bản đồ khi ghim vị trí (không vẽ đường nối cho gọn). |
| UC12.2 nối với Cổng thanh toán | payOS tạo mã QR và báo lại khi tiền về. |
| UC07 nối với Dịch vụ AI | Gemini tạo câu trả lời; dữ liệu việc làm do hệ thống tra rồi đưa cho AI. |

Ghi chú:
- Việc phải đăng nhập là **tiền điều kiện**, ghi trong đặc tả từng use case, không vẽ «include» Đăng nhập.
- UC13.3 là tiền điều kiện của UC06.1: nhà tuyển dụng xác nhận hoàn thành công việc thì hai bên mới đánh giá nhau được.
- UC16.1 (duyệt) là tiền điều kiện của UC12.2: tin được duyệt rồi mới thanh toán; tin thường đầu tiên của mỗi tài khoản được miễn phí.
- Trang hướng dẫn sử dụng trên web là trang nội dung tĩnh, không tính là use case.

## 3. Đối chiếu với chuẩn đầu ra của đề tài

| Chuẩn đầu ra | Nhóm use case |
|---|---|
| Sinh viên: đăng ký, quản lý tài khoản | UC03, UC04 |
| Sinh viên: tạo và cập nhật hồ sơ (CV) | UC08 |
| Sinh viên: tìm việc theo tiêu chí | UC01 |
| Sinh viên: ứng tuyển, theo dõi trạng thái | UC09 |
| Nhà tuyển dụng: đăng ký, quản lý tài khoản doanh nghiệp | UC03, UC04, UC11 |
| Nhà tuyển dụng: đăng tin tuyển dụng | UC12 |
| Nhà tuyển dụng: quản lý ứng viên, duyệt và phản hồi hồ sơ | UC13 |
| Nhà tuyển dụng: theo dõi tuyển dụng, đánh giá nhân viên (phần mô tả đề tài) | UC14, UC06 |
| Quản trị: quản lý người dùng | UC15 |
| Quản trị: quản lý tin, kiểm duyệt nội dung | UC16 |
| Quản trị: thống kê | UC18 |
| Mở rộng: chatbot hỗ trợ | UC07 |

## 4. Chưa có trong hệ thống

- **Ứng dụng di động** (đề tài để ở phần mở rộng, không bắt buộc).
- **Gia hạn / đăng lại tin đã hết hạn**, **hoàn tiền**, **hóa đơn**.
- **Bên viết đánh giá giải trình khi bị báo cáo.**

## 5. Việc còn lại

- Đem sơ đồ đầy đủ lên cho giảng viên xem (kèm bản tổng quát và phân rã để dự phòng), ghi lại góp ý rồi sửa.
- Viết đặc tả cho các use case chính.
