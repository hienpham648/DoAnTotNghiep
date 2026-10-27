#!/usr/bin/env bash
# Chạy TRÊN MÁY CHỦ, một lần khi mới triển khai: nạp deploy/backups/viecsv.dump (do xuat_du_lieu.sh tạo)
# vào PostgreSQL trong Docker. Các dịch vụ Java phải đang tắt để không ghi chồng trong lúc nạp.
#   bash deploy/nap_du_lieu.sh
set -euo pipefail
cd "$(dirname "$0")/.."
DC="docker compose -f docker-compose.prod.yml --env-file .env"

$DC up -d postgres
until $DC exec -T postgres pg_isready -U postgres -d viecsv >/dev/null 2>&1; do sleep 2; done
# Database mới tạo có sẵn schema public: nạp đè toàn bộ (--clean) cho đúng bản đã xuất
$DC exec -T postgres pg_restore -U postgres -d viecsv --no-owner --clean --if-exists /backups/viecsv.dump
echo "Đã nạp database. Chạy tiếp: $DC up -d"
