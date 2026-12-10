#!/usr/bin/env bash
# Xem và phát lại sự kiện trong hàng đợi lỗi (topic "<tên>.dlt"), dùng sau khi đã sửa xong nguyên nhân.
#   bash deploy/phat_lai_su_kien_loi.sh xem   notification.requested
#   bash deploy/phat_lai_su_kien_loi.sh phat  notification.requested
# Trên máy phát triển thêm  --may-minh  ở cuối (dùng docker-compose.yml).
#
# "phat" đưa sự kiện về lại topic gốc, mỗi sự kiện chỉ phát lại một lần. Các topic identity.* và recruitment.city
# mang bản chụp dữ liệu: phát lại bản cũ có thể đè bản mới hơn. Với chúng, khởi động lại identity-service (nó gửi lại
# toàn bộ tài khoản) hoặc lưu lại địa điểm, thay vì phát lại.
set -euo pipefail
cd "$(dirname "$0")/.."
export MSYS_NO_PATHCONV=1

viec="${1:-}"; topic="${2:-}"
if [[ "$viec" != "xem" && "$viec" != "phat" ]] || [[ ! "$topic" =~ ^[a-z._]+$ ]]; then
  echo "Cách dùng: bash deploy/phat_lai_su_kien_loi.sh xem|phat <topic> [--may-minh]" >&2
  exit 1
fi
if [[ "${3:-}" == "--may-minh" ]]; then DC="docker compose"; else DC="docker compose -f docker-compose.prod.yml --env-file .env"; fi

BIN=/opt/kafka/bin
SERVER="--bootstrap-server localhost:9092"
DOC="$BIN/kafka-console-consumer.sh $SERVER --topic $topic.dlt --timeout-ms 10000 --property print.key=true"

if [[ "$viec" == "xem" ]]; then
  $DC exec -T kafka sh -c "$DOC --from-beginning --property print.timestamp=true 2>/dev/null || true"
else
  # Khóa và nội dung cách nhau bằng dấu | (khóa là mã số hoặc email nên không chứa dấu này)
  $DC exec -T kafka sh -c "$DOC --group phat-lai-$topic --consumer-property auto.offset.reset=earliest \
      --property key.separator='|' 2>/dev/null \
    | $BIN/kafka-console-producer.sh $SERVER --topic $topic --property parse.key=true --property key.separator='|'"
  echo "Đã phát lại các sự kiện đang chờ của $topic"
fi
