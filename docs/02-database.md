# Thiết kế cơ sở dữ liệu

> Hệ quản trị: **PostgreSQL 14+** (đổi từ MariaDB ngày 26/09/2026, theo bộ công nghệ nhóm tham khảo). Tên database: `datndatabase`, bảng mã **UTF8**.
> Script trong [../database/](../database/), chạy theo thứ tự `01_schema` → `03_auth` → `04_refresh_tokens` → `05_jobs` → `07_company_contact` → `08_job_location` → `09_cv_files` → `10_student_posts` → `11_chat` → `12_support` → `13_notifications` → `14_cities` → `15_chat_lock` (không có 02, 06: đó là dữ liệu mẫu, đã chuyển sang `database/du-lieu-mau/`, không bắt buộc). Mỗi phần bên dưới ghi rõ file nào tạo bảng nào.

## Phạm vi hiện tại

**Phần 1: tài khoản và hồ sơ** của Sinh viên, Nhà tuyển dụng, Quản trị viên.

**Phần 2: xác thực** ([../database/03_auth.sql](../database/03_auth.sql)): bảng `email_otps` lưu mã OTP gửi qua email, dùng chung cho xác thực email khi đăng ký và đặt lại mật khẩu.

| Cột | Ý nghĩa |
|---|---|
| `user_id` | Tài khoản nhận mã (xóa tài khoản thì mã xóa theo) |
| `purpose` | `verify_email` hoặc `reset_password` |
| `code_hash` | Mã OTP đã băm BCrypt, không lưu mã gốc |
| `expires_at` | Hết hạn sau 5 phút |
| `attempts` | Số lần nhập sai, tối đa 5 (ràng buộc CHECK) |
| `used_at` | Thời điểm dùng mã; mỗi mã chỉ dùng một lần |
| `created_at` | Dùng để tính 60 giây chờ trước khi gửi lại |

Backend khóa dòng mã khi kiểm tra (`SELECT ... FOR UPDATE`), nên hai lần nhập mã cùng lúc không đếm sai số lần hoặc dùng một mã hai lần.

**Phần 3: phiên đăng nhập** ([../database/04_refresh_tokens.sql](../database/04_refresh_tokens.sql)): bảng `refresh_tokens`, mỗi dòng là một phiên đăng nhập trên một thiết bị.

- **Access token** (JWT, sống 15 phút) chứa mã người dùng và vai trò, **không lưu** trong database. Backend kiểm tra bằng chữ ký.
- **Refresh token** (sống 7 ngày) dùng để xin access token mới. Database chỉ lưu **mã băm SHA-256**, nên lộ database cũng không dùng được token.
- **Xoay vòng token:** mỗi lần làm mới, token cũ bị thu hồi (`revoked_at`) và cấp token mới. Nếu token đã thu hồi bị gửi lại (dấu hiệu bị đánh cắp), backend **thu hồi mọi phiên** của tài khoản đó.
- Đăng xuất = thu hồi refresh token của thiết bị đó.

**Phần 4: tuyển dụng** ([../database/05_jobs.sql](../database/05_jobs.sql), kèm 6 ngành nghề ban đầu):

| Bảng | Nội dung | Ràng buộc đáng chú ý |
|---|---|---|
| `categories` | Ngành nghề | Tên không trùng (không phân biệt hoa thường) |
| `jobs` | Tin tuyển dụng | Lương tối đa ≥ tối thiểu; số lượng 1–500; bị từ chối phải có lý do. Tin mới ở trạng thái `pending`, chỉ hiện công khai khi `approved` và còn hạn |
| `job_shifts` | Ca làm của tin (sáng, chiều, tối, đêm) | Nhiều - nhiều |
| `applications` | Đơn ứng tuyển | **Một sinh viên không ứng tuyển một tin hai lần** (chỉ mục UNIQUE có điều kiện, trừ đơn đã hủy) |
| `saved_jobs` | Việc đã lưu | Khóa chính (sinh viên, tin) |

**Không nhận vượt số lượng cần tuyển:** khi nhà tuyển dụng bấm "Nhận", backend khóa dòng tin (`SELECT ... FOR UPDATE`) rồi mới đếm số người đã nhận, nên hai lần bấm cùng lúc cũng không vượt `slots`.

**Phần 5: vị trí trên bản đồ** ([../database/08_job_location.sql](../database/08_job_location.sql)): thêm cột `latitude`, `longitude` vào `jobs` (không bắt buộc, có thì phải đủ cả hai, ràng buộc CHECK). Tìm "Việc gần tôi": backend lọc nhanh theo khung vĩ độ / kinh độ (có chỉ mục), rồi tính khoảng cách chính xác bằng công thức Haversine và sắp gần nhất trước. Vị trí của sinh viên **không lưu** vào database, chỉ gửi kèm lúc tìm.

