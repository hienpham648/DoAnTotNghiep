"""Kiểm thử đánh giá một chiều (02/11/2026), qua API Gateway: chỉ nhà tuyển dụng đánh giá sinh viên.

- Sinh viên không viết đánh giá được, trang Đánh giá của sinh viên chỉ có đánh giá về mình.
- Đánh giá hiện ngay cho sinh viên (không còn chờ hai bên).
- Sinh viên báo cáo được đánh giá từ 3 sao trở xuống, kèm tường thuật và ảnh. Đánh giá từ 4 sao thì không.
- Trang công ty không còn đánh giá.
- Quản trị viên giữ lại đánh giá bị báo cáo, sinh viên phản hồi một lần dưới đánh giá.

Dùng dữ liệu mẫu (backend/init-scripts/du-lieu-mau), tự trả dữ liệu như cũ khi xong.
Chạy: python kiem_thu_danh_gia_mot_chieu.py
"""
import json
import os
import struct
import subprocess
import urllib.error
import urllib.request
import uuid
import zlib

from kiem_thu_doc import GATEWAY, call, token

PSQL = r'Z:\AppLaptop\PostgreSQL\bin\psql.exe'
UPLOADS = r'Z:\DoAnTotNghiep\backend\uploads'
fails = 0


def png(width, height, rgb):
    """Một ảnh PNG một màu, tạo bằng thư viện chuẩn."""
    def chunk(kind, data):
        body = kind + data
        return struct.pack('>I', len(data)) + body + struct.pack('>I', zlib.crc32(body) & 0xffffffff)
    row = b'\x00' + bytes(rgb) * width
    return (b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', width, height, 8, 2, 0, 0, 0))
            + chunk(b'IDAT', zlib.compress(row * height)) + chunk(b'IEND', b''))


def sql(statement):
    env = dict(os.environ, PGCLIENTENCODING='UTF8')
    for line in open(r'Z:\DoAnTotNghiep\backend\local.properties', encoding='utf-8'):
        if line.startswith('spring.datasource.password='):
            env['PGPASSWORD'] = line.split('=', 1)[1].strip()
    r = subprocess.run([PSQL, '-U', 'postgres', '-d', 'viecsv', '-t', '-A', '-c', statement],
                       env=env, capture_output=True, text=True, encoding='utf-8')
    return r.stdout.strip()


def expect(label, cond, detail=''):
    global fails
    print('%s %-62s %s' % ('OK ' if cond else 'SAI', label, str(detail)[:90]))
    if not cond:
        fails += 1


