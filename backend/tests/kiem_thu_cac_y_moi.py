"""Kiểm thử các thay đổi theo góp ý của cô (12/11/2026), qua API Gateway:

1. Ý 4, đánh giá hai chiều: sinh viên đánh giá nhà tuyển dụng, chấm 1-2 sao bắt buộc ảnh (cả hai bên),
   trang công ty hiện đánh giá không ghi tên sinh viên, nhà tuyển dụng phản hồi và báo cáo.
2. Ý 6, đánh giá dịch vụ: gửi, chặn trùng, chặn thiếu lý do khi chấm thấp, quản trị viên xem điểm.
3. Ý 5, phí theo ngày và dung lượng ảnh: bảng giá, ảnh đính kèm, phí tính đúng công thức.
4. Ý 3, ngành học phù hợp: tin ghi ngành học thì gợi ý "Đúng chuyên ngành bạn học", tìm theo từ khóa thấy tin.

Dùng dữ liệu mẫu (backend/init-scripts/du-lieu-mau), tự xóa dữ liệu thử khi xong.
Chạy: python kiem_thu_cac_y_moi.py
"""
import json
import math
import os
import struct
import subprocess
import urllib.error
import urllib.request
import uuid
import zlib
from datetime import date, timedelta

from db_dich_vu import database_cua
from kiem_thu_doc import GATEWAY, call, token

PSQL = r'Z:\AppLaptop\PostgreSQL\bin\psql.exe'
RECRUITMENT = 'http://localhost:8082'
fails = 0


def png(width, height, rgb, pad=0):
    """Một ảnh PNG một màu, thêm pad byte rác phía sau để thử ảnh dung lượng lớn (kiểm tra chỉ đọc các byte đầu)."""
    def chunk(kind, data):
        body = kind + data
        return struct.pack('>I', len(data)) + body + struct.pack('>I', zlib.crc32(body) & 0xffffffff)
    row = b'\x00' + bytes(rgb) * width
    data = (b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', width, height, 8, 2, 0, 0, 0))
            + chunk(b'IDAT', zlib.compress(row * height)) + chunk(b'IEND', b''))
    return data + b'\0' * pad


def sql(statement):
    env = dict(os.environ, PGCLIENTENCODING='UTF8')
    for line in open(r'Z:\DoAnTotNghiep\backend\local.properties', encoding='utf-8'):
        if line.startswith('spring.datasource.password='):
            env['PGPASSWORD'] = line.split('=', 1)[1].strip()
    r = subprocess.run([PSQL, '-U', 'postgres', '-d', database_cua(statement), '-t', '-A', '-c', statement],
                       env=env, capture_output=True, text=True, encoding='utf-8')
    return r.stdout.strip()


def expect(label, cond, detail=''):
    global fails
    print('%s %-66s %s' % ('OK ' if cond else 'SAI', label, str(detail)[:90]))
    if not cond:
        fails += 1


def multipart(path, tok, parts, base=GATEWAY):
    """parts: danh sách (tên trường, tên file hoặc None, kiểu nội dung, nội dung bytes)."""
    boundary = uuid.uuid4().hex.encode()
    body = b''
    for name, filename, ctype, content in parts:
        head = b'--' + boundary + b'\r\nContent-Disposition: form-data; name="' + name.encode() + b'"'
        if filename:
            head += b'; filename="' + filename.encode() + b'"'
        head += b'\r\nContent-Type: ' + ctype.encode() + b'\r\n\r\n'
        body += head + content + b'\r\n'
    body += b'--' + boundary + b'--\r\n'
    req = urllib.request.Request(base + path, method='POST', data=body,
                                 headers={'Authorization': 'Bearer ' + tok,
                                          'Content-Type': 'multipart/form-data; boundary=' + boundary.decode()})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return r.status, json.loads(r.read() or b'{}')
    except urllib.error.HTTPError as e:
        raw = e.read().decode('utf-8', 'replace')
        try:
            return e.code, json.loads(raw)
        except ValueError:
            return e.code, raw[:120]


def review_form(path, tok, body, images=()):
    parts = [('review', None, 'application/json', json.dumps(body).encode())]
    parts += [('images', n, 'image/png', c) for n, c in images]
    return multipart(path, tok, parts)


ADMIN = int(sql("select id from identity.users where role = 'admin' order by id limit 1"))
ad = token(ADMIN, 'admin')
PIC = png(4, 4, (200, 30, 30))

