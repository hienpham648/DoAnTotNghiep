"""Kiểm thử luồng đánh giá rút gọn (30/10/2026), qua API Gateway.

- Nhà tuyển dụng xác nhận làm xong thì hai bên đánh giá được; không xác nhận thì 14 ngày sau khi nhận tự coi là làm xong.
- Không còn "Tôi đã làm xong", "Tôi chưa đi làm" và tranh chấp của quản trị viên.
- Sinh viên chấm 1–2 sao gửi kèm ảnh minh chứng được (không bắt buộc); nhà tuyển dụng thì bắt buộc.

Chạy: python kiem_thu_luong_danh_gia.py <mã lần làm việc> <quản trị viên> <nhà tuyển dụng khác>
Lần làm việc phải là đơn ứng tuyển chưa có đánh giá nào. Script đổi tạm ngày nhận và ngày xác nhận bằng psql,
chạy xong trả như cũ, xóa đánh giá, ảnh và thông báo sinh ra.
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

from kiem_thu_doc import GATEWAY, call, token

PSQL = r'Z:\AppLaptop\PostgreSQL\bin\psql.exe'
UPLOADS = r'Z:\DoAnTotNghiep\services\uploads'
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
    for line in open(r'Z:\DoAnTotNghiep\services\local.properties', encoding='utf-8'):
        if line.startswith('spring.datasource.password='):
            env['PGPASSWORD'] = line.split('=', 1)[1].strip()
    r = subprocess.run([PSQL, '-U', 'postgres', '-d', 'viecsv', '-t', '-A', '-c', statement],
                       env=env, capture_output=True, text=True, encoding='utf-8')
    return r.stdout.strip()


def clear_reviews(work_id):
    """Xóa các đánh giá của lần làm việc, kèm file ảnh minh chứng của chúng."""
    keys = sql('select coalesce(string_agg(evidence_images, \',\'), \'\') from review.reviews where work_id = %d' % work_id)
    for k in filter(None, keys.split(',')):
        try:
            os.remove(os.path.join(UPLOADS, k))
        except OSError:
            pass
    sql('delete from review.reviews where work_id = %d' % work_id)


def pending(tok, role, app_id):
    items = [e for e in call('GET', '/api/%s/reviews' % role, tok)[1]['pending'] if e['id'] == app_id]
    return items[0] if items else None


work_id, admin, other_employer = (int(x) for x in sys.argv[1:4])
row = sql('select source_id, company_id, student_id, since::text, coalesce(employer_done_at::text, \'\') '
          'from review.works where id = %d and kind = \'application\'' % work_id).split('|')
app_id, employer, student, old_since, old_done = int(row[0]), int(row[1]), int(row[2]), row[3], row[4]
if sql('select count(*) from review.reviews where work_id = %d' % work_id) != '0':
    sys.exit('Lần làm việc này đã có đánh giá, hãy chọn lần khác.')
em, st, ad, em2 = token(employer, 'employer'), token(student, 'student'), token(admin, 'admin'), token(other_employer, 'employer')
started = sql('select now()')
red = png(200, 120, (220, 60, 60))
COMMENT = 'Lương trả chậm hơn hai tuần so với đã hẹn, nhắn hỏi nhiều lần mới được trả.'
ref = {'applicationId': app_id, 'pickId': None}
student_body = dict(ref, rating=2, criterion1=1, criterion2=3, comment=COMMENT)
employer_body = dict(ref, rating=2, criterion1=2, criterion2=2,
                     comment='Bạn đi trễ gần như mọi ca, quản lý nhắc nhiều lần nhưng không thay đổi.')

try:
    print('== Mới nhận, nhà tuyển dụng chưa xác nhận')
    sql("update review.works set since = now() - interval '2 days', employer_done_at = null where id = %d" % work_id)
    e = pending(st, 'student', app_id)
    expect('sinh viên thấy lần làm việc, chưa đánh giá được', e and e['ready'] is False and e['confirmed'] is False, e)
    s, v = submit(st, 'student', student_body, [])
    expect('sinh viên đánh giá sớm bị chặn', s == 403 and v.get('code') == 'WORK_NOT_CONFIRMED', (s, v))
    expect('lời báo nêu ngày tự mở', isinstance(v, dict) and 'từ ngày' in v.get('message', ''), v)
    s, v = call('POST', '/api/employer/reviews', em, dict(employer_body, rating=4, comment=None))
    expect('nhà tuyển dụng chưa xác nhận thì chưa đánh giá được', s == 403, (s, v))

    print('== Các chức năng đã bỏ')
    for label, method, path, tok, body in [
            ('sinh viên tự xác nhận', 'POST', '/api/student/reviews/confirm', st, ref),
            ('sinh viên báo chưa đi làm', 'POST', '/api/student/reviews/dispute', st, dict(ref, note='Tôi chưa đi làm buổi nào cả')),
            ('quản trị viên xem tranh chấp', 'GET', '/api/admin/reviews/disputes', ad, None)]:
        s, v = call(method, path, tok, body)
        expect('%s: không còn (404/405)' % label, s in (404, 405), (s, v))

    print('== Quá 14 ngày, nhà tuyển dụng không xác nhận: tự coi là làm xong')
    sql("update review.works set since = now() - interval '15 days' where id = %d" % work_id)
    e = pending(st, 'student', app_id)
    expect('sinh viên đánh giá được ngay', e and e['ready'] is True and e['confirmed'] is False, e)
    e2 = pending(em, 'employer', app_id)
    expect('nhà tuyển dụng cũng đánh giá được', e2 and e2['ready'] is True, e2)
    s, v = submit(st, 'student', student_body, [('luong.png', 'image/png', red)])
    expect('sinh viên chấm 2 sao kèm 1 ảnh', s == 201 and v.get('evidenceImages') == 1, (s, v))
    review_id = v.get('id') if isinstance(v, dict) else None
    s, ctype, data = image(em, review_id, 0)
    expect('nhà tuyển dụng bị đánh giá xem được ảnh', s == 200 and data == red, (s, ctype))
    s, _, _ = image(em2, review_id, 0)
    expect('nhà tuyển dụng khác không xem được ảnh', s == 404, s)
    s, _, _ = image(ad, review_id, 0)
    expect('quản trị viên xem được ảnh', s == 200, s)
    s, v = call('POST', '/api/employer/reviews', em, employer_body)
    expect('nhà tuyển dụng chấm 2 sao vẫn bắt buộc ảnh', s == 400 and v.get('code') == 'EVIDENCE_REQUIRED', (s, v))
    clear_reviews(work_id)

    print('== Sinh viên chấm thấp không kèm ảnh vẫn được')
    s, v = call('POST', '/api/student/reviews', st, student_body)
    expect('sinh viên chấm 2 sao không ảnh', s == 201 and v.get('evidenceImages') == 0, (s, v))
    clear_reviews(work_id)

    print('== Nhà tuyển dụng xác nhận làm xong sớm')
    sql("update review.works set since = now() - interval '2 days', employer_done_at = null where id = %d" % work_id)
    s, v = call('POST', '/api/employer/reviews/confirm', em, ref)
    expect('xác nhận đã làm xong', s == 200 and v.get('ready') is True and v.get('confirmed') is True, (s, v))
    s, v = call('POST', '/api/employer/reviews/confirm', em, ref)
    expect('bấm lại không lỗi', s == 200, s)
    e = pending(st, 'student', app_id)
    expect('sinh viên đánh giá được ngay', e and e['ready'] is True and e['confirmed'] is True, e)
    s, v = call('POST', '/api/student/reviews', st, dict(student_body, rating=5, comment=None))
    expect('sinh viên đánh giá 5 sao', s == 201, (s, v))
finally:
    print('== Dọn dữ liệu thử')
    clear_reviews(work_id)
    sql("update review.works set since = '%s', employer_done_at = %s where id = %d"
        % (old_since, "'%s'" % old_done if old_done else 'null', work_id))
    sql("delete from notification.notifications where user_id in (%d, %d) and created_at >= '%s' "
        "and (type like 'review%%' or type = 'work_confirmed')" % (employer, student, started))
    left = sql('select count(*) from review.reviews where work_id = %d' % work_id)
    back = sql('select since::text from review.works where id = %d' % work_id)
    expect('đã xóa đánh giá thử, trả lần làm việc như cũ', left == '0' and back == old_since, (left, back))

print('\n%s' % ('Tất cả đều đúng' if fails == 0 else '%d mục SAI' % fails))
sys.exit(1 if fails else 0)
