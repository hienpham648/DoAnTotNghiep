#!/usr/bin/env bash
# Chạy TRÊN MÁY CHỦ: sao lưu bảy database ra deploy/backups/viecsv_<dịch vụ>-<ngày giờ>.dump (mỗi database giữ 14 bản gần nhất) và, nếu file tải lên
# còn nằm trên máy chủ (STORAGE_TYPE=local), nén thư mục đó. Có S3_BUCKET trong .env và đã cài aws thì chép luôn bản database
# sang s3://<bucket>/backups/ để có bản sao NGOÀI máy chủ (xóa hay hỏng máy vẫn còn). File tải lên đã nằm trên S3 thì không cần sao lưu thêm. Đặt chạy tự động mỗi đêm (2 giờ sáng) bằng crontab -e:
#   0 2 * * * /bin/bash /opt/viecsv/deploy/sao_luu.sh >> /opt/viecsv/deploy/backups/sao_luu.log 2>&1
# Khôi phục một database: dừng dịch vụ đó, rồi
#   docker compose -f docker-compose.prod.yml exec -T postgres pg_restore -U postgres -d viecsv_<dịch vụ> --clean --if-exists /backups/<tên file>
# và chạy lại deploy/tao_tai_khoan_database.sh (nạp lại làm mất quyền đã cấp). Database khác không bị ảnh hưởng.
set -euo pipefail
cd "$(dirname "$0")/.."
DC="docker compose -f docker-compose.prod.yml --env-file .env"
STAMP=$(date +%Y%m%d-%H%M)

envval() { grep -E "^$1=" .env 2>/dev/null | head -1 | cut -d= -f2- | tr -d '\r' || true; }
STORAGE_TYPE=$(envval STORAGE_TYPE); STORAGE_TYPE=${STORAGE_TYPE:-local}
S3_BUCKET=$(envval S3_BUCKET)

SERVICES="identity recruitment chat notification payment review moderation"
for s in $SERVICES; do
  $DC exec -T postgres pg_dump -U postgres -d "viecsv_$s" -Fc --no-owner -f "/backups/viecsv_$s-$STAMP.dump"
  ls -1t deploy/backups/viecsv_"$s"-*.dump | tail -n +15 | xargs -r rm --
done
MSG="7 database ($STAMP)"

if [ "$STORAGE_TYPE" = "local" ]; then
  tar -czf "deploy/backups/uploads-$STAMP.tar.gz" -C deploy uploads
  ls -1t deploy/backups/uploads-*.tar.gz | tail -n +15 | xargs -r rm --
  MSG="$MSG, uploads-$STAMP.tar.gz"
fi

if [ -n "$S3_BUCKET" ] && command -v aws >/dev/null 2>&1; then
  for s in $SERVICES; do
    aws s3 cp "deploy/backups/viecsv_$s-$STAMP.dump" "s3://$S3_BUCKET/backups/viecsv_$s-$STAMP.dump" --only-show-errors
  done
  MSG="$MSG (đã chép sang s3://$S3_BUCKET/backups/)"
fi
echo "$(date '+%F %T') Đã sao lưu $MSG"
