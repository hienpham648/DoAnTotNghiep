"""Kiểm thử mục Tìm ứng viên của nhà tuyển dụng qua API Gateway.

Chạy: python kiem_thu_tim_ung_vien.py <sinh viên A> <sinh viên B> <nhà tuyển dụng> <nhà tuyển dụng khác>
(hai sinh viên đã điền đủ hồ sơ, hai nhà tuyển dụng đã xác minh và có tin đang tuyển)
Thử: phân quyền, bật / tắt cho tìm thấy, bộ lọc, xếp theo mức phù hợp với tin, hồ sơ chi tiết và lượt xem,
CV, giới hạn 5 hồ sơ mỗi ngày, mời ứng tuyển, thông báo khi hồ sơ vừa đủ thông tin.
Chạy xong tự trả hồ sơ, lựa chọn bật / tắt, cài đặt email như cũ và xóa lượt xem, lời mời vừa tạo.
"""
import os
import subprocess
import sys
import time
from urllib.parse import quote as urllib_quote

from db_dich_vu import database_cua
from kiem_thu_doc import call, check, token

PSQL = r'Z:\AppLaptop\PostgreSQL\bin\psql.exe'
fails = 0


def t(*a, **k):
    global fails
    ok, v = check(*a, **k)
    if not ok:
        fails += 1
    return v


def expect(label, cond, detail=''):
    global fails
    print('%s %-62s %s' % ('OK ' if cond else 'SAI', label, str(detail)[:100]))
    if not cond:
        fails += 1


def psql(statement):
    env = dict(os.environ, PGCLIENTENCODING='UTF8')
    for line in open(r'Z:\DoAnTotNghiep\backend\local.properties', encoding='utf-8'):
        if line.startswith('spring.datasource.password='):
            env['PGPASSWORD'] = line.split('=', 1)[1].strip()
    return subprocess.run([PSQL, '-U', 'postgres', '-d', database_cua(statement), '-At', '-c', statement], env=env,
                          capture_output=True, text=True, encoding='utf-8').stdout.strip()


def redis(*args):
    return subprocess.run(['docker', 'exec', 'viecsv-redis', 'redis-cli', *args], capture_output=True, text=True).stdout.strip()


def ids(result):
    return [c['studentId'] for c in result['items']]


def wait(label, cond, seconds=15):
    """Chờ sự kiện Kafka tới recruitment-service (bản sao hồ sơ cập nhật sau khoảng một giây)."""
    start = time.time()
    while time.time() - start < seconds:
        if cond():
            expect(label, True, 'sau %.1f giây' % (time.time() - start))
            return
        time.sleep(0.5)
    expect(label, False, 'quá %d giây' % seconds)


a_id, b_id, employer, other = (int(x) for x in sys.argv[1:5])
sa, sb = token(a_id, 'student'), token(b_id, 'student')
em, em2 = token(employer, 'employer'), token(other, 'employer')
today = time.strftime('%Y-%m-%d')
view_key = 'viecsv:candidate-views:%d:%s' % (employer, today)
had_views = redis('EXISTS', view_key) == '1'
profile_a = call('GET', '/api/student/profile', sa)[1]
searchable = {sa: profile_a['searchable'], sb: call('GET', '/api/student/profile', sb)[1]['searchable']}
email_setting = call('GET', '/api/notifications/email-setting', sa)[1]['enabled']
call('PUT', '/api/notifications/email-setting', sa, {'enabled': False})  # không gửi email thật khi được mời
before_views = psql('select count(*) from recruitment.candidate_views where company_id in (%d, %d)' % (employer, other))

