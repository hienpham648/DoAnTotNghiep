#!/usr/bin/env bash
# Chạy TRÊN MÁY ĐANG PHÁT TRIỂN (Git Bash), trước khi đưa lên máy chủ:
# xuất database viecsv đang dùng ra deploy/backups/viecsv.dump và chép file người dùng tải lên (CV, ảnh)
# từ backend/uploads sang deploy/uploads. Sau đó chép cả thư mục deploy/ lên máy chủ (xem 07-trien-khai.md trong thư mục tài liệu ngoài dự án).
#   bash deploy/xuat_du_lieu.sh
set -euo pipefail
cd "$(dirname "$0")/.."

PG_BIN="${PG_BIN:-/z/AppLaptop/PostgreSQL/bin}"
PASS=$(grep '^spring.datasource.password=' backend/local.properties | cut -d= -f2- | tr -d '\r')

mkdir -p deploy/backups deploy/uploads
PGPASSWORD="$PASS" "$PG_BIN/pg_dump" -U postgres -d viecsv -Fc --no-owner -f deploy/backups/viecsv.dump
echo "Đã xuất database: deploy/backups/viecsv.dump ($(du -h deploy/backups/viecsv.dump | cut -f1))"

cp -r backend/uploads/. deploy/uploads/
echo "Đã chép file tải lên: deploy/uploads ($(du -sh deploy/uploads | cut -f1))"
