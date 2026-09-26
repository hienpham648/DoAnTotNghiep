# Backend – Spring Boot

Java 21 (chạy được trên JDK 21 trở lên) + Spring Boot 4 + Spring Security + Spring Data JPA + PostgreSQL.

## Chuẩn bị (làm một lần)

1. Database `datndatabase` đã chạy đủ các file theo thứ tự trong [../docs/02-database.md](../docs/02-database.md) (01 → 15, bỏ 02 và 06 là dữ liệu mẫu), và đã tạo tài khoản quản trị bằng `database/tao-admin.sql`.
2. Sao chép `local.properties.example` thành `local.properties` (cùng thư mục), điền mật khẩu PostgreSQL và khóa bí mật JWT (`app.jwt.secret`, chuỗi ngẫu nhiên tối thiểu 32 ký tự):
   ```
   spring.datasource.password=mật_khẩu_của_bạn
   ```
   File `local.properties` không bị đưa lên GitHub.

## Chạy

```
cd backend
.\mvnw spring-boot:run
```

Lần đầu Maven tải thư viện, mất vài phút. Thấy dòng `Started BackendApplication` là chạy xong, backend ở http://localhost:8080.

Web (`cd web`, `npm run dev`) tự chuyển các lời gọi `/api` sang backend.

## Gửi email

- **Chưa cấu hình Brevo** (mặc định): không gửi email thật, mã OTP được in ra cửa sổ chạy backend, dòng có chữ `[CHẾ ĐỘ PHÁT TRIỂN]`.
- **Gửi email thật:** tạo tài khoản brevo.com, xác minh email người gửi (Senders), tạo API key (SMTP & API → API Keys), rồi điền vào `local.properties`:
  ```
  app.mail.brevo-api-key=...
  app.mail.from-email=email_da_xac_minh@gmail.com
  ```

## API hiện có

| Phương thức | Đường dẫn | Chức năng |
|---|---|---|
| POST | `/api/auth/register` | Đăng ký (sinh viên / nhà tuyển dụng), gửi OTP |
| POST | `/api/auth/verify-email` | Nhập OTP để kích hoạt tài khoản |
| POST | `/api/auth/resend-otp` | Gửi lại OTP (cách nhau 60 giây) |
| POST | `/api/auth/forgot-password` | Quên mật khẩu: gửi mã đặt lại về email (luôn trả kết quả giống nhau để không lộ email) |
| POST | `/api/auth/forgot-password/verify` | Kiểm tra mã, đúng thì trả vé đổi mật khẩu (10 phút, dùng một lần) |
| POST | `/api/auth/reset-password` | Đặt mật khẩu mới bằng vé, đăng xuất khỏi mọi thiết bị |
| POST | `/api/auth/change-password` | Đổi mật khẩu khi đang đăng nhập (cần access token), trả phiên mới cho máy hiện tại |
| POST | `/api/auth/login` | Đăng nhập, trả access token (JWT, 15 phút) + refresh token (7 ngày) |
| POST | `/api/auth/refresh` | Đổi refresh token lấy cặp token mới (token cũ bị thu hồi) |
| POST | `/api/auth/logout` | Đăng xuất, thu hồi refresh token |
| GET | `/api/auth/me` | Thông tin người đang đăng nhập (cần header `Authorization: Bearer <access token>`) |

**Dữ liệu (cần access token đúng vai trò, trừ nhóm công khai):**

| Nhóm | Đường dẫn |
|---|---|
| Công khai | `GET /api/jobs` (lọc: q, city, category, minHourly, shifts, sort), `GET /api/jobs/{id}`, `GET /api/companies/{id}`, `GET /api/categories`, `GET /api/cities`, tin tìm việc của sinh viên `GET /api/talent-posts` (lọc: q, city, category, shifts, limit), `GET /api/talent-posts/{id}` |
| Nhà tuyển dụng / quản trị | `GET /api/talent-posts/{id}/contact` (email, số điện thoại), `GET /api/talent-posts/{id}/cv` |
| Sinh viên `/api/student` | `GET/PUT /profile`, `POST/GET/DELETE /cv` (CV PDF, tối đa 5 MB), `GET/POST /applications`, `POST /applications/{id}/cancel`, `GET /saved-jobs`, `PUT/DELETE /saved-jobs/{jobId}`, `GET /recommendations`, `GET/POST /posts` (tin tìm việc), `POST /posts/{id}/close` |
| Nhà tuyển dụng `/api/employer` | `GET /dashboard`, `GET/POST /jobs`, `POST /jobs/{id}/close`, `GET /jobs/{id}/applications`, `GET /applications/{id}/cv`, `POST /applications/{id}/review`, chốt ứng viên `GET/POST /picks`, `GET /picks/by-post/{postId}` |
| Quản trị `/api/admin` | `GET /dashboard`, `GET /jobs?status=`, `POST /jobs/{id}/approve` và `/reject`, `POST /companies/{id}/verify` và `/reject`, `GET /users`, `POST /users/{id}/lock` và `/unlock`, khóa tin nhắn `POST /users/{id}/chat-lock` và `/chat-unlock`, `GET /posts?status=`, `POST /posts/{id}/approve` và `/reject` |
| Thông báo `/api/notifications` (mọi vai trò) | `GET /` (mới nhất), `GET /unread`, `POST /read-all` (mở chuông = đã xem), `POST /{id}/read` |
| Liên hệ quản trị viên `/api/support` (sinh viên, nhà tuyển dụng, kể cả khi bị khóa) | `GET/POST /messages`, `GET /unread` |
| Hộp thư hỗ trợ `/api/admin/support` (quản trị) | `GET /threads`, `GET /threads/{id}`, `GET/POST /threads/{id}/messages`, `POST /users/{userId}` (nhắn trước cho người dùng), `GET /unread` |
| Nhắn tin `/api/chat` (sinh viên, nhà tuyển dụng) | `GET/POST /conversations` (mở bằng `applicationId`), `GET /conversations/{id}`, `GET /conversations/{id}/messages?after=`, `POST /conversations/{id}/messages`, `GET /unread` |

**Tài khoản bị khóa** vẫn đăng nhập được, nhưng `LockedAccountFilter` chỉ cho gọi `/api/auth/**` và `/api/support/**`; các API khác trả 403 kèm `code: ACCOUNT_LOCKED`. Trạng thái kiểm tra trong database ở mỗi yêu cầu nên khóa / mở khóa có hiệu lực ngay.

Database đang dùng không có tài khoản mẫu (đã xóa ngày 27/09/2026). Dữ liệu demo nếu cần: `database/du-lieu-mau/`.

## Cấu trúc code

```
src/main/java/vn/viecsv/backend/
├── auth/     đăng ký, OTP, đăng nhập, mật khẩu (Controller → Service → Repository)
├── job/      tin tuyển dụng, đơn ứng tuyển, API công khai
├── student/  chức năng sinh viên
├── employer/ chức năng nhà tuyển dụng
├── admin/    chức năng quản trị
├── post/     tin tìm việc của sinh viên
├── chat/     chốt ứng viên, nhắn tin
├── support/  liên hệ quản trị viên
├── notification/ thông báo (cái chuông)
├── storage/  lưu file CV (thư mục uploads/)
├── user/     tài khoản, hồ sơ sinh viên, nhà tuyển dụng
├── mail/     gửi email qua Brevo
├── config/   Spring Security, mã hóa mật khẩu BCrypt
└── common/   xử lý lỗi, trả thông báo tiếng Việt
```
