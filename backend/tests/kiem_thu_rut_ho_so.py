"""Kiểm thử sinh viên rút hồ sơ ứng tuyển, qua API Gateway.

Chạy: python kiem_thu_rut_ho_so.py <sinh viên> <sinh viên khác>
Sinh viên đầu phải đủ hồ sơ để ứng tuyển và nên có CV (để thử xóa bản chụp CV khi rút).
Script tự chọn một tin đang tuyển mà sinh viên chưa ứng tuyển, ứng tuyển, rút, nộp lại, rồi xóa hết dữ liệu thử
(đơn ứng tuyển và thông báo sinh ra) bằng psql. Dùng tài khoản mẫu @viecsv.test thì không phát sinh email thật.
"""
import os
import subprocess
import sys
import time

from db_dich_vu import database_cua
from kiem_thu_doc import call, check, token

PSQL = r'Z:\AppLaptop\PostgreSQL\bin\psql.exe'
UPLOADS = r'Z:\DoAnTotNghiep\backend\uploads'
fails = 0


def t(*a, **k):
    global fails
    ok, v = check(*a, **k)
    if not ok:
        fails += 1
    return v


def expect(label, cond, detail=''):
    global fails
    print('%s %-62s %s' % ('OK ' if cond else 'SAI', label, str(detail)[:90]))
    if not cond:
        fails += 1


def sql(statement):
    env = dict(os.environ, PGCLIENTENCODING='UTF8')
    for line in open(r'Z:\DoAnTotNghiep\backend\local.properties', encoding='utf-8'):
        if line.startswith('spring.datasource.password='):
            env['PGPASSWORD'] = line.split('=', 1)[1].strip()
    r = subprocess.run([PSQL, '-U', 'postgres', '-d', database_cua(statement), '-t', '-A', '-c', statement],
                       env=env, capture_output=True, text=True, encoding='utf-8')
    return r.stdout.strip()


def mine(app_id):
    return [a for a in call('GET', '/api/student/applications', st)[1] if a['id'] == app_id][0]


def wait_note(label, tok, kind, link, seconds=15):
    global fails
    start = time.time()
    while time.time() - start < seconds:
        hit = [n for n in call('GET', '/api/notifications?limit=30', tok)[1] if n['type'] == kind and n['link'] == link]
        if hit:
            print('OK  %-62s sau %.1f giây  %s' % (label, time.time() - start, hit[0]['body'][:70]))
            return hit[0]
        time.sleep(0.5)
    print('SAI %-62s không thấy sau %d giây' % (label, seconds))
    fails += 1
    return None


student, other_student = (int(x) for x in sys.argv[1:3])
st, st2 = token(student, 'student'), token(other_student, 'student')
started = sql('select now()')

print('== Chọn tin và ứng tuyển')
applied = {a['job']['id'] for a in call('GET', '/api/student/applications', st)[1]}
app, job = None, None
for j in call('GET', '/api/jobs', None)[1]:
    if j['id'] in applied:
        continue
    status, v = call('POST', '/api/student/applications', st, {'jobId': j['id'], 'message': 'Kiểm thử rút hồ sơ'})
    if status == 201:
        app, job = v, j
        break
if not app:
    sys.exit('Không tìm được tin nào để ứng tuyển thử.')
print('    tin %d "%s", đơn %d' % (job['id'], job['title'], app['id']))
employer = int(sql('select company_id from recruitment.jobs where id = %d' % job['id']))
em = token(employer, 'employer')
link = '/employer/jobs/%d/applicants' % job['id']
expect('đơn mới rút được (withdrawable)', app['withdrawable'] is True)
cv_key = sql('select coalesce(cv_file_key, \'\') from recruitment.applications where id = %d' % app['id'])
if cv_key:
    expect('có bản chụp CV trên đĩa', os.path.exists(os.path.join(UPLOADS, cv_key)), cv_key)

print('== Kiểm tra trước khi rút')
t('rút mà không có lý do', 'POST', '/api/student/applications/%d/cancel' % app['id'], st, {}, expect=400)
t('rút với lý do để trống', 'POST', '/api/student/applications/%d/cancel' % app['id'], st, {'reason': '   '}, expect=400)
t('lý do quá 200 ký tự', 'POST', '/api/student/applications/%d/cancel' % app['id'], st, {'reason': 'x' * 201}, expect=400)
t('sinh viên khác rút đơn này', 'POST', '/api/student/applications/%d/cancel' % app['id'], st2,
  {'reason': 'Tôi nộp nhầm tin'}, expect=404)
