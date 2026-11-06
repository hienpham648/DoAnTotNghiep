# Báo cáo khóa luận ViệcSV: nội dung, sơ đồ, công cụ

Thư mục này chứa mã nguồn của file Word báo cáo khóa luận (viết theo bố cục đồ án mẫu của nhóm bạn: `Z:\DoAnTotNghiepData\Đồ án của Điềm\KhoaLuan_MangXaHoi.pdf`).

```
khoa-luan/
├── noi-dung/        nội dung từng phần (Markdown rút gọn, xem "Quy ước Markdown")
│   ├── 01-gioi-thieu.md          Chương 1
│   ├── 02-phan-tich-yeu-cau.md   Chương 2
│   ├── 03a-kien-truc.md          3.1 Kiến trúc
│   ├── 03b-usecase.md            3.2 Use case
│   ├── uc/UC001.md … UC041.md    3.3.x mỗi use case: đặc tả + activity + sequence
│   ├── class/<dịch vụ>.md        3.4 Sơ đồ lớp + đặc tả thực thể
│   ├── db/<dịch vụ>.md           3.5 Sơ đồ cơ sở dữ liệu (ERD)
│   ├── 04-hien-thuc.md           Chương 4
│   └── 05-ket-luan.md            Chương 5
├── hinh/            mỗi sơ đồ một file <tên>.json (spec), ảnh PNG sinh ra ở hinh/png/
├── anh/             ảnh chụp màn hình giao diện (Chương 4)
└── cong-cu/         render.js + lib.js (vẽ sơ đồ), build.js (ghép ra file Word)
```

## Vẽ sơ đồ

```
set NODE_PATH=<thư mục node_modules có puppeteer-core>
node cong-cu/render.js hinh/UC001-activity.json            # ra hinh/UC001-activity.png
node cong-cu/render.js --all hinh                          # vẽ lại tất cả
```
Lệnh báo `LỖI <tên file> <lý do>` nếu spec sai. **Mở file PNG ra xem** (công cụ Read xem được ảnh) và sửa spec cho tới khi đẹp: chữ không đè nhau, không tràn, đường nối không xuyên qua hộp.

Quy tắc đặt tên: `hinh/UC001-activity.json`, `hinh/UC001-sequence.json`, `hinh/usecase-<module>.json`, `hinh/class-<dịch vụ>.json`, `hinh/erd-<dịch vụ>.json`, `hinh/chuc-nang-phan-cap.json`. Tên file = tên dùng trong Markdown (không có đuôi).

Phong cách theo đồ án mẫu (Visual Paradigm): hộp xanh dương nhạt `#8ED2F5`, viền `#3E7FA6`, chữ đen, nền trắng. Bộ vẽ đã dựng sẵn phong cách này, chỉ cần viết spec.

### 1. Activity (làn bơi) `"type":"activity"`
```json
{"type":"activity","lanes":["Sinh viên","Hệ thống"],"nodes":[
 {"id":"s","kind":"start","lane":0},
 {"id":"1","kind":"action","lane":0,"text":"1. Sinh viên nhập email, mật khẩu và nhấn 'Đăng ký'"},
 {"id":"2","kind":"decision","lane":1,"text":"Email chưa được đăng ký?","yes":"Email chưa dùng",
  "branch":{"label":"Email đã tồn tại","texts":["2.1 Hệ thống báo 'Email đã được sử dụng'"],"then":"return:1"}},
 {"id":"3","kind":"action","lane":1,"text":"3. Hệ thống tạo tài khoản"},
 {"id":"e","kind":"end","lane":1}]}
```
- `lanes`: 2 làn (tác nhân | Hệ thống) là chuẩn; tối đa 3 làn (thêm "Dịch vụ ngoài: payOS/Brevo/Gemini" khi cần).
- Các nút `nodes` vẽ từ trên xuống theo thứ tự mảng; mũi tên nối nút liền kề. `lane` là chỉ số làn (0, 1, 2).
- `kind`: `start`, `action`, `decision`, `end`. Chỉ có **một** `start` và kết thúc bằng `end`.
- `decision` có thể có `branch` (nhánh lỗi/rẽ ngang, vẽ bên phải nút): `texts` (mảng 1–2 hộp), `label` (điều kiện nhánh), `then`: `"end"` (kết thúc) hoặc `"return:<số bước>"` (hộp nét đứt "Quay lại bước n") hoặc `{"return":"Quay lại bước 4"}`. `yes` là nhãn của mũi tên đi tiếp xuống.
- Chữ đánh số bước giống đặc tả: bước chính `1.`, `2.`…; nhánh thay thế `2.1`, ngoại lệ `7.2`…
- Giữ 8–18 nút; mỗi nút tối đa khoảng 130 ký tự.

