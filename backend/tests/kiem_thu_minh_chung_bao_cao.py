"""Kiểm thử báo cáo đánh giá kèm ảnh minh chứng, qua API Gateway.

Chạy: python kiem_thu_minh_chung_bao_cao.py <mã đánh giá> <người bị đánh giá> <vai trò: student|employer> <người viết> <vai trò người viết> <quản trị viên> <một sinh viên khác>
Đánh giá phải CHƯA bị báo cáo và chưa bị gỡ.

Script báo cáo thật đánh giá đó (kèm 2 ảnh tự tạo), rồi TỰ TRẢ LẠI như cũ khi chạy xong: xóa thông tin báo cáo
trong database (bằng psql), xóa ảnh trong thư mục uploads và thông báo gửi quản trị viên.
"""
import json
import os
import shutil
import struct
import subprocess
import sys
import urllib.error
import urllib.request
import uuid
import zlib

from db_dich_vu import database_cua
from kiem_thu_doc import GATEWAY, call, token

PSQL = r'Z:\AppLaptop\PostgreSQL\bin\psql.exe'
UPLOADS = r'Z:\DoAnTotNghiep\backend\uploads\recruitment\review-report'
fails = 0


def expect(label, cond, detail=''):
    global fails
    print('%s %-60s %s' % ('OK ' if cond else 'SAI', label, str(detail).replace('\n', ' ')[:100]))
    if not cond:
        fails += 1


def png(width, height, rgb):
    """Một ảnh PNG một màu, tạo bằng thư viện chuẩn."""
    def chunk(kind, data):
        body = kind + data
        return struct.pack('>I', len(data)) + body + struct.pack('>I', zlib.crc32(body) & 0xffffffff)
    row = b'\x00' + bytes(rgb) * width
    return (b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', width, height, 8, 2, 0, 0, 0))
            + chunk(b'IDAT', zlib.compress(row * height)) + chunk(b'IEND', b''))


def report(tok, role, review_id, reason, files):
    """Gửi form nhiều phần: reason và các file ở trường images. files: [(tên, kiểu, nội dung)]."""
    boundary = uuid.uuid4().hex
    parts = [b'--' + boundary.encode() + b'\r\nContent-Disposition: form-data; name="reason"\r\n\r\n' + reason.encode() + b'\r\n']
    for name, ctype, content in files:
        parts.append(b'--' + boundary.encode() + b'\r\nContent-Disposition: form-data; name="images"; filename="'
                     + name.encode() + b'"\r\nContent-Type: ' + ctype.encode() + b'\r\n\r\n' + content + b'\r\n')
    parts.append(b'--' + boundary.encode() + b'--\r\n')
    req = urllib.request.Request('%s/api/%s/reviews/%d/report' % (GATEWAY, role, review_id), method='POST', data=b''.join(parts),
                                 headers={'Authorization': 'Bearer ' + tok, 'Content-Type': 'multipart/form-data; boundary=' + boundary})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.status, json.loads(r.read())
    except urllib.error.HTTPError as e:
        raw = e.read().decode('utf-8', 'replace')
        try:
            return e.code, json.loads(raw)
        except ValueError:
            return e.code, raw[:120]


def image(tok, review_id, index):
    req = urllib.request.Request('%s/api/reviews/%d/report-images/%d' % (GATEWAY, review_id, index))
    if tok:
        req.add_header('Authorization', 'Bearer ' + tok)
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            return r.status, r.headers.get('Content-Type'), r.read()
    except urllib.error.HTTPError as e:
        return e.code, None, b''


def sql(statement):
    env = dict(os.environ, PGCLIENTENCODING='UTF8')
    for line in open(r'Z:\DoAnTotNghiep\backend\local.properties', encoding='utf-8'):
        if line.startswith('spring.datasource.password'):
            env['PGPASSWORD'] = line.split('=', 1)[1].strip()
    subprocess.run([PSQL, '-U', 'postgres', '-d', database_cua(statement), '-q', '-c', statement], env=env, check=True)


review_id, subject, subject_role, author, author_role, admin, other = sys.argv[1:8]
review_id, subject, author, admin, other = int(review_id), int(subject), int(author), int(admin), int(other)
sub, au, ad, ot = token(subject, subject_role), token(author, author_role), token(admin, 'admin'), token(other, 'student')
REASON = 'Em đi làm đủ các buổi được phân công, có ảnh chụp bảng chấm công và tin nhắn xác nhận của quản lý ca.'
red, green = png(240, 160, (220, 60, 60)), png(240, 160, (60, 160, 90))

