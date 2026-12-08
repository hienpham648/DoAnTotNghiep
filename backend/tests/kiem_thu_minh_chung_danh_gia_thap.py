"""Kiểm thử: nhà tuyển dụng chấm sinh viên từ 2 sao trở xuống phải gửi kèm ảnh minh chứng, qua API Gateway.

Chạy: python kiem_thu_minh_chung_danh_gia_thap.py <mã lần làm việc> <quản trị viên> <nhà tuyển dụng khác> <sinh viên khác>
Lần làm việc phải là đơn ứng tuyển (kind = application) mà nhà tuyển dụng CHƯA đánh giá sinh viên.
Script tạm đặt "nhà tuyển dụng đã xác nhận làm xong" bằng psql, chạy xong trả lần làm việc về như cũ, xóa đánh giá,
ảnh và thông báo sinh ra. Dùng dữ liệu mẫu @viecsv.test thì không phát sinh email thật.
"""
import json
import os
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
UPLOADS = r'Z:\DoAnTotNghiep\backend\uploads'
fails = 0


def expect(label, cond, detail=''):
    global fails
    print('%s %-62s %s' % ('OK ' if cond else 'SAI', label, str(detail)[:90]))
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


def submit(tok, role, body, files):
    """Gửi đánh giá dạng form nhiều phần: phần review là JSON, các ảnh ở trường images. files: [(tên, kiểu, nội dung)]."""
    boundary = uuid.uuid4().hex.encode()
    parts = [b'--' + boundary + b'\r\nContent-Disposition: form-data; name="review"; filename="review.json"\r\n'
             b'Content-Type: application/json\r\n\r\n' + json.dumps(body).encode() + b'\r\n']
    for name, ctype, content in files:
        parts.append(b'--' + boundary + b'\r\nContent-Disposition: form-data; name="images"; filename="' + name.encode()
                     + b'"\r\nContent-Type: ' + ctype.encode() + b'\r\n\r\n' + content + b'\r\n')
    parts.append(b'--' + boundary + b'--\r\n')
    req = urllib.request.Request('%s/api/%s/reviews' % (GATEWAY, role), method='POST', data=b''.join(parts),
                                 headers={'Authorization': 'Bearer ' + tok,
                                          'Content-Type': 'multipart/form-data; boundary=' + boundary.decode()})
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
    req = urllib.request.Request('%s/api/reviews/%d/evidence-images/%d' % (GATEWAY, review_id, index))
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
        if line.startswith('spring.datasource.password='):
            env['PGPASSWORD'] = line.split('=', 1)[1].strip()
    r = subprocess.run([PSQL, '-U', 'postgres', '-d', database_cua(statement), '-t', '-A', '-c', statement],
                       env=env, capture_output=True, text=True, encoding='utf-8')
    return r.stdout.strip()


work_id, admin, other_employer, other_student = (int(x) for x in sys.argv[1:5])
row = sql('select source_id, company_id, student_id, coalesce(employer_done_at::text, \'\'), coalesce(student_done_at::text, \'\') from review.works '
          'where id = %d and kind = \'application\'' % work_id).split('|')
app_id, employer, student, old_done, old_sdone = int(row[0]), int(row[1]), int(row[2]), row[3], row[4]
em, st, ad = token(employer, 'employer'), token(student, 'student'), token(admin, 'admin')
em2, st2 = token(other_employer, 'employer'), token(other_student, 'student')
started = sql('select now()')
red, green = png(240, 160, (220, 60, 60)), png(240, 160, (60, 160, 90))
COMMENT = 'Bạn nghỉ hai ca liền không báo trước, quản lý ca gọi điện nhiều lần không nghe máy.'
body = {'applicationId': app_id, 'pickId': None, 'rating': 2, 'criterion1': 1, 'criterion2': 3, 'comment': COMMENT}
review_id = None

