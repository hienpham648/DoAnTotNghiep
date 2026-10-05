# Phân tích Use Case

> Cập nhật 03/10/2026 theo hệ thống đã làm: 4 tác nhân, 2 hệ thống ngoài, 32 use case.
> Sơ đồ: [01-use-case-diagram.html](01-use-case-diagram.html) (mở bằng trình duyệt), ảnh chèn báo cáo: [01-use-case-diagram.png](01-use-case-diagram.png).
> Bản rút gọn 14 use case bám theo đề tài (bản nháp, chờ nhóm duyệt): [01-use-case-diagram-rut-gon.html](01-use-case-diagram-rut-gon.html).

## 1. Tác nhân (Actor)

| Tác nhân | Mô tả |
|---|---|
| **Khách** | Người chưa đăng nhập. Xem, tìm kiếm việc làm, đăng ký tài khoản. |
| **Sinh viên** | Tìm việc, tạo hồ sơ, ứng tuyển, theo dõi kết quả, đăng tin tìm việc. |
| **Nhà tuyển dụng** | Doanh nghiệp, cửa hàng. Đăng tin, quản lý và duyệt ứng viên. |
| **Quản trị viên** | Quản lý người dùng, kiểm duyệt nội dung, hỗ trợ người dùng, xem thống kê. |
| *Dịch vụ email (Brevo)* | Hệ thống ngoài: gửi mã OTP khi đăng ký và quên mật khẩu. |
| *Bản đồ (OpenStreetMap)* | Hệ thống ngoài: nền bản đồ cho tìm việc gần tôi và ghim vị trí nơi làm việc. |

Không dùng tác nhân "Người dùng" và không vẽ quan hệ kế thừa giữa các tác nhân (theo góp ý của giảng viên hướng dẫn). Các use case dùng chung nối thẳng với từng tác nhân.

## 2. Danh sách Use Case

### 2.1. Khách

| Mã | Use Case |
|---|---|
| UC01 | Xem chi tiết tin tuyển dụng |
| UC02 | Xem thông tin nhà tuyển dụng |
| UC03 | Xem danh sách sinh viên tìm việc |
| UC04 | Đăng ký tài khoản (sinh viên hoặc nhà tuyển dụng, xác thực OTP qua email) |
| UC05 | Tìm kiếm việc làm (từ khóa, thành phố, ngành nghề, mức lương, ca làm) |
| UC06 | Tìm việc gần tôi (trong bán kính 1–20 km trên bản đồ), mở rộng của UC05 |

Sinh viên đã đăng nhập cũng dùng được UC01–UC06.

### 2.2. Dùng chung

| Mã | Use Case | Tác nhân |
|---|---|---|
| UC07 | Quên mật khẩu (OTP qua email) | Sinh viên, Nhà tuyển dụng, Quản trị viên |
| UC08 | Đăng nhập, đăng xuất | Sinh viên, Nhà tuyển dụng, Quản trị viên |
| UC09 | Đổi mật khẩu | Sinh viên, Nhà tuyển dụng, Quản trị viên |
| UC10 | Xem thông báo | Sinh viên, Nhà tuyển dụng, Quản trị viên |
| UC11 | Nhắn tin (giữa sinh viên và nhà tuyển dụng) | Sinh viên, Nhà tuyển dụng |
| UC12 | Liên hệ quản trị viên (kể cả khi tài khoản bị khóa) | Sinh viên, Nhà tuyển dụng |

### 2.3. Sinh viên

| Mã | Use Case |
|---|---|
| UC13 | Quản lý hồ sơ cá nhân (thông tin, kỹ năng, lịch rảnh) |
| UC14 | Quản lý CV (tải lên, xem, thay, xóa file PDF) |
| UC15 | Xem việc làm gợi ý |
| UC16 | Ứng tuyển việc làm |
| UC17 | Theo dõi, hủy ứng tuyển |
| UC18 | Lưu việc làm |
| UC19 | Đăng tin tìm việc (đăng, đóng tin) |

### 2.4. Nhà tuyển dụng

| Mã | Use Case |
|---|---|
| UC20 | Quản lý hồ sơ doanh nghiệp |
| UC21 | Quản lý tin tuyển dụng (đăng, ghim vị trí trên bản đồ, đóng tin) |
| UC22 | Xem danh sách ứng viên theo từng tin |
| UC23 | Xem hồ sơ, CV ứng viên |
| UC24 | Duyệt / phản hồi hồ sơ ứng tuyển |
| UC25 | Chốt ứng viên (từ tin tìm việc của sinh viên) |
| UC26 | Xem tổng quan tuyển dụng |

### 2.5. Quản trị viên

| Mã | Use Case |
|---|---|
| UC27 | Quản lý người dùng (xem, khóa / mở khóa tài khoản, khóa / mở khóa tin nhắn) |
| UC28 | Xác minh nhà tuyển dụng |
| UC29 | Kiểm duyệt tin tuyển dụng (duyệt / từ chối) |
| UC30 | Kiểm duyệt tin tìm việc (duyệt / từ chối) |
| UC31 | Hỗ trợ người dùng (hộp thư chung) |
| UC32 | Xem thống kê (số việc làm, ứng viên, lượt ứng tuyển) |

### 2.6. Quan hệ giữa các use case và hệ thống ngoài

| Quan hệ | Ý nghĩa |
|---|---|
| UC06 Tìm việc gần tôi **«extend»** UC05 Tìm kiếm việc làm | Tìm theo vị trí là cách tìm thêm, người dùng có thể dùng hoặc không. |
| UC04, UC07 nối với Dịch vụ email | Mã OTP gửi qua Brevo khi đăng ký và khi quên mật khẩu. |
| UC06 nối với Bản đồ | Nền bản đồ OpenStreetMap. UC21 cũng dùng bản đồ khi ghim vị trí (không vẽ đường nối cho gọn). |

Ghi chú:
- Việc phải đăng nhập là **tiền điều kiện**, ghi trong đặc tả từng use case, không vẽ «include» Đăng nhập.
- Duyệt hồ sơ (UC24), kiểm duyệt tin (UC29, UC30), xác minh (UC28), chốt ứng viên (UC25) đều tạo thông báo cho người liên quan; người nhận xem ở UC10.

## 3. Chưa có trong hệ thống

- **Đánh giá nhân viên sau khi làm việc:** đề tài yêu cầu, chưa cài đặt.
- **Thanh toán phí dịch vụ:** nhóm đang cân nhắc (đăng tin miễn phí, trả tiền để đẩy tin nổi bật qua VNPay), chưa cài đặt.
- **Quản lý danh mục ngành nghề, thành phố:** dữ liệu nhập bằng script SQL, chưa có màn hình quản trị.

## 4. Việc còn lại

- Chốt với giảng viên: dùng sơ đồ đầy đủ (32 use case) hay bản rút gọn (14 use case) trong báo cáo.
- Viết đặc tả từng use case.
