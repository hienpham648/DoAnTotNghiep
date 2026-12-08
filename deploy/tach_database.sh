#!/usr/bin/env bash
# Chạy MỘT LẦN trên máy đang có database chung "viecsv" (bảy schema): tách thành bảy database, mỗi dịch vụ một database
# viecsv_<dịch vụ>, chép đủ cấu trúc và dữ liệu rồi đối chiếu số dòng từng bảng. KHÔNG sửa, KHÔNG xóa database cũ.
#   Trên máy phát triển (Git Bash, tắt backend trước):   bash deploy/tach_database.sh --may-minh
#   Trên máy chủ (sau khi mã mới đã được chép lên):       bash deploy/tach_database.sh
# Chạy lại được: database nào đã có bảng thì giữ nguyên, không chép đè.
# Cần quay về mã cũ (một database chung): đưa mã cũ lên lại rồi mở lại quyền vào database viecsv cho các tài khoản dịch vụ:
#   docker compose -f docker-compose.prod.yml --env-file .env exec -T postgres psql -U postgres -c 'GRANT CONNECT ON DATABASE viecsv TO PUBLIC'
# Dữ liệu phát sinh sau khi tách chỉ nằm trong các database mới.
set -euo pipefail
cd "$(dirname "$0")/.."
SERVICES="identity recruitment chat notification payment review moderation"
APPS="identity-service recruitment-service chat-service notification-service payment-service review-service moderation-service"

if [ "${1:-}" = "--may-minh" ]; then
  MAY_CHU=
  PG_BIN="${PG_BIN:-/z/AppLaptop/PostgreSQL/bin}"
  export PGPASSWORD="$(grep '^spring.datasource.password=' backend/local.properties | cut -d= -f2- | tr -d '\r')"
  pg() { local cmd=$1; shift; "$PG_BIN/$cmd" -U postgres -h localhost "$@"; }
else
  MAY_CHU=1
  DC="docker compose -f docker-compose.prod.yml --env-file .env"
  pg() { local cmd=$1; shift; $DC exec -T postgres "$cmd" -U postgres "$@"; }
  grep -q 'viecsv_identity' docker-compose.prod.yml || { echo "docker-compose.prod.yml còn là bản cũ, chép mã mới lên trước."; exit 1; }
  $DC stop $APPS   # không ai được ghi trong lúc chép
  $DC up -d postgres
  until pg pg_isready >/dev/null 2>&1; do sleep 2; done
fi

query() { pg psql -d "$1" -v ON_ERROR_STOP=1 -Atc "$2" | tr -d '\r'; }

[ "$(query postgres "select count(*) from pg_database where datname='viecsv'")" = "1" ] || {
  echo "Không có database viecsv. Máy mới thì dựng bằng backend/init-scripts/microservice/tao-database.sql."; exit 1; }

if [ -n "$MAY_CHU" ]; then
  BAN_SAO="viecsv-truoc-khi-tach-$(date +%Y%m%d-%H%M).dump"
  pg pg_dump -d viecsv -Fc -f "/backups/$BAN_SAO"
  echo "Đã sao lưu database cũ: deploy/backups/$BAN_SAO"
fi

LOI=0
for s in $SERVICES; do
  db="viecsv_$s"
  if [ "$(query postgres "select count(*) from pg_database where datname='$db'")" = "0" ]; then
    query postgres "CREATE DATABASE $db ENCODING 'UTF8' TEMPLATE template0" >/dev/null
  fi
  if [ "$(query "$db" "select count(*) from pg_tables where schemaname='$s'")" = "0" ]; then
    pg pg_dump -d viecsv -n "$s" -Fc | pg pg_restore -d "$db" --no-owner --single-transaction --exit-on-error
  else
    echo "$db đã có bảng, giữ nguyên."
  fi

  bang=0 dong=0
  for t in $(query viecsv "select tablename from pg_tables where schemaname='$s' order by 1"); do
    cu=$(query viecsv "select count(*) from $s.\"$t\"")
    moi=$(query "$db" "select count(*) from $s.\"$t\"")
    [ "$cu" = "$moi" ] || { echo "  LỆCH $s.$t: cũ $cu, mới $moi"; LOI=1; }
    bang=$((bang + 1)); dong=$((dong + moi))
  done
  echo "$db: $bang bảng, $dong dòng"
done
[ "$LOI" = 0 ] || { echo "Có bảng lệch số dòng, chưa khởi động dịch vụ. Database cũ vẫn nguyên vẹn."; exit 1; }
echo "Đã tách xong. Database cũ viecsv vẫn giữ nguyên làm bản dự phòng."

if [ -n "$MAY_CHU" ]; then
  # Máy chủ đang dùng tài khoản riêng cho từng dịch vụ thì cấp lại quyền trên các database mới
  if grep -qE '^DB_USER_IDENTITY=' .env; then bash deploy/tao_tai_khoan_database.sh >/dev/null; echo "Đã cấp quyền cho bảy tài khoản."; fi
  $DC up -d
  echo "Đã khởi động lại các dịch vụ."
fi