t('nhà tuyển dụng gọi API rút', 'POST', '/api/student/applications/%d/cancel' % app['id'], em,
  {'reason': 'Tôi nộp nhầm tin'}, expect=403)
# Nhà tuyển dụng gắn "đã xem xét": hồ sơ vẫn chờ nên vẫn rút được
t('nhà tuyển dụng gắn đã xem xét', 'POST', '/api/employer/applications/%d/stage' % app['id'], em, {'stage': 'reviewed'})

print('== Rút hồ sơ')
reason = 'Tôi đã nhận được việc khác'
v = t('rút hồ sơ', 'POST', '/api/student/applications/%d/cancel' % app['id'], st, {'reason': reason})
expect('trạng thái thành cancelled', v.get('status') == 'cancelled', v.get('status'))
expect('ghi lý do', v.get('cancelReason') == reason, v.get('cancelReason'))
expect('ghi lúc rút', bool(v.get('cancelledAt')), v.get('cancelledAt'))
expect('không còn rút được', v.get('withdrawable') is False)
expect('danh sách của sinh viên đúng như trên', mine(app['id'])['status'] == 'cancelled')
if cv_key:
    expect('bản chụp CV bị xóa khỏi đĩa', not os.path.exists(os.path.join(UPLOADS, cv_key)))
    expect('khóa CV trong database bị bỏ',
           sql('select cv_file_key is null from recruitment.applications where id = %d' % app['id']) == 't')
note = wait_note('nhà tuyển dụng nhận thông báo kèm lý do', em, 'application_withdrawn', link)
if note:
    expect('thông báo có lý do', reason in note['body'], note['body'])
listed = call('GET', '/api/employer/jobs/%d/applications' % job['id'], em)[1]['applicants']
expect('đơn đã rút không còn trong danh sách ứng viên', all(a['id'] != app['id'] for a in listed))
t('rút lại lần nữa', 'POST', '/api/student/applications/%d/cancel' % app['id'], st, {'reason': reason}, expect=400)
t('sinh viên không nhắn tin qua đơn đã rút', 'POST', '/api/chat/conversations', st, {'applicationId': app['id']}, expect=403)

print('== Nộp lại')
again = t('ứng tuyển lại tin đó', 'POST', '/api/student/applications', st, {'jobId': job['id']}, expect=201)
expect('đơn nộp lại không rút được', again.get('withdrawable') is False)
expect('danh sách cũng ghi không rút được', mine(again['id'])['withdrawable'] is False)
v = t('rút đơn nộp lại', 'POST', '/api/student/applications/%d/cancel' % again['id'], st,
      {'reason': 'Tôi nộp nhầm tin'}, expect=400)
expect('mã lỗi WITHDRAW_LIMIT', isinstance(v, dict) and v.get('code') == 'WITHDRAW_LIMIT', v)
t('ứng tuyển lần ba', 'POST', '/api/student/applications', st, {'jobId': job['id']}, expect=409)

print('== Đơn đã có kết quả')
done = sql("select id from recruitment.applications where student_id = %d and status in ('accepted', 'rejected') limit 1"
           % student)
if done:
    t('rút đơn đã có kết quả', 'POST', '/api/student/applications/%s/cancel' % done, st, {'reason': reason}, expect=400)
else:
    print('    (sinh viên chưa có đơn nào có kết quả, bỏ qua)')

print('== Dọn dữ liệu thử')
sql('delete from recruitment.applications where job_id = %d and student_id = %d and created_at >= \'%s\''
    % (job['id'], student, started))
sql("delete from notification.notifications where user_id = %d and link = '%s' and created_at >= '%s'"
    % (employer, link, started))
left = sql('select count(*) from recruitment.applications where job_id = %d and student_id = %d and created_at >= \'%s\''
           % (job['id'], student, started))
expect('đã xóa đơn thử', left == '0', left)

print('\n%s' % ('Tất cả đều đúng' if fails == 0 else '%d mục SAI' % fails))
sys.exit(1 if fails else 0)