# ---------------------------------------------------------------- 1. Đánh giá hai chiều
print('1. Sinh viên đánh giá nhà tuyển dụng (ý 4)')
COMPANY, STUDENT_A, STUDENT_B = 1109, 1027, 1028
APP_A, APP_B = 10111, 10117
sql("delete from review.reviews where work_id in (1027, 1028) and direction = 'to_employer'")
# Hai bên cùng đã bấm "Đã làm xong" hôm nay (luồng từ 13/11/2026), chạy xong trả mốc như cũ
OLD_DONE = sql("select string_agg(id || '|' || coalesce(employer_done_at::text, '') || '|' || coalesce(student_done_at::text, ''), ';') "
               "from review.works where id in (1027, 1028)")
sql("update review.works set employer_done_at = now(), student_done_at = now() where id in (1027, 1028)")
sa, sb, em = token(STUDENT_A, 'student'), token(STUDENT_B, 'student'), token(COMPANY, 'employer')
s, b = call('GET', '/api/student/reviews', sa)
pend = [p for p in b['pending'] if p['id'] == APP_A]
expect('sinh viên thấy lần làm việc chờ đánh giá nhà tuyển dụng', s == 200 and pend and pend[0]['ready'], (s, pend))

body = lambda app, rating, comment: {'applicationId': app, 'pickId': None, 'rating': rating, 'criterion1': rating,
                                    'criterion2': rating, 'comment': comment}
s, v = call('POST', '/api/student/reviews', sa, body(APP_A, 5, 'Trả lương đúng hẹn, quản lý thân thiện.'))
expect('đánh giá 5 sao gửi được, không cần ảnh', s == 201 and v.get('direction') == 'to_employer', (s, v))
review_a = v.get('id')
s, v = call('POST', '/api/student/reviews', sa, body(APP_A, 4, 'Gửi lần hai.'))
expect('mỗi lần làm việc đánh giá một lần', s == 409, s)

s, v = call('POST', '/api/student/reviews', sb, body(APP_B, 2, 'x' * 40))
expect('chấm 2 sao không kèm ảnh bị chặn (EVIDENCE_REQUIRED)', s == 400 and v.get('code') == 'EVIDENCE_REQUIRED', (s, v))
s, v = review_form('/api/student/reviews', sb, body(APP_B, 2, 'ngắn'), [('a.png', PIC)])
expect('chấm 2 sao nhận xét dưới 30 ký tự bị chặn (COMMENT_REQUIRED)', s == 400 and v.get('code') == 'COMMENT_REQUIRED', (s, v))
s, v = review_form('/api/student/reviews', sb, body(APP_B, 2, 'Lương trả chậm hai tuần so với hẹn, công việc không giống mô tả.'), [('a.png', PIC)])
expect('chấm 2 sao kèm ảnh và lý do gửi được', s == 201 and v.get('evidenceImages') == 1, (s, v))
review_b = v.get('id')
s, v = call('POST', '/api/student/reviews', token(1001, 'student'), body(APP_A, 5, None))
expect('sinh viên khác không đánh giá hộ được', s == 404, s)

print('1b. Trang công ty và phản hồi, báo cáo')
# Nhà tuyển dụng chưa đánh giá lại nên đánh giá của sinh viên còn ẩn. Lùi mốc cho hết hạn đánh giá để đánh giá hiện ra
s, b = call('GET', '/api/employer/reviews', em)
expect('đánh giá của sinh viên còn ẩn khi nhà tuyển dụng chưa đánh giá lại',
       all(r['id'] not in (review_a, review_b) for r in b['received']['items']))
sql("update review.works set employer_done_at = now() - interval '15 days', student_done_at = now() - interval '15 days' where id in (1027, 1028)")
s, c = call('GET', '/api/companies/%d/reviews' % COMPANY)
expect('trang công ty công khai có đánh giá', s == 200 and c['count'] >= 2, (s, c.get('count')))
expect('không hiện tên sinh viên viết', all(r['authorName'] is None for r in c['items']))
expect('đánh giá thấp đã công bố có ảnh minh chứng công khai', any(r['evidenceImages'] >= 1 for r in c['items']),
       [r['evidenceImages'] for r in c['items']])