### 2. Sequence `"type":"sequence"`
```json
{"type":"sequence","lifelines":[
 {"id":"U","label":"Sinh viên","kind":"actor"},{"id":"W","label":"RegisterPage","kind":"boundary"},
 {"id":"G","label":"API Gateway","kind":"control"},{"id":"C","label":"AuthController","kind":"control"},
 {"id":"S","label":"AuthService","kind":"control"},{"id":"R","label":"UserRepository","kind":"entity"},{"id":"DB","label":"PostgreSQL","kind":"database"}],
 "items":[
  {"msg":{"from":"U","to":"W","text":"1: Nhập email, nhấn 'Đăng ký'"}},
  {"msg":{"from":"W","to":"G","text":"1.1: POST /api/auth/register"}},
  {"frame":{"type":"alt","sections":[
     {"guard":"Email chưa tồn tại","items":[{"msg":{"from":"S","to":"S","text":"2.1: sinh OTP"}}]},
     {"guard":"Email đã tồn tại","items":[{"msg":{"from":"S","to":"C","text":"2.2: 409 EMAIL_EXISTS","kind":"return"}}]}]}},
  {"msg":{"from":"W","to":"U","text":"3: hiển thị kết quả","kind":"return"}}]}
```
- `kind` của đường đời: `actor`, `boundary` (trang/màn hình web), `control` (controller, service, gateway, listener), `entity` (repository/thực thể), `database`, `external` (payOS, Brevo, Gemini, Kafka…). Tối đa 8 đường đời (rộng hơn thì khó đọc); đặt tên bằng **tên lớp/trang thật trong mã nguồn**.
- `msg.kind`: `call` (mặc định, mũi tên liền), `return` (nét đứt), `async` (gửi sự kiện Kafka, mũi tên hở). Tin gửi chính nó: `from` = `to`.
- Mỗi lời gọi cần một `return` tương ứng (thanh kích hoạt tự vẽ theo cặp này).
- `frame`: `alt` (rẽ nhánh, nhiều `sections`, mỗi section có `guard`), `opt` (một section), `loop`. Frame có thể lồng nhau.
- Đánh số lời nhắn kiểu `1:`, `1.1:`, `1.1.1:`, `2:` như đồ án mẫu.

### 3. Class `"type":"class"` và 4. ERD `"type":"erd"`
```json
{"type":"class","title":"Sơ đồ lớp identity-service","classes":[
  {"id":"U","name":"User","stereotype":"entity","attrs":["id: Long","email: String"],"methods":["lock()"],"col":0,"row":0}],
 "relations":[{"from":"U","to":"S","kind":"comp","mFrom":"1","mTo":"0..1","label":"có"}]}
```
```json
{"type":"erd","title":"ERD schema identity","tables":[
  {"id":"u","schema":"identity","name":"users","cols":[{"k":"PK","n":"id","t":"bigint"},{"k":"UK","n":"email","t":"varchar(100)"}],"col":0,"row":0}],
 "relations":[{"from":"s","to":"u","mFrom":"N","mTo":"1","label":"user_id"}]}
```
- Vị trí hộp theo lưới `col`, `row` (từ 0). **Sắp xếp để quan hệ nối hộp kề nhau**, tránh đường nối xuyên qua hộp khác.
- `kind` quan hệ: `assoc` (đường thẳng), `assoc-dir` (có mũi tên), `comp` (hình thoi đặc ở đầu `from`), `agg` (hình thoi rỗng), `inherit` (tam giác rỗng ở đầu `to`), `dep` (nét đứt). `mFrom`/`mTo`: bội số hai đầu. `label`: tên quan hệ giữa đường.
- ERD: `k` là `PK`, `FK`, `UK`, `PK,FK` hoặc bỏ trống. Mỗi sơ đồ ERD/class tối đa khoảng 12 hộp (nhiều hơn thì tách thành nhiều sơ đồ).
- Khóa ngoại giữa hai schema (khác dịch vụ) **không có khóa ngoại thật** trong database, ghi chú trong chữ chứ không vẽ đường nối.