def report(tok, review_id, reason, files=()):
    """Báo cáo dạng form nhiều phần: trường reason và các ảnh ở trường images."""
    boundary = uuid.uuid4().hex.encode()
    parts = [b'--' + boundary + b'\r\nContent-Disposition: form-data; name="reason"\r\n\r\n' + reason.encode() + b'\r\n']
    for name, ctype, content in files:
        parts.append(b'--' + boundary + b'\r\nContent-Disposition: form-data; name="images"; filename="' + name.encode()
                     + b'"\r\nContent-Type: ' + ctype.encode() + b'\r\n\r\n' + content + b'\r\n')
    parts.append(b'--' + boundary + b'--\r\n')
    req = urllib.request.Request('%s/api/student/reviews/%d/report' % (GATEWAY, review_id), method='POST',
                                 data=b''.join(parts),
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


# Đánh giá 3 sao chưa bị báo cáo, và một đánh giá từ 4 sao chưa bị báo cáo
low = sql("select r.id || '|' || w.student_id from review.reviews r join review.works w on w.id = r.work_id "
          "where r.direction = 'to_student' and r.rating = 3 and r.reported_at is null and r.reply is null "
          "and not r.hidden limit 1").split('|')
high = sql("select r.id || '|' || w.student_id from review.reviews r join review.works w on w.id = r.work_id "
           "where r.direction = 'to_student' and r.rating >= 4 and r.reported_at is null and not r.hidden limit 1").split('|')
low_id, low_student = int(low[0]), int(low[1])
high_id, high_student = int(high[0]), int(high[1])
# Lần làm việc chưa có đánh giá của nhà tuyển dụng, chưa xác nhận làm xong
work = sql("select w.id || '|' || w.source_id || '|' || w.company_id || '|' || w.student_id from review.works w "
           "where w.kind = 'application' and w.employer_done_at is null and w.since > now() - interval '13 days' "
           "and not exists (select 1 from review.reviews r where r.work_id = w.id) limit 1").split('|')
work_id, app_id, employer, student = (int(x) for x in work)
other_student = int(sql("select user_id from review.students where user_id not in (%d, %d) limit 1" % (low_student, student)))

ADMIN = int(sql("select id from identity.users where role = 'admin' order by id limit 1"))
st_low, st_high, st_other = token(low_student, 'student'), token(high_student, 'student'), token(other_student, 'student')
em, st = token(employer, 'employer'), token(student, 'student')

print('1. Sinh viên chỉ xem đánh giá về mình')
s, b = call('GET', '/api/student/reviews', st_low)
expect('trang sinh viên trả 200', s == 200, s)
expect('không có mục chờ đánh giá', b['pending'] == [])
expect('không có mục đã viết', b['given'] == [])
expect('có đánh giá 3 sao về mình', any(r['id'] == low_id for r in b['received']['items']))
expect('mọi đánh giá là của nhà tuyển dụng', all(r['direction'] == 'to_student' for r in b['received']['items']))
expect('đánh giá đã công bố ngay', all(r['published'] for r in b['received']['items']))

print('2. Sinh viên không viết được đánh giá')
s, _ = call('POST', '/api/student/reviews', st_low,
            {'applicationId': app_id, 'pickId': None, 'rating': 5, 'criterion1': 5, 'criterion2': 5, 'comment': None})
expect('POST /api/student/reviews bị từ chối', s in (404, 405), s)

print('3. Trang công ty không còn đánh giá')
s, b = call('GET', '/api/companies/%d/reviews' % employer)
expect('trả 200 và rỗng', s == 200 and b['count'] == 0 and b['items'] == [], (s, b))

print('4. Báo cáo đánh giá')
s, b = report(st_high, high_id, 'Đánh giá này không đúng với sự thật.')
expect('đánh giá từ 4 sao không báo cáo được', s == 400 and b.get('code') == 'REPORT_NOT_ALLOWED', (s, b))
s, _ = report(st_low, low_id, 'ngắn')
expect('tường thuật dưới 10 ký tự bị chặn', s == 400, s)
try:
    s, b = report(st_low, low_id, 'Tôi đi làm đúng giờ cả tháng, có bảng chấm công kèm theo.',
                  [('chamcong.png', 'image/png', png(4, 4, (200, 30, 30)))])
    expect('đánh giá 3 sao báo cáo được kèm ảnh', s == 200 and b.get('reportState') == 'pending', (s, b))
    expect('báo cáo có 1 ảnh', s == 200 and b.get('reportImages') == 1)
    s, _ = report(st_low, low_id, 'Báo cáo lần thứ hai cho chắc chắn.')
    expect('không báo cáo hai lần', s == 409, s)
    s, _ = report(st_other, low_id, 'Không phải đánh giá về tôi nhưng vẫn báo.')
    expect('sinh viên khác không báo cáo được', s == 404, s)
    s, items = call('GET', '/api/admin/reviews?state=pending', token(ADMIN, 'admin'))
    expect('quản trị viên thấy báo cáo chờ xử lý', s == 200 and any(r['id'] == low_id for r in items), s)
    s, b = call('POST', '/api/admin/reviews/%d/keep' % low_id, token(ADMIN, 'admin'), {'reason': 'Đã xem minh chứng, giữ lại đánh giá.'})
    expect('quản trị viên giữ lại đánh giá', s == 200 and b.get('reportState') == 'kept', (s, b))
    s, _ = call('POST', '/api/admin/reviews/%d/keep' % low_id, token(ADMIN, 'admin'), {'reason': 'Xử lý lần hai.'})
    expect('báo cáo đã xử lý thì không xử lý lại', s == 400, s)
    s, b = call('GET', '/api/student/reviews', st_low)
    mine = [r for r in b['received']['items'] if r['id'] == low_id]
    expect('sinh viên thấy kết quả "giữ lại"', mine and mine[0]['reportState'] == 'kept', mine)

    print('4b. Phản hồi dưới đánh giá')
    s, b = call('POST', '/api/student/reviews/%d/reply' % low_id, st_low, {'content': 'Em xin tiếp thu góp ý của anh chị.'})
    expect('sinh viên phản hồi được', s == 200 and b.get('reply'), (s, b))
    s, _ = call('POST', '/api/student/reviews/%d/reply' % low_id, st_low, {'content': 'Phản hồi lần thứ hai.'})
    expect('chỉ phản hồi một lần', s == 409, s)
    s, _ = call('POST', '/api/employer/reviews/%d/reply' % low_id, token(employer, 'employer'), {'content': 'Nhà tuyển dụng phản hồi.'})
    expect('nhà tuyển dụng không còn API phản hồi', s in (404, 405), s)
finally:
    keys = sql('select coalesce(report_images, \'\') from review.reviews where id = %d' % low_id)
    sql('update review.reviews set report_reason = null, reported_at = null, report_images = null, report_kept_at = null, '
        'report_note = null, reply = null, replied_at = null where id = %d' % low_id)
    sql("delete from notification.notifications where type in ('review_reported', 'review_report_kept', 'review_reply') "
        "and created_at > now() - interval '10 minutes'")
    for k in filter(None, keys.split(',')):
        try:
            os.remove(os.path.join(UPLOADS, k))
        except OSError:
            pass

print('5. Nhà tuyển dụng đánh giá, sinh viên thấy ngay')
s, b = call('GET', '/api/employer/reviews', em)
expect('nhà tuyển dụng không có đánh giá về doanh nghiệp', b['received']['count'] == 0)
expect('có ứng viên chờ đánh giá', any(p['id'] == app_id for p in b['pending']))
try:
    s, b = call('POST', '/api/employer/reviews/confirm', em, {'applicationId': app_id, 'pickId': None})
    expect('xác nhận làm xong', s == 200 and b['ready'], (s, b))
    s, b = call('POST', '/api/employer/reviews', em, {'applicationId': app_id, 'pickId': None, 'rating': 2, 'criterion1': 2,
                                                      'criterion2': 2, 'comment': 'Đi làm trễ nhiều lần, không báo trước cho quản lý ca.'})
    expect('chấm 2 sao thiếu ảnh bị chặn', s == 400 and b.get('code') == 'EVIDENCE_REQUIRED', (s, b))
    s, b = call('POST', '/api/employer/reviews', em, {'applicationId': app_id, 'pickId': None, 'rating': 4, 'criterion1': 4,
                                                      'criterion2': 5, 'comment': 'Nhanh nhẹn, thân thiện.'})
    expect('đánh giá 4 sao, công bố ngay', s == 201 and b['published'], (s, b))
    new_id = b.get('id') if s == 201 else None
    s, b = call('GET', '/api/student/reviews', st)
    expect('sinh viên thấy ngay đánh giá mới', any(x['id'] == new_id for x in b['received']['items']))
    n = sql("select count(*) from notification.notifications where user_id = %d and type = 'review_received' "
            "and created_at > now() - interval '5 minutes' and body like '%%4/5 sao%%'" % student)
    expect('sinh viên nhận thông báo kèm số sao', n == '1', n)
finally:
    sql("delete from review.reviews where work_id = %d" % work_id)
    sql('update review.works set employer_done_at = null where id = %d' % work_id)
    sql("delete from notification.notifications where user_id = %d and type in ('review_received', 'work_confirmed') "
        "and created_at > now() - interval '10 minutes'" % student)

print('\nKết quả: %s' % ('mọi mục đều đúng' if fails == 0 else '%d mục sai' % fails))