try:
    print('== Kiểm tra đầu vào')
    four = [('a%d.png' % i, 'image/png', red) for i in range(4)]
    s, b = report(sub, subject_role, review_id, REASON, four)
    expect('4 ảnh thì bị từ chối', s == 400, b)
    s, b = report(sub, subject_role, review_id, REASON, [('virus.png', 'image/png', b'MZ day khong phai anh' * 20)])
    expect('file không phải ảnh (dù tên .png) bị từ chối', s == 400, b)
    s, b = report(sub, subject_role, review_id, 'ngắn', [('a.png', 'image/png', red)])
    expect('nội dung quá ngắn bị từ chối', s == 400, b)
    s, b = report(sub, subject_role, review_id, 'x' * 1001, [])
    expect('nội dung quá 1000 ký tự bị từ chối', s == 400, b)
    s, b = report(sub, subject_role, review_id, REASON, [('to.png', 'image/png', b'\x89PNG\r\n\x1a\n' + b'0' * (5 * 1024 * 1024 + 10))])
    expect('ảnh quá 5 MB bị từ chối', s in (400, 413), '%s %s' % (s, b))
    s, b = report(au, author_role, review_id, REASON, [('a.png', 'image/png', red)])
    expect('người viết đánh giá không báo cáo được đánh giá của chính mình', s in (403, 404), s)
    expect('các lần gửi sai không làm đánh giá bị báo cáo', not [r for r in call('GET', '/api/admin/reviews?state=pending', ad)[1] if r['id'] == review_id])

    print('== Báo cáo kèm 2 ảnh')
    s, b = report(sub, subject_role, review_id, REASON, [('cham-cong.png', 'image/png', red), ('tin-nhan.png', 'image/png', green)])
    expect('gửi báo cáo thành công', s == 200, b if s != 200 else '')
    expect('trả về tình trạng chờ xử lý và số ảnh là 2', s == 200 and b['reportState'] == 'pending' and b['reportImages'] == 2)
    s, b = report(sub, subject_role, review_id, REASON, [])
    expect('báo cáo lần hai bị từ chối', s == 409, b)

    print('== Ai xem được ảnh')
    s, ctype, data = image(ad, review_id, 0)
    expect('quản trị viên xem được ảnh 1, đúng nội dung đã gửi', s == 200 and ctype == 'image/png' and data == red, '%s %s' % (s, ctype))
    s, ctype, data = image(ad, review_id, 1)
    expect('ảnh 2 đúng thứ tự', s == 200 and data == green)
    expect('người báo cáo xem lại được ảnh của mình', image(sub, review_id, 0)[0] == 200)
    expect('người viết đánh giá không xem được', image(au, review_id, 0)[0] == 404)
    expect('sinh viên khác không xem được', image(ot, review_id, 0)[0] == 404)
    expect('chưa đăng nhập không xem được', image(None, review_id, 0)[0] == 401)
    expect('thứ tự ảnh không tồn tại', image(ad, review_id, 2)[0] == 404)

    print('== Quản trị viên')
    mine = [r for r in call('GET', '/api/admin/reviews?state=pending', ad)[1] if r['id'] == review_id]
    expect('đánh giá hiện ở mục chờ xử lý kèm nội dung và số ảnh', mine and mine[0]['reportReason'] == REASON and mine[0]['reportImages'] == 2)
    public = call('GET', '/api/companies/%d/reviews' % (author if author_role == 'employer' else subject))[1]
    leaked = [r for r in public.get('items', []) if r.get('reportImages') or r.get('reportReason')]
    expect('trang công khai không lộ nội dung báo cáo hay số ảnh', not leaked, len(leaked))
finally:
  # Đặt biến môi trường GIU_LAI=1 để giữ lại báo cáo thử (xem giao diện), khi đó phải tự dọn sau
  if not os.environ.get('GIU_LAI'):
    sql("update review.reviews set report_reason = null, reported_at = null, report_images = null where id = %d and report_kept_at is null and not hidden" % review_id)
    sql("delete from notification.notifications where type = 'review_reported' and created_at > now() - interval '10 minutes'")
    shutil.rmtree(os.path.join(UPLOADS, str(review_id)), ignore_errors=True)
    print('    Đã trả đánh giá %d về trạng thái chưa bị báo cáo và xóa ảnh thử.' % review_id)

print('\n%s' % ('TẤT CẢ ĐỀU ĐÚNG' if fails == 0 else '%d MỤC SAI' % fails))
sys.exit(1 if fails else 0)
