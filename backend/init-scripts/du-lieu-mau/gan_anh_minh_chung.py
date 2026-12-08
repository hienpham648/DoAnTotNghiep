"""
Gắn ảnh minh chứng cho các đánh giá mẫu (đánh giá 1-2 sao và đánh giá bị báo cáo).

Ảnh nằm trong thư mục anh-minh-chung/ cạnh file này, tạo bằng tao_anh.cjs (tin nhắn, bảng chấm công, biên lai giả lập):
  ev<mã đánh giá>-<n>.png  ảnh minh chứng người viết gửi kèm đánh giá thấp
  rp<mã đánh giá>-<n>.png  ảnh minh chứng người bị đánh giá gửi kèm báo cáo
  jr<mã báo xấu>-<n>.png   ảnh minh chứng sinh viên gửi kèm báo xấu tin tuyển dụng (moderation.job_reports)
Script chép ảnh vào kho file (backend/uploads, hoặc biến STORAGE_DIR) theo đúng đường dẫn review-service dùng,
rồi ghi khóa ảnh vào review.reviews và moderation.job_reports. Chạy lại nhiều lần được: mỗi lần thay ảnh cũ của các đánh giá này.

Chạy: python gan_anh_minh_chung.py   (cần psql, mật khẩu đọc từ backend/local.properties)
"""
import os
import re
import shutil
import subprocess
import uuid
from collections import defaultdict
from pathlib import Path

HERE = Path(__file__).resolve().parent
BACKEND = HERE.parents[1]
STORAGE = Path(os.environ.get('STORAGE_DIR', BACKEND / 'uploads'))
PSQL = os.environ.get('PSQL', r'Z:\AppLaptop\PostgreSQL\bin\psql.exe')
FOLDER = {'ev': ('review/evidence/', 'review.reviews', 'evidence_images'),
          'rp': ('recruitment/review-report/', 'review.reviews', 'report_images'),
          'jr': ('moderation/job-report/', 'moderation.job_reports', 'image_keys')}


def password():
    for line in (BACKEND / 'local.properties').read_text(encoding='utf-8').splitlines():
        if line.startswith('spring.datasource.password='):
            return line.split('=', 1)[1].strip()
    return ''


def sql(statement):
    env = dict(os.environ, PGPASSWORD=password(), PGCLIENTENCODING='UTF8')
    database = 'viecsv_' + statement.split()[1].split('.')[0]  # update <dịch vụ>.<bảng>: mỗi dịch vụ một database
    subprocess.run([PSQL, '-U', 'postgres', '-d', database, '-v', 'ON_ERROR_STOP=1', '-c', statement], env=env, check=True)


def main():
    groups = defaultdict(list)
    for f in sorted((HERE / 'anh-minh-chung').glob('*.png')):
        m = re.fullmatch(r'(ev|rp|jr)(\d+)-\d+', f.stem)
        if m:
            groups[(m.group(1), int(m.group(2)))].append(f)
    for (kind, review_id), files in sorted(groups.items()):
        prefix, table, column = FOLDER[kind]
        folder = STORAGE / prefix / str(review_id)
        if folder.exists():
            shutil.rmtree(folder)
        folder.mkdir(parents=True)
        keys = []
        for f in files:
            key = f'{prefix}{review_id}/{uuid.uuid4()}.png'
            shutil.copyfile(f, STORAGE / key)
            keys.append(key)
        sql(f"update {table} set {column} = '{','.join(keys)}' where id = {review_id}")
        print(f'{table} {review_id}: {column} = {len(keys)} ảnh')


if __name__ == '__main__':
    main()
