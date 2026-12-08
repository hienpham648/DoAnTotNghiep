"""Kiểm thử luồng đánh giá mới (13/11/2026): hai bên cùng bấm "Đã làm xong", bên kia quá 7 ngày thì tự tính,
sau đó 7 ngày để đánh giá, đánh giá ẩn tới khi cả hai cùng viết hoặc hết hạn.

Chạy: python kiem_thu_hai_ben_xac_nhan.py <mã lần làm việc trong review.works>
Lần làm việc phải là đơn ứng tuyển (kind = application) chưa có đánh giá nào. Script tạm đổi mốc thời gian bằng psql,
chạy xong xóa đánh giá và thông báo sinh ra, trả lần làm việc về như cũ. Dùng dữ liệu mẫu @viecsv.test (mật khẩu chung).
"""
import json
import os
import subprocess
import sys
import urllib.error
import urllib.request

from db_dich_vu import database_cua

GATEWAY = os.environ.get('VIECSV_GATEWAY', 'http://localhost:8080')
PSQL = r'Z:\AppLaptop\PostgreSQL\bin\psql.exe'
PASSWORD = 'tram0147x'
ok_all = True


def expect(label, cond, detail=''):
    global ok_all
    ok_all &= bool(cond)
    print('%-3s %-62s %s' % ('OK' if cond else 'SAI', label, str(detail)[:110]))


def db_password():
    here = os.path.dirname(os.path.abspath(__file__))
    for ln in open(os.path.join(here, '..', 'local.properties'), encoding='utf-8'):
        if ln.startswith('spring.datasource.password='):
            return ln.split('=', 1)[1].strip()


def sql(statement):
    env = dict(os.environ, PGPASSWORD=db_password(), PGCLIENTENCODING='UTF8')
    out = subprocess.run([PSQL, '-U', 'postgres', '-d', database_cua(statement), '-At', '-c', statement],
                         capture_output=True, text=True, encoding='utf-8', env=env)
    if out.returncode != 0:
        raise SystemExit(out.stderr)
    return out.stdout.strip()


def call(method, path, body=None, token=None):
    headers = {'Content-Type': 'application/json'}
    if token:
        headers['Authorization'] = 'Bearer ' + token
    req = urllib.request.Request(GATEWAY + path, json.dumps(body).encode() if body is not None else None, headers, method=method)
    try:
        with urllib.request.urlopen(req) as r:
            data = r.read()
            return r.status, json.loads(data) if data else None
    except urllib.error.HTTPError as e:
        data = e.read()
        try:
            return e.code, json.loads(data)
        except ValueError:
            return e.code, data.decode(errors='replace')


def login(user_id):
    email = sql('select email from identity.users where id = %d' % user_id)
    s, d = call('POST', '/api/auth/login', {'email': email, 'password': PASSWORD})
    return d['accessToken']


def item(token, role, source_id):
    s, d = call('GET', '/api/%s/reviews' % role, token=token)
    for it in d['pending']:
        if it['id'] == source_id:
            return it, d
    return None, d


work_id = int(sys.argv[1])
row = sql("select source_id, company_id, student_id, since, coalesce(employer_done_at::text, ''), "
          "coalesce(student_done_at::text, '') from review.works where id = %d and kind = 'application'" % work_id)
if not row:
    raise SystemExit('Không có lần làm việc này')
source, company, student, since0, emp0, stu0 = row.split('|')
source, company, student = int(source), int(company), int(student)
if sql('select count(*) from review.reviews where work_id = %d' % work_id) != '0':
    raise SystemExit('Lần làm việc đã có đánh giá, chọn lần khác')
ref = {'applicationId': source, 'pickId': None}
em, st = login(company), login(student)
review_body = dict(ref, criterion1=4, criterion2=4, comment='Làm việc ổn, đúng giờ.')