Hồ sơ doanh nghiệp: cột `contact_email` của `companies` thêm bằng [../database/07_company_contact.sql](../database/07_company_contact.sql).

**Phần 6: file CV** ([../database/09_cv_files.sql](../database/09_cv_files.sql)): file không lưu trong database, chỉ lưu **khóa** (đường dẫn trong kho lưu trữ). `student_profiles.cv_url` là CV hiện tại (thêm `cv_uploaded_at`); `applications.cv_file_key`, `cv_file_name` là **bản chụp CV lúc ứng tuyển**, nên sinh viên đổi CV sau đó thì nhà tuyển dụng vẫn xem đúng bản đã nộp. File cũ chỉ bị xóa khi không còn đơn nào dùng.

**Phần 7: tin tìm việc của sinh viên** ([../database/10_student_posts.sql](../database/10_student_posts.sql)):
- Bảng `student_posts`: sinh viên tự đăng nhu cầu tìm việc (tiêu đề, ngành nghề, thành phố, lương mong muốn không bắt buộc, giới thiệu). Dùng lại kiểu `job_status`, nên tin cũng qua kiểm duyệt như tin tuyển dụng (chờ duyệt → hiển thị / bị từ chối → đóng). Lương mong muốn và đơn vị phải có đủ cả hai hoặc bỏ trống cả hai (CHECK).
- Tin giữ **bản chụp CV** lúc đăng (`cv_file_key`, `cv_file_name`), giống đơn ứng tuyển.
- Bảng `student_post_shifts`: các ca sinh viên có thể làm (nhiều - nhiều).
- Quy tắc ở backend: mỗi sinh viên tối đa 3 tin đang chờ duyệt / đang hiển thị. Danh sách công khai không trả email, số điện thoại; chỉ nhà tuyển dụng và quản trị viên mới xem được liên hệ và CV.

**Phần 8: chốt ứng viên và nhắn tin** ([../database/11_chat.sql](../database/11_chat.sql)):
- `candidate_picks`: nhà tuyển dụng chốt sinh viên từ tin tìm việc. UNIQUE (nhà tuyển dụng, sinh viên), nên chốt lại không tạo trùng.
- `conversations`: một cuộc trò chuyện cho mỗi cặp sinh viên - nhà tuyển dụng (UNIQUE). `topic` ghi lý do mở (ứng tuyển tin nào / chốt từ tin tìm việc nào). `student_last_read_id`, `company_last_read_id`: id tin cuối mỗi bên đã đọc, dùng để đếm tin chưa đọc (dùng id thay vì thời gian để không sót tin gửi cùng thời điểm).
- `messages`: tin nhắn, tối đa 2000 ký tự, không được rỗng (CHECK).
- Quy tắc mở cuộc trò chuyện (backend kiểm tra): sinh viên phải có đơn ứng tuyển (chưa hủy) vào tin của nhà tuyển dụng đó; nhà tuyển dụng phải chốt ứng viên trước (chốt từ tin tìm việc, hoặc nhận đơn ứng tuyển). Đã mở rồi thì hai bên nhắn qua lại bình thường. Chỉ hai người trong cuộc mới đọc được tin nhắn.

**Phần 9: liên hệ quản trị viên** ([../database/12_support.sql](../database/12_support.sql)):
- `support_threads`: mỗi sinh viên / nhà tuyển dụng một cuộc trò chuyện với "Quản trị viên" (UNIQUE theo `user_id`). Hộp thư chung: quản trị viên nào trả lời cũng được, nên chỉ có một mốc đã đọc cho phía quản trị (`admin_last_read_id`) và một cho người dùng (`user_last_read_id`).
- `support_messages`: `from_admin` cho biết phía gửi, `sender_id` là tài khoản gửi (biết quản trị viên nào đã trả lời).
- Tài khoản bị khóa (`users.status = 'locked'`) vẫn đăng nhập được nhưng chỉ dùng được mục này để giải trình; quản trị viên trao đổi rồi quyết định mở khóa.

**Phần 10: thông báo** ([../database/13_notifications.sql](../database/13_notifications.sql)): bảng `notifications` (người nhận, loại, tiêu đề, nội dung, `link` là trang mở khi bấm, `read_at` NULL là chưa xem). Backend tạo thông báo cùng transaction với sự kiện (sự kiện lỗi thì không có thông báo). Chỉ mục riêng cho thông báo chưa xem (`WHERE read_at IS NULL`) để đếm nhanh dấu đỏ trên chuông.

