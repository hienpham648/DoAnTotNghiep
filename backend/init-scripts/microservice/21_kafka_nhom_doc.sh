#!/usr/bin/env bash
# Đặt vị trí đọc Kafka cho các nhóm đọc (consumer group) mới khi tách dịch vụ (23/10/2026).
#
# Dịch vụ mới lần đầu chạy sẽ đọc từ đầu topic (auto-offset-reset: earliest). Với topic notification.requested
# và email.requested như vậy là gửi lại thông báo, email (cả mã OTP) đã gửi rồi. Script này chép vị trí đọc
# của nhóm cũ sang nhóm mới, để nhóm mới đọc tiếp đúng chỗ nhóm cũ đã dừng.
#
# Chạy một lần, khi Kafka đang chạy và các dịch vụ đang tắt, SAU KHI chạy 20_tach_thong_bao_chat.sql:
#   bash backend/init-scripts/microservice/21_kafka_nhom_doc.sh
# Máy mới cài từ đầu (chưa có nhóm cũ) thì không cần chạy.

set -euo pipefail
KAFKA=${KAFKA_CONTAINER:-viecsv-kafka}
CG=/opt/kafka/bin/kafka-consumer-groups.sh

# chep_vi_tri <nhóm cũ> <nhóm mới> <topic>...
chep_vi_tri() {
    local old=$1 new=$2
    shift 2
    local csv=""
    for topic in "$@"; do
        # Dòng của --describe: GROUP TOPIC PARTITION CURRENT-OFFSET ...
        local rows
        rows=$(docker exec "$KAFKA" "$CG" --bootstrap-server localhost:9092 --describe --group "$old" 2>/dev/null \
            | awk -v t="$topic" '$2 == t && $4 ~ /^[0-9]+$/ {print $2","$3","$4}')
        if [ -z "$rows" ]; then
            echo "  bỏ qua $topic: nhóm $old chưa đọc topic này"
            continue
        fi
        csv+="$rows"$'\n'
    done
    if [ -z "$csv" ]; then
        return
    fi
    printf '%s' "$csv" | docker exec -i "$KAFKA" sh -c "cat > /tmp/offsets.csv"
    docker exec "$KAFKA" "$CG" --bootstrap-server localhost:9092 --group "$new" \
        --reset-offsets --from-file /tmp/offsets.csv --execute
}

echo "== notification-service đọc tiếp chỗ communication-service đã dừng"
chep_vi_tri communication-service notification-service identity.user notification.requested email.requested

echo "== chat-service đọc tiếp chỗ communication-service đã dừng"
chep_vi_tri communication-service chat-service identity.user identity.student identity.company recruitment.city