s, b = call('GET', '/api/employer/reviews', em)
mine = {r['id']: r for r in b['received']['items']}
expect('nhà tuyển dụng thấy đánh giá về mình', review_a in mine and review_b in mine, s)
expect('nhà tuyển dụng thấy ảnh minh chứng của đánh giá thấp', mine.get(review_b, {}).get('evidenceImages') == 1)
s, v = call('POST', '/api/employer/reviews/%d/reply' % review_a, em, {'content': 'Cảm ơn bạn đã làm việc cùng chúng tôi.'})
expect('nhà tuyển dụng phản hồi được', s == 200 and v.get('reply'), (s, v))
s, v = call('POST', '/api/employer/reviews/%d/reply' % review_a, em, {'content': 'Phản hồi lần hai.'})
expect('chỉ phản hồi một lần', s == 409, s)
s, v = multipart('/api/employer/reviews/%d/report' % review_a, em, [('reason', None, 'text/plain', 'Đánh giá này sai.'.encode())])
expect('đánh giá 5 sao không báo cáo được', s == 400 and v.get('code') == 'REPORT_NOT_ALLOWED', (s, v))
s, v = multipart('/api/employer/reviews/%d/report' % review_b, em,
                 [('reason', None, 'text/plain', 'Chúng tôi trả lương đúng hẹn, có sao kê ngân hàng kèm theo.'.encode()),
                  ('images', 'saoke.png', 'image/png', PIC)])
expect('đánh giá 2 sao báo cáo được kèm ảnh', s == 200 and v.get('reportState') == 'pending', (s, v))
s, items = call('GET', '/api/admin/reviews?state=pending', ad)
expect('quản trị viên thấy báo cáo của nhà tuyển dụng', s == 200 and any(r['id'] == review_b for r in items), s)
s, v = call('POST', '/api/admin/reviews/%d/keep' % review_b, ad, {'reason': 'Đã xem minh chứng.'})
expect('quản trị viên giữ lại đánh giá', s == 200 and v.get('reportState') == 'kept', (s, v))
sql("delete from review.reviews where id in (%s, %s)" % (review_a, review_b))
for part in OLD_DONE.split(';'):
    wid, e_done, s_done = part.split('|')
    sql("update review.works set employer_done_at = %s, student_done_at = %s where id = %s" % (
        "'%s'" % e_done if e_done else 'null', "'%s'" % s_done if s_done else 'null', wid))
sql("delete from notification.notifications where created_at > now() - interval '15 minutes' and type like 'review%'")

# ---------------------------------------------------------------- 2. Đánh giá dịch vụ
print('2. Đánh giá dịch vụ (ý 6)')
TEST_STUDENT, TEST_EMP = 1020, 1105
sql("delete from moderation.service_ratings where user_id in (%d, %d)" % (TEST_STUDENT, TEST_EMP))
st, emp = token(TEST_STUDENT, 'student'), token(TEST_EMP, 'employer')
s, v = call('POST', '/api/student/service-ratings', st, {'service': 'assistant', 'rating': 5, 'comment': None})
expect('sinh viên đánh giá trợ lý AI', s == 201 and v.get('service') == 'assistant', (s, v))
s, v = call('POST', '/api/student/service-ratings', st, {'service': 'assistant', 'rating': 4, 'comment': None})
expect('mỗi ngày đánh giá trợ lý một lần', s == 409, s)
s, v = call('POST', '/api/student/service-ratings', st, {'service': 'recommendation', 'rating': 2, 'comment': None})
expect('chấm 2 sao không nêu lý do bị chặn (COMMENT_REQUIRED)', s == 400 and v.get('code') == 'COMMENT_REQUIRED', (s, v))
s, v = call('POST', '/api/student/service-ratings', st, {'service': 'recommendation', 'rating': 2, 'comment': 'Gợi ý toàn việc ở xa chỗ tôi ở.'})
expect('chấm 2 sao kèm lý do gửi được', s == 201, (s, v))
s, v = call('POST', '/api/student/service-ratings', st, {'service': 'job_fee', 'refKey': 'p1', 'rating': 5, 'comment': None})
expect('sinh viên không đánh giá được dịch vụ của nhà tuyển dụng', s == 400, s)
s, v = call('POST', '/api/employer/service-ratings', emp, {'service': 'job_fee', 'rating': 5, 'comment': None})
expect('dịch vụ trả phí thiếu mã giao dịch bị chặn', s == 400, s)
s, v = call('POST', '/api/employer/service-ratings', emp, {'service': 'job_fee', 'refKey': 'p9001', 'rating': 4, 'comment': 'Báo giá rõ ràng.'})
expect('nhà tuyển dụng đánh giá một giao dịch', s == 201 and v.get('refKey') == 'p9001', (s, v))
s, v = call('POST', '/api/employer/service-ratings', emp, {'service': 'job_fee', 'refKey': 'p9001', 'rating': 4, 'comment': None})
expect('mỗi giao dịch đánh giá một lần', s == 409, s)
s, v = call('POST', '/api/employer/service-ratings', emp, {'service': 'candidate_pass', 'refKey': 'p9002', 'rating': 5, 'comment': None})
expect('nhà tuyển dụng đánh giá gói mở khóa', s == 201, (s, v))
s, v = call('GET', '/api/employer/service-ratings/mine', emp)
expect('xem lại các đánh giá của mình', s == 200 and len(v) == 2, (s, v))
s, v = call('GET', '/api/admin/service-ratings', ad)
sums = {x['service']: x for x in v.get('summary', [])} if s == 200 else {}
expect('quản trị viên xem điểm từng dịch vụ', s == 200 and len(sums) == 4 and sums['assistant']['count'] >= 1, s)
expect('đếm đánh giá thấp', sums.get('recommendation', {}).get('low', 0) >= 1)
s, v2 = call('GET', '/api/admin/service-ratings?service=job_fee', ad)
expect('lọc theo dịch vụ', s == 200 and all(i['service'] == 'job_fee' for i in v2['items']) and v2['items'], s)
s, _ = call('GET', '/api/admin/service-ratings', st)
expect('sinh viên không vào được trang quản trị', s == 403, s)
sql("delete from moderation.service_ratings where user_id in (%d, %d)" % (TEST_STUDENT, TEST_EMP))

