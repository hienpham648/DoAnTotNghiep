# Triển khai ViệcSV lên máy chủ thật

Toàn bộ hệ thống (PostgreSQL, Kafka, Redis, Eureka, API Gateway, 8 dịch vụ, web) chạy bằng Docker Compose trên **một
máy chủ Linux**. Caddy (trong ảnh Docker của web) phục vụ trang web, chuyển các lời gọi `/api` sang API Gateway và tự
lấy chứng chỉ HTTPS miễn phí (Let's Encrypt). Chỉ cổng 80, 443 mở ra Internet; database, Kafka, Redis, các dịch vụ chỉ
nói chuyện với nhau trong mạng Docker.

```
Trình duyệt ──HTTPS──> Caddy (web) ──/api──> API Gateway ──> 8 dịch vụ ──> PostgreSQL, Kafka, Redis
                         └── file tĩnh React
```

## Các file

| File | Việc |
|---|---|
| `docker-compose.prod.yml` | Toàn bộ hệ thống, mỗi dịch vụ một container, giới hạn bộ nhớ Java theo từng dịch vụ |
| `backend/Dockerfile` | Ảnh Docker dùng chung cho 10 dịch vụ Java (build một lần, mỗi dịch vụ lấy jar của mình) |
| `frontend/Dockerfile`, `frontend/Caddyfile` | Build React và máy chủ web Caddy |
| `.env.example` | Mẫu khóa bí mật, tên miền; chép thành `.env` (không đưa lên Git) |
| `deploy/xuat_du_lieu.sh` | Chạy trên máy phát triển: xuất database và file tải lên |
| `deploy/nap_du_lieu.sh` | Chạy trên máy chủ: nạp database lần đầu |
| `deploy/sao_luu.sh` | Chạy trên máy chủ mỗi đêm: sao lưu database và file tải lên, giữ 14 bản |

## Yêu cầu máy chủ

- Ubuntu 24.04, **8 GB RAM** (đo thực tế ngày 27/10/2026: cả hệ thống dùng khoảng 4,3 GB, mỗi dịch vụ Java 260–480 MB, Kafka 390 MB, PostgreSQL 130 MB; máy 4 GB không đủ), 2–4 nhân, 40 GB ổ đĩa.
- Một tên miền (ví dụ `viecsv.id.vn`) có bản ghi **A** trỏ về địa chỉ IP của máy chủ.

## Các bước

### 1. Trên máy phát triển: xuất dữ liệu
```
bash deploy/xuat_du_lieu.sh
```
Tạo `deploy/backups/viecsv.dump` (database) và `deploy/uploads/` (CV, ảnh đại diện, ảnh minh chứng).

### 2. Trên máy chủ: cài Docker, tải code
```
curl -fsSL https://get.docker.com | sh
sudo git clone https://github.com/hienpham648/DoAnTotNghiep.git /opt/viecsv
cd /opt/viecsv
```
Kho đang để riêng tư nên `git clone` sẽ hỏi tài khoản GitHub và một **Personal access token** (GitHub → Settings →
Developer settings → Personal access tokens) thay cho mật khẩu.

### 3. Chép dữ liệu và khóa bí mật lên máy chủ
Từ máy phát triển (Git Bash), thay `IP` bằng địa chỉ máy chủ:
```
scp -r deploy/backups deploy/uploads root@IP:/opt/viecsv/deploy/
```
Trên máy chủ, tạo file `.env` từ mẫu rồi điền giá trị (lấy từ `backend/local.properties`):
```
cp .env.example .env
nano .env
```
`SITE_ADDRESS` là tên miền, `WEB_URL` là `https://<tên miền>`, `HTTP_PORT=80`, `HTTPS_PORT=443`.

### 4. Nạp database và chạy
```
bash deploy/nap_du_lieu.sh
docker compose -f docker-compose.prod.yml --env-file .env up -d --build
```
Lần đầu build mất khoảng 5–10 phút; các dịch vụ khởi động thêm 2–3 phút. Xem tình trạng:
```
docker compose -f docker-compose.prod.yml ps
docker compose -f docker-compose.prod.yml logs -f recruitment-service
```

### 5. Đổi cấu hình bên ngoài
- **payOS** (my.payos.vn → kênh thanh toán → Webhook): `https://<tên miền>/api/payments/payos/webhook`. Khi chạy trên
  máy (không có địa chỉ công khai) hệ thống biết tiền về nhờ hỏi lại payOS; có webhook thì biết ngay.
- **Brevo:** không phải đổi; thêm tên miền vào mục Senders & Domains nếu muốn email gửi từ địa chỉ của tên miền.

### 6. Sao lưu tự động
```
crontab -e
0 2 * * * /bin/bash /opt/viecsv/deploy/sao_luu.sh >> /opt/viecsv/deploy/backups/sao_luu.log 2>&1
```
Nên tải bản sao lưu về máy khác định kỳ (máy chủ hỏng thì bản sao lưu trên đó cũng mất).

### 7. Cập nhật bản mới
```
cd /opt/viecsv && git pull
docker compose -f docker-compose.prod.yml --env-file .env up -d --build
```
Script database mới (`backend/init-scripts/microservice/3x_…sql`) phải chạy tay trước khi bật bản mới:
```
docker compose -f docker-compose.prod.yml exec -T postgres psql -U postgres -d viecsv < backend/init-scripts/microservice/<file>.sql
```

## Chạy thử trên máy phát triển

Giống hệt trên máy chủ, chỉ khác `.env`: `SITE_ADDRESS=:80`, `WEB_URL=http://localhost:8090`, `HTTP_PORT=8090`,
`HTTPS_PORT=8443`, rồi mở http://localhost:8090. Phải tắt `npm run dev` trước (hai bản cùng chạy sẽ thiếu RAM).

## Hạn chế

- Một máy chủ: máy chủ ngừng thì cả hệ thống ngừng (hướng phát triển: nhiều máy, Kubernetes).
- File tải lên nằm trên ổ đĩa máy chủ (`deploy/uploads`), phải sao lưu cùng database; hướng phát triển: lưu lên
  Cloudflare R2 / S3.
- Đổi tên miền thì phải đổi `SITE_ADDRESS`, `WEB_URL` và webhook payOS.
