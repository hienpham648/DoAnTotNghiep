#!/usr/bin/env bash
# Tải file cài app Android về máy chủ để trang web /download-app cho người dùng tải.
# Đường dẫn nguồn ghi trong deploy/app-android.url (link bản build trên expo.dev chỉ sống khoảng 14 ngày,
# nên máy chủ giữ một bản riêng). CI/CD chạy script này sau mỗi lần triển khai, chạy tay cũng được:
#   bash deploy/tai_app.sh
set -euo pipefail
cd "$(dirname "$0")"

DICH=tai-app/ViecSV.apk
DAU=tai-app/nguon.txt
URL=$(grep -v '^#' app-android.url | grep -m1 . | tr -d '[:space:]')

if [ -s "$DICH" ] && [ "$(cat "$DAU" 2>/dev/null)" = "$URL" ]; then
  echo "File app trên máy chủ đã đúng bản."
  exit 0
fi

mkdir -p tai-app
curl -fsSL --retry 3 --max-time 600 -o "$DICH.part" "$URL"
# File .apk là file nén (bắt đầu bằng PK) và nặng hàng chục MB, khác đi là tải nhầm trang báo lỗi
if [ "$(head -c 2 "$DICH.part")" != "PK" ] || [ "$(stat -c %s "$DICH.part")" -lt 5000000 ]; then
  rm -f "$DICH.part"
  echo "File tải về không phải file cài app. Giữ nguyên bản cũ (nếu có)." >&2
  exit 1
fi
mv "$DICH.part" "$DICH"
printf '%s' "$URL" > "$DAU"
echo "Đã tải file app: $(du -h "$DICH" | cut -f1)"