**Phần 11: danh mục thành phố** ([../database/14_cities.sql](../database/14_cities.sql)): bảng `cities` (tên duy nhất, thứ tự hiển thị). Các cột `city` của `jobs`, `student_posts`, `companies`, `student_profiles` có khóa ngoại tới `cities(name)` với `ON UPDATE CASCADE`: chỉ lưu được thành phố có trong danh mục, đổi tên thành phố thì các bảng tự cập nhật, không xóa được thành phố đang dùng. Web lấy danh sách qua API `/api/cities` thay vì viết cứng.

**Phần 12: khóa tin nhắn** ([../database/15_chat_lock.sql](../database/15_chat_lock.sql)): thêm vào `users` các cột `chat_locked_at` (khác NULL = đang bị khóa tin nhắn), `chat_locked_by`, `chat_lock_reason`. Tách riêng với khóa tài khoản (`status = 'locked'`): dùng khi sinh viên / nhà tuyển dụng spam, quấy rối quản trị viên qua mục "Liên hệ quản trị viên"; người bị khóa không gửi được tin cho quản trị viên nữa (vẫn đọc được). Mọi chức năng khác, kể cả chat giữa sinh viên và nhà tuyển dụng, vẫn bình thường.

Chưa làm: đánh giá nhân viên (UC22), thông báo (UC10).

## Sơ đồ quan hệ (ERD)

```mermaid
erDiagram
    users ||--o| student_profiles : "là sinh viên"
    users ||--o| companies : "là nhà tuyển dụng"
    users ||--o| admin_profiles : "là quản trị viên"
    student_profiles ||--o{ student_skills : "có"
    skills ||--o{ student_skills : "thuộc"
    student_profiles ||--o{ student_availabilities : "rảnh vào"
    users |o--o{ companies : "xác minh (admin)"
    users |o--o{ users : "khóa (admin)"

    users {
        bigint id PK
        varchar email UK
        varchar password_hash
        enum role "student | employer | admin"
        enum status "unverified | active | locked"
        datetime email_verified_at
        datetime locked_at
        bigint locked_by FK
    }
    student_profiles {
        bigint user_id PK,FK
        varchar full_name
        varchar phone
        varchar school
        varchar major
        tinyint study_year
        varchar cv_url
    }
    skills {
        int id PK
        varchar name UK
    }
    student_skills {
        bigint student_id PK,FK
        int skill_id PK,FK
    }
    student_availabilities {
        bigint student_id PK,FK
        tinyint day_of_week PK "1-7"
        enum shift PK "morning | afternoon | evening"
    }
    companies {
        bigint user_id PK,FK
        varchar company_name
        varchar tax_code UK
        enum verification_status "pending | verified | rejected"
        bigint verified_by FK
    }
    admin_profiles {
        bigint user_id PK,FK
        varchar full_name
    }
```

## Các bảng

| Bảng | Vai trò | Ghi chú |
|---|---|---|
| `users` | Tài khoản đăng nhập chung cho cả 3 vai trò | Email là duy nhất. Mật khẩu lưu dạng băm bcrypt. |
| `student_profiles` | Hồ sơ sinh viên (1-1 với `users`) | Số điện thoại chỉ để liên hệ, không dùng đăng nhập. |
| `skills` | Danh mục kỹ năng dùng chung | Tránh trùng lặp kiểu "Tiếng Anh" / "tiếng anh". |
| `student_skills` | Kỹ năng của sinh viên (nhiều - nhiều) | |
| `student_availabilities` | Lịch rảnh trong tuần | Mỗi dòng là một ca (thứ + buổi). Dùng để gợi ý việc. |
| `companies` | Hồ sơ nhà tuyển dụng (1-1 với `users`) | Có trạng thái xác minh do quản trị viên duyệt (UC25). |
| `admin_profiles` | Hồ sơ quản trị viên (1-1 với `users`) | |

## Quyết định thiết kế (dùng khi bảo vệ)

**1. Một bảng `users` chung và bảng hồ sơ riêng cho từng vai trò.**
Khớp với quan hệ kế thừa trong sơ đồ use case: Sinh viên, Nhà tuyển dụng, Quản trị viên đều là Người dùng. Phần chung (email, mật khẩu, trạng thái) nằm ở `users`, nên đăng nhập, khóa tài khoản, quên mật khẩu chỉ xử lý ở một chỗ. Phần riêng nằm ở bảng hồ sơ, nên không có cột bỏ trống vô nghĩa (sinh viên không có mã số thuế, doanh nghiệp không có ngành học).