# Hai bên cùng đã bấm "Đã làm xong" (luồng từ 13/11/2026)
sql('update review.works set employer_done_at = now(), student_done_at = now() where id = %d' % work_id)
try:
    print('== Bắt buộc ảnh khi chấm thấp')
    s, v = call('POST', '/api/employer/reviews', em, body)
    expect('chấm 2 sao không kèm ảnh (JSON) bị chặn', s == 400 and v.get('code') == 'EVIDENCE_REQUIRED', (s, v))
    s, v = submit(em, 'employer', body, [])
    expect('chấm 2 sao, form không có ảnh bị chặn', s == 400 and v.get('code') == 'EVIDENCE_REQUIRED', (s, v))
    s, v = submit(em, 'employer', dict(body, rating=1), [])
    expect('chấm 1 sao không kèm ảnh bị chặn', s == 400 and v.get('code') == 'EVIDENCE_REQUIRED', (s, v))
    s, v = submit(em, 'employer', body, [('a.png', 'image/png', red)] * 4)
    expect('quá 3 ảnh bị chặn', s == 400, (s, v))
    s, v = submit(em, 'employer', body, [('a.png', 'image/png', b'khong phai anh')])
    expect('file không phải ảnh bị chặn', s == 400, (s, v))
    count = sql('select count(*) from review.reviews where work_id = %d' % work_id)
    expect('các lần bị chặn không lưu đánh giá nào', count == '0', count)

    print('== Gửi kèm ảnh')
    s, v = submit(em, 'employer', body, [('do.png', 'image/png', red), ('xanh.png', 'image/png', green)])
    expect('chấm 2 sao kèm 2 ảnh', s == 201, (s, v))
    review_id = v.get('id') if isinstance(v, dict) else None
    expect('người viết thấy số ảnh', isinstance(v, dict) and v.get('evidenceImages') == 2, v.get('evidenceImages') if isinstance(v, dict) else v)
    keys = sql('select coalesce(evidence_images, \'\') from review.reviews where id = %s' % review_id).split(',')
    expect('ảnh nằm trong kho file', all(os.path.exists(os.path.join(UPLOADS, k)) for k in keys), keys)

    print('== Ai xem được ảnh')
    for label, tok, want in [('nhà tuyển dụng viết', em, 200), ('sinh viên bị đánh giá', st, 200), ('quản trị viên', ad, 200),
                             ('nhà tuyển dụng khác, chưa công bố', em2, 404), ('sinh viên khác', st2, 404), ('khách', None, 404)]:
        s, ctype, data = image(tok, review_id, 0)
        expect('%s: %d' % (label, want), s == want, (s, ctype))
    # Hết hạn đánh giá thì đánh giá được công bố: mọi nhà tuyển dụng xem được ảnh kèm đánh giá về sinh viên
    sql("update review.works set employer_done_at = now() - interval '15 days', student_done_at = now() - interval '15 days' where id = %d" % work_id)
    for label, tok, want in [('đã công bố: nhà tuyển dụng khác', em2, 200), ('đã công bố: sinh viên khác', st2, 404), ('đã công bố: khách', None, 404)]:
        s, ctype, data = image(tok, review_id, 0)
        expect('%s: %d' % (label, want), s == want, (s, ctype))
    sql('update review.works set employer_done_at = now(), student_done_at = now() where id = %d' % work_id)
    s, ctype, data = image(em, review_id, 1)
    expect('ảnh thứ hai đúng nội dung đã gửi', s == 200 and data == green, (s, len(data)))
    s, _, _ = image(em, review_id, 2)
    expect('ảnh không có: 404', s == 404, s)

    print('== Số ảnh trong danh sách đánh giá')
    # Hai bên chưa cùng đánh giá: đánh giá chưa công bố, nhưng người viết vẫn thấy trong mục "đã đánh giá"
    given = [r for r in call('GET', '/api/employer/reviews', em)[1]['given'] if r['id'] == review_id]
    expect('mục đã đánh giá của nhà tuyển dụng có số ảnh', given and given[0]['evidenceImages'] == 2, given)
    sql('update review.works set employer_done_at = now() - interval \'15 days\', student_done_at = now() - interval \'15 days\' where id = %d' % work_id)
    mine = [r for r in call('GET', '/api/student/reviews', st)[1]['received']['items'] if r['id'] == review_id]
    expect('sinh viên thấy đánh giá đã công bố kèm số ảnh', mine and mine[0]['evidenceImages'] == 2, mine)
    others = [r for r in call('GET', '/api/reviews/students/%d' % student, em2)[1]['items'] if r['id'] == review_id]
    expect('nhà tuyển dụng khác thấy đánh giá kèm số ảnh', others and others[0]['evidenceImages'] == 2, others)

finally:
    print('== Dọn dữ liệu thử')
    keys = sql('select coalesce(string_agg(evidence_images, \',\'), \'\') from review.reviews where work_id = %d' % work_id)
    for k in filter(None, keys.split(',')):
        try:
            os.remove(os.path.join(UPLOADS, k))
        except OSError:
            pass
    sql('delete from review.reviews where work_id = %d and created_at >= \'%s\'' % (work_id, started))
    sql('update review.works set employer_done_at = %s, student_done_at = %s where id = %d'
        % ("'%s'" % old_done if old_done else 'null', "'%s'" % old_sdone if old_sdone else 'null', work_id))
    sql("delete from notification.notifications where user_id in (%d, %d) and created_at >= '%s' and type like 'review%%'"
        % (employer, student, started))
    left = sql('select count(*) from review.reviews where work_id = %d' % work_id)
    expect('đã xóa đánh giá thử, trả lần làm việc như cũ', left == '0', left)

print('\n%s' % ('Tất cả đều đúng' if fails == 0 else '%d mục SAI' % fails))
sys.exit(1 if fails else 0)