# ---------------------------------------------------------------- 3. Phí theo ngày và dung lượng ảnh
print('3. Phí đăng tin theo ngày và ảnh (ý 5)')
FEE_EMP = 1107
fe = token(FEE_EMP, 'employer')
s, p = call('GET', '/api/employer/pricing', fe)
tiers = {t['tier']: t['perDay'] for t in p.get('tiers', [])}
expect('bảng giá theo ngày', s == 200 and tiers == {'standard': 1000, 'featured': 1500, 'urgent': 2000}, (s, tiers))
rules = p.get('rules', {})
expect('quy tắc: tối đa 90 ngày, 5 ảnh, 1.000 đ mỗi 100 KB', rules.get('maxDays') == 90 and rules.get('maxImages') == 5
       and rules.get('imagePrice') == 1000 and rules.get('imageUnitBytes') == 100 * 1024, rules)

cats = call('GET', '/api/categories')[1]
major = sql("select major from identity.student_profiles where user_id = 1019")
job_body = lambda days, tier, majors: {
    'title': 'Tin thử phí theo ngày', 'categoryId': cats[0]['id'], 'city': 'Hà Nội', 'address': '12 Phố Thử Nghiệm',
    'salaryMin': 25000, 'salaryMax': 30000, 'salaryUnit': 'hour', 'hoursPerShift': 4, 'daysMin': 3, 'daysMax': 5, 'employmentType': 'part_time', 'tier': tier,
    'cvRequired': False, 'shifts': ['evening'], 'slots': 2, 'deadline': (date.today() + timedelta(days=days)).isoformat(),
    'description': 'Tin tạo để kiểm thử cách tính phí.', 'requirements': '', 'benefits': '', 'latitude': None,
    'longitude': None, 'targetMajors': majors}
