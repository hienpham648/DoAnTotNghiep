#!/usr/bin/env bash
# Chạy TRÊN MÁY ĐANG PHÁT TRIỂN (Git Bash), trước khi đưa lên máy chủ:
# xuất bảy database viecsv_<dịch vụ> ra deploy/backups/viecsv_<dịch vụ>.dump và chép file người dùng tải lên (CV, ảnh)
# từ backend/uploads sang deploy/uploads. Sau đó chép cả thư mục deploy/ lên máy chủ (xem 07-trien-khai.md trong thư mục tài liệu ngoài dự án).
#   bash deploy/xuat_du_lieu.sh
set -euo pipefail
cd "$(dirname "$0")/.."

PG_BIN="${PG_BIN:-/z/AppLaptop/PostgreSQL/bin}"
PASS=$(grep '^spring.datasource.password=' backend/local.properties | cut -d= -f2- | tr -d '\r')

mkdir -p deploy/backups deploy/uploads
for s in identity recruitment chat notification payment review moderation; do
  PGPASSWORD="$PASS" "$PG_BIN/pg_dump" -U postgres -d "viecsv_$s" -Fc --no-owner -f "deploy/backups/viecsv_$s.dump"
  echo "Đã xuất database: deploy/backups/viecsv_$s.dump ($(du -h "deploy/backups/viecsv_$s.dump" | cut -f1))"
done

cp -r backend/uploads/. deploy/uploads/
echo "Đã chép file tải lên: deploy/uploads ($(du -sh deploy/uploads | cut -f1))"
