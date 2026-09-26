# Phân tích Use Case

> Trạng thái: **bản nháp**, chờ nhóm duyệt.

## 1. Tác nhân (Actor)

| Tác nhân | Mô tả |
|---|---|
| **Khách** | Người chưa đăng nhập. Xem và tìm kiếm việc làm. |
| **Sinh viên** | Tìm việc, tạo hồ sơ, ứng tuyển, theo dõi kết quả. |
| **Nhà tuyển dụng** | Doanh nghiệp, cửa hàng. Đăng tin, quản lý và duyệt ứng viên. |
| **Quản trị viên** | Quản lý người dùng, kiểm duyệt nội dung, xem thống kê. |
| *Dịch vụ email (Brevo)* | Tác nhân phụ: gửi OTP, email thông báo. |
| *Firebase (FCM)* | Tác nhân phụ: gửi thông báo đẩy tới app. |

Quan hệ tổng quát hóa:
- **Người dùng** kế thừa **Khách**: người đã đăng nhập cũng xem và tìm việc được như khách.
- **Sinh viên**, **Nhà tuyển dụng** và **Quản trị viên** kế thừa **Người dùng** (có chung đăng nhập, đăng xuất, đổi mật khẩu…).

## 2. Danh sách Use Case

### 2.1. Khách

| Mã | Use Case |
|---|---|
| UC01 | Xem danh sách việc làm |
| UC02 | Tìm kiếm, lọc việc làm (vị trí, địa điểm, mức lương, thời gian làm việc) |
| UC03 | Xem chi tiết tin tuyển dụng |
| UC04 | Xem thông tin nhà tuyển dụng |
| UC05 | Đăng ký tài khoản (sinh viên hoặc nhà tuyển dụng, xác thực OTP qua email) |

### 2.2. Người dùng (chung cho mọi vai trò đã đăng nhập)

| Mã | Use Case |
|---|---|
| UC06 | Đăng nhập |
| UC07 | Đăng xuất |
| UC08 | Quên mật khẩu (OTP qua email) |
| UC09 | Đổi mật khẩu |
| UC10 | Xem thông báo |

### 2.3. Sinh viên

| Mã | Use Case |
|---|---|
| UC11 | Quản lý hồ sơ cá nhân (thông tin, kỹ năng, lịch rảnh) |
| UC12 | Quản lý CV (tải lên file PDF) |
| UC13 | Ứng tuyển việc làm |
| UC14 | Theo dõi trạng thái hồ sơ ứng tuyển |
| UC15 | Hủy ứng tuyển (khi hồ sơ chưa được xử lý) |
| UC16 | Lưu việc làm yêu thích |

### 2.4. Nhà tuyển dụng

| Mã | Use Case |
|---|---|
| UC17 | Quản lý hồ sơ doanh nghiệp (tên, logo, địa chỉ, mô tả) |
| UC18 | Quản lý tin tuyển dụng (đăng, sửa, đóng, xóa) |
| UC19 | Xem danh sách ứng viên theo từng tin |
| UC20 | Xem hồ sơ, CV ứng viên |
| UC21 | Duyệt / từ chối hồ sơ ứng tuyển (kèm phản hồi) |
| UC22 | Đánh giá nhân viên sau khi làm việc |
| UC23 | Xem thống kê tin tuyển dụng của mình |

### 2.5. Quản trị viên

| Mã | Use Case |
|---|---|
| UC24 | Quản lý người dùng (xem, khóa / mở khóa tài khoản) |
| UC25 | Xác minh tài khoản nhà tuyển dụng |
| UC26 | Kiểm duyệt tin tuyển dụng (duyệt / từ chối) |
| UC27 | Quản lý danh mục (ngành nghề, khu vực) |
| UC28 | Xem thống kê, báo cáo (số việc làm, ứng viên, lượt ứng tuyển) |

### 2.6. Quan hệ include / extend

| Quan hệ | Ý nghĩa |
|---|---|
| UC02 Tìm kiếm **«extend»** UC01 Xem danh sách việc làm | Người dùng có thể lọc thêm khi xem danh sách. |
| UC21 Duyệt hồ sơ **«include»** Gửi thông báo | Duyệt hoặc từ chối đều gửi thông báo cho sinh viên (email + FCM). |
| UC26 Kiểm duyệt tin **«include»** Gửi thông báo | Báo kết quả kiểm duyệt cho nhà tuyển dụng. |