### 5. Use case `"type":"usecase"`
```json
{"type":"usecase","systemName":"Phân hệ xác thực và tài khoản",
 "actors":[{"id":"sv","label":"Sinh viên","side":"left"},{"id":"qt","label":"Quản trị viên","side":"right"}],
 "usecases":[{"id":"a","label":"UC001 Đăng ký tài khoản"},{"id":"b","label":"UC002 Xác thực email bằng OTP","col":1}],
 "links":[{"actor":"sv","uc":"a"}],
 "rel":[{"from":"a","to":"b","kind":"include"}]}
```
- `side`: `left` hoặc `right`. Use case nối với tác nhân bên phải nên để ở cột cuối (`col` lớn nhất) để đường nối không xuyên qua use case khác. `rel.kind`: `include`, `extend` (mũi tên từ use case gọi/mở rộng tới use case được gọi/được mở rộng; với extend mũi tên đi từ use case mở rộng tới use case gốc).

### 6. Sơ đồ phân cấp chức năng `"type":"tree"`
```json
{"type":"tree","root":"HỆ THỐNG VIỆC LÀM BÁN THỜI GIAN","groups":[{"name":"Tài khoản","items":["Đăng ký","Đăng nhập"]}]}
```

## Quy ước Markdown (file trong `noi-dung/`)

- Tiêu đề **không đánh số tay**; file ghép tự đánh số theo cấp: `#` Chương, `##` 1.1, `###` 1.1.1, `####` 1.1.1.1, `#####` 1.1.1.1.1. Mỗi file nói rõ nó bắt đầu từ cấp nào.
- Đoạn văn thường; danh sách gạch đầu dòng `- `; danh sách số `1. `; **đậm** `**…**`; *nghiêng* `*…*`.
- Bảng: bảng Markdown `| a | b |` kèm dòng phân cách `|---|---|`. Dòng ngay sau bảng bắt đầu bằng `Bảng: <chú thích>` là chú thích của bảng (tự đánh số "Bảng n:").
- Hình: `![Sơ đồ activity use case đăng ký tài khoản](hinh/UC001-activity)` đặt riêng một dòng; tên trong ngoặc tròn là tên file không đuôi trong `hinh/png/` (hoặc `anh/<tên>` cho ảnh chụp). Chú thích hình (trong ngoặc vuông) tự thành "Hình n: …" dưới ảnh.
- Chú thích nguồn cho người kiểm tra, không in ra Word: `<!-- NGUON: backend/identity-service/.../AuthController.java; frontend/src/pages/auth/RegisterPage.tsx -->` đặt cuối mỗi use case / mỗi thực thể.
- Không dùng emoji, không dùng HTML khác ngoài chú thích nguồn.

## Cấu trúc mỗi use case (`noi-dung/uc/UCxxx.md`), mẫu đồ án mẫu trang 80–84

Tiêu đề bắt đầu ở cấp `###`:

```
### UC001_Đăng ký tài khoản
#### Mô tả use case UC001
**Tên use case:** Đăng ký tài khoản
**Mô tả sơ lược:** …
**Actor chính:** Sinh viên, Nhà tuyển dụng
**Actor phụ:** Dịch vụ email Brevo   (hoặc "Không có")
**Tiền điều kiện (Pre-condition):** …
**Hậu điều kiện (Post-condition):** …
**Luồng sự kiện chính (main flow):**
| Sinh viên | Hệ thống |
|---|---|
| 1. Sinh viên nhập … | |
| | 2. Hệ thống kiểm tra … |
**Luồng sự thay thế (alternate flow):**
2.1 Tại bước 2, email đã tồn tại.
2.1.1 (Hệ thống) Hệ thống báo 'Email đã được sử dụng'
Quay lại bước 1 của luồng chính.
**Luồng sự kiện ngoại lệ (exception flow):**
…
Bảng: Đặc tả use case đăng ký tài khoản
#### Biểu đồ
##### Sơ đồ activity
![Sơ đồ activity use case đăng ký tài khoản](hinh/UC001-activity)
##### Sơ đồ sequence
![Sơ đồ sequence use case đăng ký tài khoản](hinh/UC001-sequence)
<!-- NGUON: … -->
```
Mỗi dòng "**Nhãn:**" là một đoạn. Bảng luồng chính có đúng hai cột (tác nhân | Hệ thống); mỗi bước nằm đúng một cột, ô còn lại để trống. Số bước trong bảng, trong sơ đồ activity và trong luồng thay thế / ngoại lệ phải khớp nhau.

## Công cụ ghép Word

```
node cong-cu/build.js            # ra file Word (đường dẫn in ở cuối)
```