try:
    print('== Phân quyền')
    t('khách không dùng được', 'GET', '/api/employer/candidates', None, expect=401)
    t('sinh viên không dùng được', 'GET', '/api/employer/candidates', sa, expect=403)

    print('== Bật / tắt cho nhà tuyển dụng tìm thấy')
    for tok in (sa, sb):
        call('PUT', '/api/student/profile/searchable', tok, {'searchable': True})
    wait('hai sinh viên đều hiện trong danh sách',
         lambda: {a_id, b_id} <= set(ids(call('GET', '/api/employer/candidates?page=1&size=100', em)[1])))
    p = t('sinh viên tắt', 'PUT', '/api/student/profile/searchable', sa, {'searchable': False})
    expect('hồ sơ ghi đã tắt', p['searchable'] is False)
    wait('tắt rồi thì không còn trong danh sách',
         lambda: a_id not in ids(call('GET', '/api/employer/candidates?page=1&size=100', em)[1]))
    t('tắt rồi thì không mở được hồ sơ', 'GET', '/api/employer/candidates/%d' % a_id, em, expect=404)
    t('sinh viên bật lại', 'PUT', '/api/student/profile/searchable', sa, {'searchable': True})
    wait('bật lại thì hiện lại', lambda: a_id in ids(call('GET', '/api/employer/candidates?page=1&size=100', em)[1]))

    print('== Bộ lọc, phân trang')
    pa = call('GET', '/api/student/profile', sa)[1]
    pb = call('GET', '/api/student/profile', sb)[1]
    r = call('GET', '/api/employer/candidates?page=1&size=1', em)[1]
    expect('một trang 1 dòng, tổng đúng', len(r['items']) == 1 and r['total'] >= 2, (len(r['items']), r['total']))
    first = r['items'][0]
    expect('thẻ không có số điện thoại, email', 'phone' not in first and 'email' not in first)
    r = call('GET', '/api/employer/candidates?page=1&size=100&q=' + urllib_quote(pa['major']), em)[1]
    expect('lọc theo từ khóa (ngành học, không dấu cũng được)', a_id in ids(r), ids(r))
    def found(q):
        return a_id in ids(call('GET', '/api/employer/candidates?page=1&size=100&q=' + urllib_quote(q), em)[1])

    # Từ khóa so theo từ: khớp đầu một từ; gõ có dấu thì so có dấu, gõ không dấu thì so bỏ dấu.
    # Đặt tạm giới thiệu có chữ "cao", "lực" để thử (hồ sơ được trả lại cuối bài)
    profile_body = {k: pa[k] for k in ('fullName', 'phone', 'dateOfBirth', 'school', 'major', 'studyYear', 'city', 'bio',
                                       'skills', 'availability')}
    call('PUT', '/api/student/profile', sa, dict(profile_body, bio='Chịu được áp lực cao, giao tiếp tốt'))
    wait('bản sao hồ sơ nhận giới thiệu mới', lambda: found('giao tiếp'))
    expect('gõ đầu từ cũng khớp ("gia" → "giao")', found('gia'))
    expect('gõ không dấu khớp chữ có dấu ("luc" → "lực")', found('luc'))
    expect('gõ có dấu thì so có dấu ("lúc" không khớp "lực")', not found('lúc'))
    expect('không khớp phần giữa từ ("ảo", "ao" không khớp "cao")', not found('ảo') and not found('ao'))
    expect('mọi từ phải khớp ("giao xyzq" không ra)', not found('giao xyzq'))
    r = call('GET', '/api/employer/candidates?page=1&size=100&city=' + urllib_quote(pa['city']), em)[1]
    expect('lọc theo thành phố', a_id in ids(r) and all(c['city'] == pa['city'] for c in r['items']), ids(r))
    r = call('GET', '/api/employer/candidates?page=1&size=100&hasCv=true', em)[1]
    expect('lọc có CV', all(c['hasCv'] for c in r['items']) and (b_id in ids(r)) == bool(pb['cvFileName']), ids(r))
    r = call('GET', '/api/employer/candidates?page=1&size=100&studyYear=%d' % pa['studyYear'], em)[1]
    expect('lọc theo năm học', a_id in ids(r) and all(c['studyYear'] == pa['studyYear'] for c in r['items']))
    t('ca không hợp lệ', 'GET', '/api/employer/candidates?shift=sang', em, expect=400)

    print('== Xếp theo mức phù hợp với tin')
    job_id = int(psql("select id from recruitment.jobs where company_id = %d and status = 'approved' and deadline >= current_date "
                      "order by id limit 1" % employer))
    other_job = int(psql("select id from recruitment.jobs where company_id = %d and status = 'approved' and deadline >= current_date "
                         "order by id limit 1" % other))
    r = t('chọn tin của mình', 'GET', '/api/employer/candidates?page=1&size=100&jobId=%d' % job_id, em)
    scores = [c['score'] for c in r['items']]
    # Xếp Sinh viên trước, rồi Đã tốt nghiệp, rồi Tự do, trong cùng nhóm mới xét điểm
    order = ['student', 'graduate', 'free']
    keys = [(order.index(c['profileKind']), -c['score']) for c in r['items']]
    expect('điểm 0–100, xếp theo loại hồ sơ rồi điểm cao trước', all(0 <= s <= 100 for s in scores) and keys == sorted(keys), scores)
    job_city = psql('select city from recruitment.jobs where id = %d' % job_id)
    same = [c for c in r['items'] if c['city'] == job_city]
    expect('ứng viên cùng thành phố có lý do "Ở …"', all(('Ở ' + job_city) in c['reasons'] for c in same), job_city)
    print('    AI (Gemini) so theo nghĩa: %s' % r['ai'])
    t('tin của công ty khác thì không chọn được', 'GET', '/api/employer/candidates?jobId=%d' % other_job, em, expect=404)

    print('== Hồ sơ chi tiết, lượt xem, CV')
    t('chưa mở hồ sơ thì chưa xem được CV', 'GET', '/api/employer/candidates/%d/cv' % b_id, em2, expect=403)
    # Bỏ lượt xem có sẵn (người dùng có thể vừa mở hồ sơ này trên web) để thử đúng "lần mở đầu tiên"
    psql('delete from recruitment.candidate_views where company_id = %d and student_id = %d' % (employer, a_id))
    redis('SREM', view_key, str(a_id))
    left = call('GET', '/api/employer/candidates?page=1&size=1', em)[1]['viewsLeft']
    seen = {n['id'] for n in call('GET', '/api/notifications?limit=30', sa)[1]}
    d = t('mở hồ sơ chi tiết', 'GET', '/api/employer/candidates/%d' % a_id, em)
    expect('có số điện thoại, email', d['phone'] == pa['phone'] and d['email'] == pa['email'], (d['phone'], d['email']))
    expect('tính một hồ sơ mới vào giới hạn trong ngày', d['viewsLeft'] == left - 1 or not had_views, (left, d['viewsLeft']))
    d2 = call('GET', '/api/employer/candidates/%d' % a_id, em)[1]
    expect('mở lại cùng hồ sơ không tính thêm', d2['viewsLeft'] == d['viewsLeft'], d2['viewsLeft'])
    v = call('GET', '/api/student/viewers', sa)[1]
    expect('sinh viên thấy lượt xem từ mục Tìm ứng viên',
           any(x['source'] == 'search' and x['companyId'] == employer and x['jobId'] is None for x in v))
    start = time.time()
    note = None
    while time.time() - start < 15 and not note:
        note = next((n for n in call('GET', '/api/notifications?limit=30', sa)[1]
                     if n['type'] == 'candidate_viewed' and n['id'] not in seen), None)
        time.sleep(0.5)
    expect('sinh viên nhận thông báo lần đầu được xem', note is not None, note and note['body'])
    if pa['cvFileName']:
        status, _ = call('GET', '/api/employer/candidates/%d/cv' % a_id, em)
        expect('mở được CV hiện tại', status == 200, status)
    else:
        t('sinh viên chưa có CV', 'GET', '/api/employer/candidates/%d/cv' % a_id, em, expect=404)

    print('== Giới hạn 5 hồ sơ mới mỗi ngày')
    key2 = 'viecsv:candidate-views:%d:%s' % (other, today)
    had_key2 = redis('EXISTS', key2) == '1'
    saved_key2 = redis('SMEMBERS', key2).split()
    redis('SADD', key2, *['gia%d' % i for i in range(5)])
    r = call('GET', '/api/employer/candidates/%d' % b_id, em2)
    expect('quá 5 hồ sơ thì báo 429', r[0] == 429 and r[1].get('code') == 'CANDIDATE_VIEW_LIMIT', r)
    redis('DEL', key2)
    if had_key2 and saved_key2:
        redis('SADD', key2, *saved_key2)

    print('== Mời ứng tuyển')
    t('chưa chọn tin', 'POST', '/api/employer/candidates/%d/invite' % a_id, em, {'jobId': None}, expect=400)
    t('tin của công ty khác', 'POST', '/api/employer/candidates/%d/invite' % a_id, em, {'jobId': other_job}, expect=404)
    applied = psql("select count(*) from recruitment.applications where job_id = %d and student_id = %d and status <> 'cancelled'"
                   % (job_id, a_id)) != '0'
    if applied:
        t('đã ứng tuyển tin này thì không mời', 'POST', '/api/employer/candidates/%d/invite' % a_id, em, {'jobId': job_id}, expect=409)
    else:
        seen = {n['id'] for n in call('GET', '/api/notifications?limit=30', sa)[1]}
        d = t('gửi lời mời', 'POST', '/api/employer/candidates/%d/invite' % a_id, em, {'jobId': job_id})
        expect('hồ sơ ghi đã mời tin này', any(i['jobId'] == job_id for i in d['invites']))
        r = call('POST', '/api/employer/candidates/%d/invite' % a_id, em, {'jobId': job_id})
        expect('mời lại cùng tin thì báo 409', r[0] == 409 and r[1].get('code') == 'ALREADY_INVITED', r)
        inv = call('GET', '/api/student/invites', sa)[1]
        expect('sinh viên thấy lời mời', any(i['jobId'] == job_id and i['open'] and not i['applied'] for i in inv))
        start = time.time()
        note = None
        while time.time() - start < 15 and not note:
            note = next((n for n in call('GET', '/api/notifications?limit=30', sa)[1]
                         if n['type'] == 'job_invited' and n['id'] not in seen), None)
            time.sleep(0.5)
        expect('sinh viên nhận thông báo mời ứng tuyển, mở đúng tin', note and note['link'] == '/jobs/%d' % job_id,
               note and note['title'])

    print('== Thông báo khi hồ sơ vừa đủ thông tin')
    body = {k: pa[k] for k in ('fullName', 'phone', 'dateOfBirth', 'school', 'major', 'studyYear', 'city', 'bio', 'skills',
                               'availability')}
    t('xóa thành phố (hồ sơ thiếu)', 'PUT', '/api/student/profile', sa, dict(body, city=None))
    wait('hồ sơ thiếu thì không hiện', lambda: a_id not in ids(call('GET', '/api/employer/candidates?page=1&size=100', em)[1]))
    seen = {n['id'] for n in call('GET', '/api/notifications?limit=30', sa)[1]}
    t('điền lại thành phố (hồ sơ đủ)', 'PUT', '/api/student/profile', sa, body)
    start = time.time()
    note = None
    while time.time() - start < 15 and not note:
        note = next((n for n in call('GET', '/api/notifications?limit=30', sa)[1]
                     if n['type'] == 'profile_discoverable' and n['id'] not in seen), None)
        time.sleep(0.5)
    expect('sinh viên được báo nhà tuyển dụng đã tìm thấy hồ sơ', note is not None, note and note['title'])
    seen = {n['id'] for n in call('GET', '/api/notifications?limit=30', sa)[1]}
    t('lưu lại hồ sơ đã đủ', 'PUT', '/api/student/profile', sa, body)
    time.sleep(3)
    expect('lưu lại hồ sơ đã đủ thì không báo nữa', not any(n['type'] == 'profile_discoverable' and n['id'] not in seen
                                                     for n in call('GET', '/api/notifications?limit=30', sa)[1]))
finally:
    call('PUT', '/api/student/profile', sa, {k: profile_a[k] for k in ('fullName', 'phone', 'dateOfBirth', 'school', 'major',
                                                                       'studyYear', 'city', 'bio', 'skills', 'availability')})
    for tok, value in searchable.items():
        call('PUT', '/api/student/profile/searchable', tok, {'searchable': value})
    call('PUT', '/api/notifications/email-setting', sa, {'enabled': email_setting})
    psql("delete from recruitment.candidate_invites where company_id = %d and student_id = %d and created_at > now() - interval '1 hour'"
         % (employer, a_id))
    if before_views == '0':
        psql('delete from recruitment.candidate_views where company_id in (%d, %d)' % (employer, other))
    if not had_views:
        redis('DEL', view_key)
    print('    Đã trả hồ sơ, lựa chọn bật / tắt, cài đặt email như cũ; xóa lời mời và lượt xem thử.')

print('\n%s' % ('TẤT CẢ ĐỀU ĐÚNG' if fails == 0 else '%d MỤC SAI' % fails))
sys.exit(1 if fails else 0)