try:
    sql("update review.works set employer_done_at = null, student_done_at = null, since = now() - interval '3 days' where id = %d" % work_id)

    print('== Chưa ai bấm "Đã làm xong"')
    it, _ = item(st, 'student', source)
    expect('sinh viên thấy lần làm việc, chưa đánh giá được', it and not it['ready'] and not it['confirmed'], it)
    expect('chưa có hạn đánh giá', it and it['deadline'] is None, it and it['deadline'])
    s, d = call('POST', '/api/student/reviews', dict(review_body, rating=5), st)
    expect('sinh viên đánh giá bị chặn (WORK_NOT_CONFIRMED)', s == 403 and d.get('code') == 'WORK_NOT_CONFIRMED', (s, d))

    print('== Nhà tuyển dụng bấm trước')
    s, d = call('POST', '/api/employer/reviews/confirm', ref, em)
    expect('nhà tuyển dụng bấm được', s == 200 and d['confirmed'] and not d['ready'], (s, d))
    it, _ = item(st, 'student', source)
    expect('sinh viên thấy bên kia đã xác nhận, mình chưa', it and it['partnerConfirmed'] and not it['confirmed'], it)
    s, d = call('POST', '/api/employer/reviews', dict(review_body, rating=4), em)
    expect('nhà tuyển dụng chưa đánh giá được khi sinh viên chưa bấm', s == 403, (s, d))
    s, d = call('POST', '/api/employer/reviews/confirm', ref, em)
    expect('bấm lại không lỗi', s == 200, s)

    print('== Sinh viên bấm theo')
    s, d = call('POST', '/api/student/reviews/confirm', ref, st)
    expect('sinh viên bấm được, hai bên đánh giá được', s == 200 and d['ready'], (s, d))
    expect('hạn đánh giá khoảng 7 ngày', d.get('deadline') is not None, d.get('deadline'))

    print('== Đánh giá ẩn tới khi cả hai cùng viết')
    s, d = call('POST', '/api/employer/reviews', dict(review_body, rating=4), em)
    expect('nhà tuyển dụng đánh giá 4 sao', s in (200, 201), (s, d))
    emp_review = d['id']
    expect('chưa công bố', d['published'] is False, d['published'])
    s, d = call('GET', '/api/student/reviews', token=st)
    expect('sinh viên chưa thấy đánh giá về mình', all(r['id'] != emp_review for r in d['received']['items']))
    it = next(x for x in d['pending'] if x['id'] == source)
    expect('sinh viên biết bên kia đã đánh giá', it['partnerReviewed'] is True, it)
    s, d = call('GET', '/api/reviews/students/%d' % student, token=login(1101 if company != 1101 else 1102))
    expect('nhà tuyển dụng khác chưa thấy', all(r['id'] != emp_review for r in d['items']))
    s, d = call('POST', '/api/student/reviews', dict(review_body, rating=5, comment='Trả lương đúng hẹn.'), st)
    expect('sinh viên đánh giá 5 sao', s in (200, 201), (s, d))
    stu_review = d['id']
    s, d = call('GET', '/api/student/reviews', token=st)
    expect('cả hai đã viết: sinh viên thấy đánh giá về mình', any(r['id'] == emp_review for r in d['received']['items']))
    s, d = call('GET', '/api/companies/%d/reviews' % company)
    expect('trang công ty thấy đánh giá của sinh viên', any(r['id'] == stu_review for r in d['items']))

    print('== Bên kia không bấm: quá 7 ngày tự tính')
    sql('delete from review.reviews where work_id = %d' % work_id)
    sql("update review.works set employer_done_at = now() - interval '8 days', student_done_at = null where id = %d" % work_id)
    it, _ = item(st, 'student', source)
    expect('sinh viên chưa bấm nhưng đã quá 7 ngày: đánh giá được', it and it['ready'] and not it['confirmed'], it)

    print('== Một bên đánh giá, hết hạn thì vẫn hiện')
    s, d = call('POST', '/api/employer/reviews', dict(review_body, rating=4), em)
    one = d['id'] if s in (200, 201) else None
    expect('nhà tuyển dụng đánh giá được', one is not None, (s, d))
    sql("update review.works set employer_done_at = now() - interval '20 days' where id = %d" % work_id)
    s, d = call('GET', '/api/student/reviews', token=st)
    expect('hết hạn 7 ngày: đánh giá một bên đã hiện', any(r['id'] == one for r in d['received']['items']))
    s, d = call('POST', '/api/student/reviews', dict(review_body, rating=5), st)
    expect('hết hạn: sinh viên không đánh giá được nữa', s == 400 and d.get('code') == 'REVIEW_CLOSED', (s, d))
finally:
    sql('delete from review.reviews where work_id = %d' % work_id)
    sql("delete from notification.notifications where created_at > now() - interval '15 minutes' "
        "and type in ('work_confirmed', 'work_done', 'review_received', 'review_published') and user_id in (%d, %d)" % (company, student))
    sql("update review.works set since = '%s', employer_done_at = %s, student_done_at = %s where id = %d" % (
        since0, "'%s'" % emp0 if emp0 else 'null', "'%s'" % stu0 if stu0 else 'null', work_id))
    print('== Dọn dữ liệu thử: đã trả lần làm việc như cũ')

print()
print('Tất cả đều đúng' if ok_all else 'CÓ MỤC SAI')
