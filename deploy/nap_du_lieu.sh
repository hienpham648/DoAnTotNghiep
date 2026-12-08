#!/usr/bin/env bash
# Chạy TRÊN MÁY CHỦ, một lần khi mới triển khai: nạp deploy/backups/viecsv_<dịch vụ>.dump (do xuat_du_lieu.sh tạo)
# vào bảy database trong PostgreSQL chạy bằng Docker. Các dịch vụ Java phải đang tắt để không ghi chồng trong lúc nạp.
#   bash deploy/nap_du_lieu.sh
set -euo pipefail
cd "$(dirname "$0")/.."
DC="docker compose -f docker-compose.prod.yml --env-file .env"

$DC up -d postgres
until $DC exec -T postgres pg_isready -U postgres >/dev/null 2>&1; do sleep 2; done
for s in identity recruitment chat notification payment review moderation; do
  db="viecsv_$s"
  if [ -z "$($DC exec -T postgres psql -U postgres -Atc "select 1 from pg_database where datname='$db'")" ]; then
    $DC exec -T postgres createdb -U postgres -E UTF8 -T template0 "$db"
  fi
  # Nạp đè toàn bộ (--clean) cho đúng bản đã xuất
  $DC exec -T postgres pg_restore -U postgres -d "$db" --no-owner --clean --if-exists "/backups/$db.dump"
done
echo "Đã nạp database. Chạy tiếp: $DC up -d"
