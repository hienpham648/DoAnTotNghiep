#!/usr/bin/env bash
# Chạy TRÊN MÁY CHỦ: sao lưu database ra deploy/backups/viecsv-<ngày giờ>.dump và nén thư mục file tải lên,
# giữ 14 bản gần nhất của mỗi loại. Đặt chạy tự động mỗi đêm (2 giờ sáng) bằng crontab -e:
#   0 2 * * * /bin/bash /opt/viecsv/deploy/sao_luu.sh >> /opt/viecsv/deploy/backups/sao_luu.log 2>&1
# Khôi phục một bản: dừng các dịch vụ Java, rồi
#   docker compose -f docker-compose.prod.yml exec -T postgres pg_restore -U postgres -d viecsv --clean --if-exists /backups/<tên file>
set -euo pipefail
cd "$(dirname "$0")/.."
DC="docker compose -f docker-compose.prod.yml --env-file .env"
STAMP=$(date +%Y%m%d-%H%M)

$DC exec -T postgres pg_dump -U postgres -d viecsv -Fc --no-owner -f "/backups/viecsv-$STAMP.dump"
tar -czf "deploy/backups/uploads-$STAMP.tar.gz" -C deploy uploads
ls -1t deploy/backups/viecsv-*.dump | tail -n +15 | xargs -r rm --
ls -1t deploy/backups/uploads-*.tar.gz | tail -n +15 | xargs -r rm --
echo "$(date '+%F %T') Đã sao lưu viecsv-$STAMP.dump, uploads-$STAMP.tar.gz"