job_id = None
try:
    s, j = call('POST', '/api/employer/jobs', fe, job_body(400, 'standard', None))
    expect('hạn nộp quá 90 ngày bị chặn', s == 400, (s, j))
    s, j = call('POST', '/api/employer/jobs', fe, job_body(9, 'featured', major))
    expect('đăng tin nổi bật hiển thị 10 ngày', s == 201, (s, j))
    job_id = j['id']
    days = 10
    expect('phí không ảnh = 1.500 đ × 10 ngày', j['price'] == 1500 * days, j.get('price'))

    s, v = multipart('/api/employer/jobs/%d/images' % job_id, fe, [('images', 'a.png', 'image/png', png(4, 4, (1, 2, 3), 3_500_000))])
    expect('thêm ảnh 3,5 MB qua Gateway', s == 200 and v.get('imageCount') in (1, 2), (s, v))
    count = v.get('imageCount', 0)
    s, e = call('GET', '/api/employer/jobs/%d' % job_id, fe)
    size_total = sum(e.get('imageSizes', []))
    units = sum(math.ceil(x / (100 * 1024)) for x in e.get('imageSizes', []))
    expected = max(2000, 1500 * days + units * 1000)
    expect('phí gồm tiền ngày và 1.000 đ cho mỗi 100 KB ảnh', e['job']['price'] == expected and units >= 1, (e['job']['price'], expected, size_total))
    expect('JobEdit trả dung lượng từng ảnh và ngành học', len(e['imageSizes']) == count and e['targetMajors'] == major, e.get('targetMajors'))
    s, img = call('GET', '/api/jobs/%d/images/0' % job_id, fe)
    # Ảnh là file nhị phân nên call() không parse được JSON, chỉ cần không phải lỗi 404
    expect('chủ tin xem được ảnh của tin chưa duyệt', s != 404, s)
    s, _ = call('GET', '/api/jobs/%d/images/0' % job_id)
    expect('người lạ không xem được ảnh tin chưa duyệt', s == 404, s)
    s, v = call('DELETE', '/api/employer/jobs/%d/images/0' % job_id, fe)
    expect('xóa một ảnh', s == 200 and v.get('imageCount') == count - 1, (s, v))
    for _ in range(6):
        s, v = multipart('/api/employer/jobs/%d/images' % job_id, fe, [('images', 'b.png', 'image/png', PIC)])
    expect('quá 5 ảnh bị chặn', s == 400, (s, v))
    s, v = multipart('/api/employer/jobs/%d/images' % job_id, fe, [('images', 'x.txt', 'text/plain', b'khong phai anh')])
    expect('file không phải ảnh bị chặn', s == 400, (s, v))

    # Phí tại payment-service lấy từ dịch vụ tuyển dụng
    r = urllib.request.urlopen(RECRUITMENT + '/internal/billing/jobs/%d' % job_id, timeout=20)
    bill = json.loads(r.read())
    s, e = call('GET', '/api/employer/jobs/%d' % job_id, fe)
    expect('dịch vụ thanh toán nhận đúng số tiền', bill['price'] == e['job']['price'] and bill['tier'] == 'featured', bill)

    # ---------------------------------------------------------------- 4. Ngành học phù hợp
    print('4. Ngành học phù hợp (ý 3)')
    sql("update recruitment.jobs set status = 'approved', paid_at = now() where id = %d" % job_id)
    s, rec = call('GET', '/api/student/recommendations?limit=30', token(1019, 'student'))
    mine = [r for r in rec.get('items', []) if r['job']['id'] == job_id] if s == 200 else []
    expect('sinh viên đúng ngành được gợi ý tin', bool(mine), (s, len(rec.get('items', [])) if s == 200 else rec))
    expect('lý do ghi "Đúng chuyên ngành bạn học"', bool(mine) and 'Đúng chuyên ngành bạn học' in mine[0]['reasons'],
           mine[0]['reasons'] if mine else None)
    s, found = call('GET', '/api/jobs?q=%s' % urllib.request.quote(major))
    expect('tìm theo ngành học thấy tin', s == 200 and any(j['id'] == job_id for j in found), s)
    s, cur = call('GET', '/api/employer/jobs/%d' % job_id, fe)
    count = len(cur['imageSizes'])
    s, d = call('GET', '/api/jobs/%d' % job_id)
    expect('trang chi tiết trả ngành học và số ảnh', s == 200 and d['targetMajors'] == [major] and d['imageCount'] == count, (s, d.get('targetMajors'), d.get('imageCount'), count))
    s, rec2 = call('GET', '/api/student/recommendations?limit=30', token(1001, 'student'))
    other = [r for r in rec2.get('items', []) if r['job']['id'] == job_id] if s == 200 else []
    expect('sinh viên khác ngành không có lý do đúng chuyên ngành',
           not other or 'Đúng chuyên ngành bạn học' not in other[0]['reasons'], other[0]['reasons'] if other else None)
finally:
    if job_id:
        sql("delete from recruitment.job_interactions where job_id = %d" % job_id)
        sql("delete from recruitment.jobs where id = %d" % job_id)
        sql("delete from recruitment.job_embeddings where job_id = %d" % job_id)
    sql("delete from notification.notifications where created_at > now() - interval '15 minutes' and type = 'job_pending'")

print('\nKết quả: %s' % ('mọi mục đều đúng' if fails == 0 else '%d mục sai' % fails))