Ghi chú:
- Không vẽ «include» Đăng nhập cho từng use case, vì cách này làm sơ đồ rối. Việc phải đăng nhập được ghi ở **tiền điều kiện** trong đặc tả từng use case.
- Không vẽ Ứng tuyển «include» Xem chi tiết tin. Xem chi tiết tin chỉ là bước người dùng làm trước (tiền điều kiện), không phải phần bắt buộc bên trong hành động ứng tuyển.

## 3. Sơ đồ Use Case tổng quát (PlantUML)

Dán đoạn code dưới đây vào https://www.plantuml.com/plantuml để xuất ảnh, hoặc dùng extension PlantUML trong VS Code.

```plantuml
@startuml
left to right direction
skinparam packageStyle rectangle

actor "Khách" as Guest
actor "Người dùng" as User
actor "Sinh viên" as Student
actor "Nhà tuyển dụng" as Employer
actor "Quản trị viên" as Admin
actor "Dịch vụ email" as Email <<system>>
actor "Firebase FCM" as FCM <<system>>

User -|> Guest
Student -|> User
Employer -|> User
Admin -|> User

rectangle "Hệ thống quản lý việc làm bán thời gian" {
  usecase "Xem danh sách việc làm" as UC01
  usecase "Tìm kiếm, lọc việc làm" as UC02
  usecase "Xem chi tiết tin tuyển dụng" as UC03
  usecase "Xem thông tin nhà tuyển dụng" as UC04
  usecase "Đăng ký tài khoản" as UC05

  usecase "Đăng nhập" as UC06
  usecase "Đăng xuất" as UC07
  usecase "Quên mật khẩu" as UC08
  usecase "Đổi mật khẩu" as UC09
  usecase "Xem thông báo" as UC10

  usecase "Quản lý hồ sơ cá nhân" as UC11
  usecase "Quản lý CV" as UC12
  usecase "Ứng tuyển việc làm" as UC13
  usecase "Theo dõi trạng thái ứng tuyển" as UC14
  usecase "Hủy ứng tuyển" as UC15
  usecase "Lưu việc làm yêu thích" as UC16

  usecase "Quản lý hồ sơ doanh nghiệp" as UC17
  usecase "Quản lý tin tuyển dụng" as UC18
  usecase "Xem danh sách ứng viên" as UC19
  usecase "Xem hồ sơ, CV ứng viên" as UC20
  usecase "Duyệt / từ chối hồ sơ" as UC21
  usecase "Đánh giá nhân viên" as UC22
  usecase "Xem thống kê tin của mình" as UC23

  usecase "Quản lý người dùng" as UC24
  usecase "Xác minh nhà tuyển dụng" as UC25
  usecase "Kiểm duyệt tin tuyển dụng" as UC26
  usecase "Quản lý danh mục" as UC27
  usecase "Xem thống kê, báo cáo" as UC28

  usecase "Gửi thông báo" as NOTI
}

Guest --> UC01
Guest --> UC03
Guest --> UC04
Guest --> UC05
UC02 .> UC01 : <<extend>>

User --> UC06
User --> UC07
User --> UC08
User --> UC09
User --> UC10

Student --> UC11
Student --> UC12
Student --> UC13
Student --> UC14
Student --> UC15
Student --> UC16

Employer --> UC17
Employer --> UC18
Employer --> UC19
Employer --> UC20
Employer --> UC21
Employer --> UC22
Employer --> UC23
UC21 .> NOTI : <<include>>

Admin --> UC24
Admin --> UC25
Admin --> UC26
Admin --> UC27
Admin --> UC28
UC26 .> NOTI : <<include>>

UC05 --> Email
UC08 --> Email
NOTI --> Email
NOTI --> FCM
@enduml
```

## 4. Câu hỏi nhóm cần quyết định

1. **Tin tuyển dụng có phải chờ admin duyệt mới hiển thị không?** (Bản nháp đang để: có, qua UC26.)
2. **Tài khoản nhà tuyển dụng có cần admin xác minh không?** (Bản nháp đang để: có, qua UC25, để tránh tin lừa đảo.)
3. **Sinh viên có được đánh giá ngược lại nhà tuyển dụng không?** (Đề tài chỉ nêu nhà tuyển dụng đánh giá nhân viên. Bản nháp chưa có.)
4. **Có làm chat giữa sinh viên và nhà tuyển dụng không?** (Bản nháp chưa có, để ở hướng phát triển.)
5. **Sinh viên có cần xác minh là sinh viên thật không** (email trường, mã số sinh viên)?
