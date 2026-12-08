"""Kiểm thử quản trị viên gỡ thẳng một tin đang hiển thị qua API Gateway (moderation-service nhờ
recruitment-service gỡ tin, rồi đóng các báo xấu đang chờ của tin đó).

Chạy: python kiem_thu_go_tin.py <nhà tuyển dụng> <quản trị viên> <sinh viên> <sinh viên khác>
(Trước ngày 23/10/2026 script tên kiem_thu_go_tin_sua_tin_tim_viec.py, kiểm tra thêm việc sinh viên sửa
tin tìm việc; chức năng đó đã bỏ.)

Script ghi dữ liệu thật vào database (một tin tuyển dụng thử, vài thông báo, có thể có email thật gửi tới
các tài khoản dùng để thử) và tự xóa tin thử khi chạy xong. Tin tuyển dụng thử được đánh
dấu "đã thanh toán" thẳng trong database (bằng psql) để hiển thị mà không cần chuyển khoản.
"""
import os
import subprocess
import sys
import time

from db_dich_vu import database_cua
from kiem_thu_doc import call, check, token
from datetime import date as _date, timedelta as _td

# Hạn nộp tính từ hôm nay (tin hiển thị tối đa 90 ngày)
D1, D2, D3 = ((_date.today() + _td(days=n)).isoformat() for n in (30, 40, 50))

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
    print('%s %-62s %s' % ('OK ' if cond else 'SAI', label, str(detail)[:90]))
    if not cond:
        fails += 1


def sql(statement):
    env = dict(os.environ)
    for line in open(r'Z:\DoAnTotNghiep\backend\local.properties', encoding='utf-8'):
        if 'password' in line and '=' in line:
            env['PGPASSWORD'] = line.split('=', 1)[1].strip()
            break
    subprocess.run([PSQL, '-U', 'postgres', '-d', database_cua(statement), '-q', '-c', statement], env=env, check=True)


def wait_note(label, tok, kind, text, seconds=15):
    start = time.time()
    while time.time() - start < seconds:
        hit = [n for n in call('GET', '/api/notifications', tok)[1] if n['type'] == kind and text in n['body']]
        if hit:
            return expect(label, True, hit[0]['body'])
        time.sleep(0.5)
    expect(label, False, 'không thấy thông báo %s sau %d giây' % (kind, seconds))


employer, admin, student, other = (int(x) for x in sys.argv[1:5])
em, ad, st, st2 = token(employer, 'employer'), token(admin, 'admin'), token(student, 'student'), token(other, 'student')
category = call('GET', '/api/categories')[1][0]['id']
job_id = None

try:
    print('== Quản trị viên gỡ thẳng một tin đang hiển thị')
    TITLE = 'Nhân viên phát tờ rơi cuối tuần (tin kiểm thử)'
    job = t('nhà tuyển dụng đăng tin', 'POST', '/api/employer/jobs', em, {
        'title': TITLE, 'categoryId': category, 'city': 'Hà Nội', 'address': 'Số 1 đường thử',
        'latitude': None, 'longitude': None, 'salaryMin': 20000, 'salaryMax': 25000, 'salaryUnit': 'hour', 'hoursPerShift': 4, 'daysMin': 3, 'daysMax': 5,
        'employmentType': 'part_time', 'tier': 'standard', 'cvRequired': False, 'shifts': ['morning'], 'slots': 2,
        'deadline': D1, 'description': 'Phát tờ rơi tại các cổng trường vào thứ Bảy, Chủ nhật.', 'requirements': '', 'benefits': ''}, expect=201)
    job_id = job['id']
    t('chưa duyệt thì không gỡ được', 'POST', '/api/admin/jobs/%d/remove' % job_id, ad, {'reason': 'Tin vi phạm quy định'}, expect=400)
    r = t('quản trị viên duyệt', 'POST', '/api/admin/jobs/%d/approve' % job_id, ad)
    if r['status'] != 'approved':
        sql("update recruitment.jobs set status = 'approved', paid_at = now() where id = %d" % job_id)
    expect('tin đang hiển thị cho mọi người', call('GET', '/api/jobs/%d' % job_id)[0] == 200)
    t('sinh viên báo xấu tin', 'POST', '/api/student/jobs/%d/report' % job_id, st2, {'reason': 'Tin yêu cầu đóng tiền giữ chỗ trước khi làm.'}, expect=201)

    t('không nêu lý do thì không gỡ được', 'POST', '/api/admin/jobs/%d/remove' % job_id, ad, {'reason': ''}, expect=400)
    t('lý do quá ngắn', 'POST', '/api/admin/jobs/%d/remove' % job_id, ad, {'reason': 'xấu'}, expect=400)
    t('nhà tuyển dụng không gọi được', 'POST', '/api/admin/jobs/%d/remove' % job_id, em, {'reason': 'Tin vi phạm quy định'}, expect=403)
    t('sinh viên không gọi được', 'POST', '/api/admin/jobs/%d/remove' % job_id, st, {'reason': 'Tin vi phạm quy định'}, expect=403)
    t('tin không tồn tại', 'POST', '/api/admin/jobs/99999999/remove', ad, {'reason': 'Tin vi phạm quy định'}, expect=404)
    removed = t('quản trị viên gỡ tin', 'POST', '/api/admin/jobs/%d/remove' % job_id, ad, {'reason': 'Tin yêu cầu ứng viên đóng tiền giữ chỗ.'})
    expect('tin bị đóng hẳn kèm lý do', removed['status'] == 'closed' and 'giữ chỗ' in (removed.get('rejectReason') or ''), removed['status'])
    expect('không còn trong danh sách tìm việc', not [j for j in call('GET', '/api/jobs?q=%s' % 'ki%E1%BB%83m%20th%E1%BB%AD')[1] if j['id'] == job_id])
    t('gỡ lần hai thì báo lỗi', 'POST', '/api/admin/jobs/%d/remove' % job_id, ad, {'reason': 'Tin vi phạm quy định'}, expect=400)
    wait_note('nhà tuyển dụng nhận thông báo kèm lý do', em, 'job_removed', 'giữ chỗ')
    wait_note('sinh viên đã báo xấu được báo kết quả', st2, 'report_resolved', TITLE)
    pending = [x for x in call('GET', '/api/admin/reports?status=pending', ad)[1] if x['job']['id'] == job_id]
    expect('báo xấu đang chờ của tin đó đã được đóng', not pending, len(pending))
    mine = [j for j in call('GET', '/api/employer/jobs', em)[1] if j['job']['id'] == job_id]
    expect('nhà tuyển dụng thấy tin đã đóng', mine and mine[0]['job']['status'] == 'closed')
    status, v = call('PUT', '/api/employer/jobs/%d' % job_id, em, {'title': 'Sửa lại sau khi bị gỡ'})
    expect('tin bị gỡ không sửa được để gửi lại', status == 400, status)

finally:
    if job_id:
        sql('delete from moderation.job_reports where job_id = %d' % job_id)
        sql('delete from recruitment.jobs where id = %d' % job_id)
    print('    Đã xóa tin tuyển dụng thử và các báo xấu của nó.')

print('\n%s' % ('TẤT CẢ ĐỀU ĐÚNG' if fails == 0 else '%d MỤC SAI' % fails))
sys.exit(1 if fails else 0)
