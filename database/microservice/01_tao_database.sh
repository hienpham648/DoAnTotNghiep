#!/usr/bin/env bash
# Tạo database "viecsv" cho kiến trúc microservice từ database cũ của bản monolith.
# Mỗi dịch vụ một schema: identity, recruitment, communication.
#
# Cách làm: sao chép toàn bộ database cũ vào từng schema, rồi 02_chia_schema.sql xóa các bảng
# không thuộc dịch vụ đó. Database cũ không bị thay đổi.
#
# Chạy trong Git Bash:
#   PGPASSWORD=<mật khẩu postgres> ./01_tao_database.sh
# Tùy chọn: PGBIN (thư mục chứa psql, pg_dump), SRC_DB (mặc định datndatabase), DST_DB (mặc định viecsv).
set -euo pipefail

PGBIN="${PGBIN:-}"
[ -n "$PGBIN" ] && PGBIN="${PGBIN%/}/"
SRC_DB="${SRC_DB:-datndatabase}"
DST_DB="${DST_DB:-viecsv}"
HOST="${PGHOST:-localhost}"
USER_NAME="${PGUSER:-postgres}"
HERE="$(cd "$(dirname "$0")" && pwd)"

psql() { "${PGBIN}psql" -h "$HOST" -U "$USER_NAME" -v ON_ERROR_STOP=1 -q "$@"; }

if [ "$(psql -d postgres -At -c "select count(*) from pg_database where datname='$DST_DB'")" != "0" ]; then
  echo "Database $DST_DB đã tồn tại. Muốn tạo lại thì xóa trước: DROP DATABASE $DST_DB;" >&2
  exit 1
fi

psql -d postgres -c "CREATE DATABASE $DST_DB ENCODING 'UTF8' TEMPLATE template0"
for schema in identity recruitment communication; do
  echo "Sao chép $SRC_DB vào schema $schema..."
  "${PGBIN}pg_dump" -h "$HOST" -U "$USER_NAME" -d "$SRC_DB" --no-owner --no-privileges | psql -d "$DST_DB" >/dev/null
  psql -d "$DST_DB" -c "ALTER SCHEMA public RENAME TO $schema" -c "CREATE SCHEMA public"
done
echo "Chia bảng cho từng dịch vụ..."
psql -d "$DST_DB" -f "$HERE/02_chia_schema.sql"
# Các thay đổi cấu trúc thêm sau khi tách dịch vụ (đánh số từ 03 trở đi), chạy theo thứ tự
for f in "$HERE"/0[3-9]_*.sql "$HERE"/[1-9][0-9]_*.sql; do
  [ -f "$f" ] && psql -d "$DST_DB" -f "$f"
done
echo "Xong. Các bảng trong $DST_DB:"
psql -d "$DST_DB" -At -c "select table_schema || '.' || table_name from information_schema.tables where table_schema in ('identity','recruitment','communication') order by 1"
