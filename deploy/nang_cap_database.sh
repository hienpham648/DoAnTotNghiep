#!/usr/bin/env bash
# Chạy TRÊN MÁY CHỦ, trước khi bật bản dịch vụ mới (CI/CD tự gọi): tạo những bảng mới mà mã nguồn cần.
#   bash deploy/nang_cap_database.sh
# Chạy lại nhiều lần được: script chỉ tạo bảng còn thiếu. Thêm script nâng cấp mới thì viết cũng theo cách đó
# rồi thêm vào danh sách bên dưới.
set -euo pipefail
cd "$(dirname "$0")/.."
DC="docker compose -f docker-compose.prod.yml --env-file .env"

$DC up -d postgres >/dev/null
until $DC exec -T postgres pg_isready -U postgres >/dev/null 2>&1; do sleep 2; done

for f in 50_outbox_va_chong_trung.sql; do
  echo "Nâng cấp database: $f"
  $DC exec -T postgres psql -U postgres -d postgres -q -v ON_ERROR_STOP=1 -f - < "backend/init-scripts/microservice/$f"
done