**2. Database tự đảm bảo đúng vai trò.**
Mỗi bảng hồ sơ có cột `role` (cùng kiểu `user_role` với `users.role`) cố định bằng ràng buộc CHECK, và khóa ngoại kép `(user_id, role)` trỏ tới `users (id, role)`. Vì vậy không thể gắn hồ sơ sinh viên vào tài khoản nhà tuyển dụng, kể cả khi backend có lỗi.

**3. Toàn vẹn dữ liệu bằng ràng buộc.**
- Email trùng bị chặn (`UNIQUE`). Email bắt buộc lưu chữ thường (`CHECK`), nên `A@x.vn` và `a@x.vn` không thể thành 2 tài khoản. Backend chuyển email về chữ thường trước khi lưu.
- Tên kỹ năng không trùng kể cả khác hoa thường (chỉ mục duy nhất trên `lower(name)`).
- Tài khoản bị khóa bắt buộc có thời điểm khóa (`CHECK`).
- Doanh nghiệp bị từ chối xác minh bắt buộc có lý do (`CHECK`).
- Xóa tài khoản thì hồ sơ, kỹ năng, lịch rảnh tự xóa theo (`ON DELETE CASCADE`).

**4. Không lưu file trong database.** CV, ảnh đại diện, logo chỉ lưu đường dẫn. File thật nằm trên dịch vụ lưu trữ (S3 / Cloudinary).

**5. Chi tiết riêng của PostgreSQL.**
- Thời gian dùng `TIMESTAMPTZ` (có múi giờ), tránh lệch giờ khi server đặt ở nước ngoài.
- `updated_at` tự cập nhật bằng trigger `set_updated_at()`.
- Khóa chính tự tăng dùng `GENERATED BY DEFAULT AS IDENTITY`. Dữ liệu mẫu tự ghi id nên cuối file seed có lệnh `setval` đẩy bộ đếm lên, tránh trùng id khi thêm tài khoản mới.

**6. Giới hạn đã biết:** `verified_by` và `locked_by` chưa được database kiểm tra có đúng là quản trị viên không. Backend kiểm tra phần này.

Đã chạy thử trên PostgreSQL: nhập dữ liệu mẫu thành công, chạy lại script lần 2 không lỗi, và 7 thao tác sai (hồ sơ sai vai trò, trùng email, email viết hoa, khóa thiếu thời điểm, từ chối không lý do, kỹ năng trùng…) đều bị từ chối.

## Cách chạy

**Bước 1: tạo database với bảng mã UTF8** (bắt buộc, nếu không sẽ không lưu được tiếng Việt):

```sql
CREATE DATABASE datndatabase ENCODING 'UTF8' TEMPLATE template0;
```

Trên Windows, PostgreSQL hay tạo database mặc định bảng mã **WIN1252**. Nếu khi chạy script gặp lỗi *"has no equivalent in encoding WIN1252"*, nghĩa là database đang sai bảng mã. Xóa đi và tạo lại bằng lệnh trên.

**Bước 2: chạy script** trong database `datndatabase`:
- **HeidiSQL:** tạo kết nối mới, chọn Network type là **PostgreSQL (TCP/IP)**, cổng 5432, Database là `datndatabase`. Sau đó **File → Load SQL file…** chọn `database/01_schema.sql`, bấm **F9**. Làm tương tự lần lượt với các file còn lại theo thứ tự ở đầu trang (bỏ qua số 02, 06).
- **pgAdmin** (cài kèm PostgreSQL): chuột phải database `datndatabase` → **Query Tool**, mở file và bấm chạy.
- **Dòng lệnh:** `psql -U postgres -d datndatabase -f database/01_schema.sql`, rồi làm tương tự lần lượt với các file còn lại theo thứ tự ở đầu trang.

Chạy lại `01_schema.sql` sẽ **xóa và tạo lại** các bảng, mất dữ liệu đang có.

**Bước 3: tạo tài khoản quản trị viên.** Database mới không có tài khoản nào. Đăng ký một tài khoản trên web bằng email muốn làm admin (nhập mã OTP), rồi mở [../database/tao-admin.sql](../database/tao-admin.sql), sửa email ở dòng `v_email` và chạy. Tài khoản đó thành quản trị viên, giữ nguyên mật khẩu.

Muốn có sẵn dữ liệu để demo thì xem [../database/du-lieu-mau/](../database/du-lieu-mau/) (không bắt buộc).
