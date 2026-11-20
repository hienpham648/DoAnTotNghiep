#!/usr/bin/env bash
# Chạy TRÊN MÁY CHỦ, một lần khi chuyển nơi lưu file từ thư mục deploy/uploads sang Amazon S3.
# Chép mọi file đã có (CV, ảnh đại diện, ảnh minh chứng) lên s3://<bucket>/<tiền tố>/ giữ nguyên khóa, nên sau khi
# đổi STORAGE_TYPE=s3 các dịch vụ thấy đủ file như cũ. Chạy lại nhiều lần được (chỉ chép file mới hoặc đã đổi).
#
# Điều kiện: máy EC2 đã được gắn vai trò IAM có quyền ghi vào bucket (xem 07-trien-khai.md), .env đã có S3_BUCKET.
#   bash deploy/chuyen_file_len_s3.sh
set -euo pipefail
cd "$(dirname "$0")/.."
envval() { grep -E "^$1=" .env | head -1 | cut -d= -f2- | tr -d '\r' || true; }
BUCKET=$(envval S3_BUCKET)
PREFIX=$(envval S3_PREFIX); PREFIX=${PREFIX:-uploads/}
[ -n "$BUCKET" ] || { echo "Thiếu S3_BUCKET trong .env"; exit 1; }

if ! command -v aws >/dev/null 2>&1; then
  echo "Cài AWS CLI..."
  case "$(uname -m)" in aarch64) ARCH=aarch64 ;; *) ARCH=x86_64 ;; esac
  sudo apt-get install -y -qq unzip curl >/dev/null
  curl -fsSL "https://awscli.amazonaws.com/awscli-exe-linux-$ARCH.zip" -o /tmp/awscliv2.zip
  unzip -q -o /tmp/awscliv2.zip -d /tmp
  sudo /tmp/aws/install --update
fi

# Kiểm tra quyền trước khi chép: không có vai trò IAM hoặc sai bucket thì dừng ở đây
aws sts get-caller-identity --query Arn --output text
aws s3 ls "s3://$BUCKET/" >/dev/null

echo "Chép deploy/uploads -> s3://$BUCKET/$PREFIX"
aws s3 sync deploy/uploads "s3://$BUCKET/$PREFIX" --only-show-errors
echo "Số file local: $(find deploy/uploads -type f | wc -l), số file trên S3: $(aws s3 ls "s3://$BUCKET/$PREFIX" --recursive | wc -l)"
echo "Xong. Đặt STORAGE_TYPE=s3 trong .env rồi tạo lại các dịch vụ: docker compose -f docker-compose.prod.yml --env-file .env up -d identity-service recruitment-service review-service moderation-service"
