#!/usr/bin/env bash
# Chạy TRÊN MÁY CHỦ: tạo 7 tài khoản database riêng (mỗi dịch vụ một tài khoản, chỉ có quyền trong schema của mình),
# ghi tên và mật khẩu vào .env, rồi nhắc tạo lại các dịch vụ để dùng tài khoản mới.
#   bash deploy/tao_tai_khoan_database.sh
# Chạy lại được: mật khẩu đã có trong .env thì giữ nguyên, chưa có mới sinh. Cần chạy lại sau mỗi lần nạp database
# từ bản sao lưu (deploy/nap_du_lieu.sh), vì nạp lại làm mất quyền đã cấp; sau đó tạo lại các dịch vụ.
set -euo pipefail
cd "$(dirname "$0")/.."
DC="docker compose -f docker-compose.prod.yml --env-file .env"
SERVICES="identity recruitment chat notification payment review moderation"

envval() { grep -E "^$1=" .env 2>/dev/null | head -1 | cut -d= -f2- | tr -d '\r' || true; }
setenv() { # $1=tên $2=giá trị
  if grep -qE "^$1=" .env; then sed -i "s|^$1=.*|$1=$2|" .env; else echo "$1=$2" >> .env; fi
}

ARGS=()
for s in $SERVICES; do
  U=$(echo "$s" | tr a-z A-Z)
  pw=$(envval "DB_PASSWORD_$U")
  if [ -z "$pw" ]; then pw=$(head -c 24 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | head -c 32); fi
  setenv "DB_USER_$U" "${s}_app"
  setenv "DB_PASSWORD_$U" "$pw"
  ARGS+=(-v "pw_$s=$pw")
done
chmod 600 .env

$DC up -d postgres >/dev/null
until $DC exec -T postgres pg_isready -U postgres -d viecsv >/dev/null 2>&1; do sleep 2; done
$DC exec -T postgres psql -U postgres -d viecsv "${ARGS[@]}" -f - < backend/init-scripts/microservice/43_tai_khoan_database_rieng.sql
echo
echo "Đã tạo tài khoản database riêng cho: $SERVICES"
echo "Tạo lại các dịch vụ để dùng tài khoản mới:"
echo "  $DC up -d identity-service recruitment-service chat-service notification-service payment-service review-service moderation-service"
