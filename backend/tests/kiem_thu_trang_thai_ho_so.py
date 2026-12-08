"""Kiểm thử trạng thái hồ sơ và lời mời phỏng vấn qua email (làm theo cách của TopCV), qua API Gateway.

Chạy: python kiem_thu_trang_thai_ho_so.py <nhà tuyển dụng> <nhà tuyển dụng khác> <sinh viên> <quản trị viên>
Nhà tuyển dụng đầu phải CÒN lượt đăng tin miễn phí (tin thử là tin thường, cần hiển thị ngay để ứng tuyển);
sinh viên phải đủ hồ sơ để ứng tuyển.

CHÚ Ý: script GỬI MỘT EMAIL THẬT (thư mời phỏng vấn) tới hộp thư của tài khoản sinh viên. Thư mời do nhà tuyển dụng
chủ động gửi nên không theo ô "Gửi email khi có việc quan trọng"; các email thông báo khác được tạm tắt trong lúc chạy.
Chạy xong tự xóa tin thử, đơn ứng tuyển và lần làm việc sinh ra (bằng psql).
"""
import os
import subprocess
import sys
import time

from datetime import date, timedelta

from db_dich_vu import database_cua
from kiem_thu_doc import call, check, token

# Tin hiển thị tối đa 90 ngày, tin miễn phí tối đa 7 ngày: hạn nộp tính từ hôm nay
HAN_NOP = (date.today() + timedelta(days=5)).isoformat()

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
    env = dict(os.environ, PGCLIENTENCODING='UTF8')
    for line in open(r'Z:\DoAnTotNghiep\backend\local.properties', encoding='utf-8'):
        if line.startswith('spring.datasource.password='):
            env['PGPASSWORD'] = line.split('=', 1)[1].strip()
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), '_tam.sql')
    with open(path, 'w', encoding='utf-8') as f:
        f.write("set client_encoding to 'UTF8';\n" + statement + ';\n')
    subprocess.run([PSQL, '-U', 'postgres', '-d', database_cua(statement), '-q', '-f', path], env=env, capture_output=True)
    os.remove(path)


def notes(tok):
    return call('GET', '/api/notifications?limit=30', tok)[1]


def wait_note(label, tok, kind, seen, seconds=15):
    global fails
    start = time.time()
    while time.time() - start < seconds:
        hit = [n for n in notes(tok) if n['type'] == kind and n['id'] not in seen]
        if hit:
            print('OK  %-62s sau %.1f giây  %s' % (label, time.time() - start, hit[0]['body'][:70]))
            return hit[0]
        time.sleep(0.5)
    print('SAI %-62s không thấy sau %d giây' % (label, seconds))
    fails += 1
    return None


def mine(app_id):
    return [a for a in call('GET', '/api/student/applications', st)[1] if a['id'] == app_id][0]


def applicant(job_id, app_id):
    return [a for a in call('GET', '/api/employer/jobs/%d/applications' % job_id, em)[1]['applicants'] if a['id'] == app_id][0]


employer, other_employer, student, admin = (int(x) for x in sys.argv[1:5])
em, em2, st, ad = token(employer, 'employer'), token(other_employer, 'employer'), token(student, 'student'), token(admin, 'admin')

settings = {tok: call('GET', '/api/notifications/email-setting', tok)[1]['enabled'] for tok in (em, st)}
for tok in (em, st):
    call('PUT', '/api/notifications/email-setting', tok, {'enabled': False})

job_id = app_id = None
try:
    print('== Chuẩn bị: đăng tin, duyệt, sinh viên ứng tuyển')
    category = call('GET', '/api/categories')[1][0]['id']
    job = t('đăng tin thử', 'POST', '/api/employer/jobs', em, {
        'title': 'Tin thu trang thai ho so', 'categoryId': category, 'city': 'Hà Nội', 'address': 'Số 1 đường thử',
        'latitude': None, 'longitude': None, 'salaryMin': 20000, 'salaryMax': 25000, 'salaryUnit': 'hour', 'hoursPerShift': 4, 'daysMin': 3, 'daysMax': 5,
        'employmentType': 'part_time', 'tier': 'standard', 'cvRequired': False, 'shifts': ['morning'], 'slots': 1,
        'deadline': HAN_NOP, 'description': 'Tin thử, sẽ bị xóa.', 'requirements': '', 'benefits': ''}, expect=201)
    job_id = job['id']
    approved = t('duyệt tin', 'POST', '/api/admin/jobs/%d/approve' % job_id, ad)
    if approved['status'] != 'approved':
        sys.exit('Tài khoản %d hết lượt miễn phí nên tin thử đang chờ thanh toán; không thử tiếp được.' % employer)
    app = t('sinh viên ứng tuyển', 'POST', '/api/student/applications', st, {'jobId': job_id, 'message': None}, expect=201)
    app_id = app['id']
    expect('mới nộp: chưa được xem, chưa có trạng thái', app['viewedAt'] is None and app['stage'] is None and app['interviewInvitedAt'] is None)

    print('== Nhà tuyển dụng xem hồ sơ: sinh viên được báo và thấy trong mục "Nhà tuyển dụng xem hồ sơ"')
    seen = {n['id'] for n in notes(st)}
    t('nhà tuyển dụng mở danh sách ứng viên', 'GET', '/api/employer/jobs/%d/applications' % job_id, em)
    wait_note('sinh viên nhận thông báo "đã xem hồ sơ"', st, 'application_viewed', seen)
    viewers = t('mục nhà tuyển dụng xem hồ sơ', 'GET', '/api/student/viewers', st)
    expect('có đúng công ty và tin vừa xem, kèm thời điểm', viewers and viewers[0]['jobId'] == job_id and viewers[0]['companyId'] == employer and viewers[0]['viewedAt'])
    t('nhà tuyển dụng không gọi được API của sinh viên', 'GET', '/api/student/viewers', em, expect=403)

    print('== Nhà tuyển dụng gắn trạng thái')
    spath = '/api/employer/applications/%d/stage' % app_id
    t('trạng thái không hợp lệ', 'POST', spath, em, {'stage': 'hired'}, expect=400)
    t('nhà tuyển dụng khác không gắn được', 'POST', spath, em2, {'stage': 'reviewed'}, expect=404)
    t('sinh viên không gọi được', 'POST', spath, st, {'stage': 'reviewed'}, expect=403)
    seen = {n['id'] for n in notes(st)}
    p = t('gắn "đã xem xét"', 'POST', spath, em, {'stage': 'reviewed'})
    expect('trạng thái đã lưu', p['stage'] == 'reviewed' and p['stageAt'])
    wait_note('sinh viên được báo hồ sơ đã được xem xét', st, 'application_stage', seen)
    expect('sinh viên thấy trạng thái trong đơn', mine(app_id)['stage'] == 'reviewed')
    seen = {n['id'] for n in notes(st)}
    t('gắn lại cùng trạng thái', 'POST', spath, em, {'stage': 'reviewed'})
    time.sleep(2)
    expect('gắn lại cùng trạng thái thì không báo thêm', not [n for n in notes(st) if n['type'] == 'application_stage' and n['id'] not in seen])
    t('gắn "đã phỏng vấn"', 'POST', spath, em, {'stage': 'interviewed'})
    expect('nhà tuyển dụng thấy trạng thái trong danh sách', applicant(job_id, app_id)['stage'] == 'interviewed')

    print('== Gửi email mời phỏng vấn (gửi một email thật tới sinh viên)')
    ipath = '/api/employer/applications/%d/interview-invite' % app_id
    good = {'subject': 'Mời phỏng vấn vị trí Tin thu trang thai ho so',
            'content': 'Chào bạn, mời bạn phỏng vấn lúc 9 giờ sáng thứ Bảy tại Số 1 đường thử. (Thư kiểm thử, bạn bỏ qua giúp.)'}
    t('tiêu đề quá ngắn', 'POST', ipath, em, dict(good, subject='Hi'), expect=400)
    t('nội dung quá ngắn', 'POST', ipath, em, dict(good, content='Mời bạn'), expect=400)
    t('nhà tuyển dụng khác không gửi được', 'POST', ipath, em2, good, expect=404)
    seen = {n['id'] for n in notes(st)}
    p = t('gửi lời mời', 'POST', ipath, em, good)
    expect('ghi thời điểm đã gửi lời mời', p['interviewInvitedAt'])
    n = wait_note('sinh viên được báo có lời mời trong email', st, 'interview_invited', seen)
    expect('thông báo nhắc kiểm tra hộp thư', n and 'email' in n['body'])
    expect('sinh viên thấy đã có lời mời trong đơn', mine(app_id)['interviewInvitedAt'])
    t('gửi lại ngay bị chặn (cách 10 phút)', 'POST', ipath, em, good, expect=429)

    print('== Tuyển dụng: trạng thái kết thúc, không đổi được nữa')
    seen = {n['id'] for n in notes(st)}
    t('tuyển dụng ứng viên', 'POST', '/api/employer/applications/%d/review' % app_id, em, {'decision': 'accepted', 'feedback': None})
    n = wait_note('sinh viên nhận thông báo được nhận', st, 'application_accepted', seen)
    expect('thông báo nhắc chú ý email, điện thoại, tin nhắn', n and 'email' in n['body'] and 'điện thoại' in n['body'])
    a = mine(app_id)
    expect('đơn được nhận có thông tin liên hệ nhà tuyển dụng', a['status'] == 'accepted' and a['contact'], a['contact'])
    t('đã có kết quả thì không gắn trạng thái được', 'POST', spath, em, {'stage': 'reviewed'}, expect=400)
    t('đã có kết quả thì không gửi lời mời được', 'POST', ipath, em, good, expect=400)
finally:
    for tok, enabled in settings.items():
        call('PUT', '/api/notifications/email-setting', tok, {'enabled': enabled})
    if app_id:
        sql("delete from review.works where kind = 'application' and source_id = %d" % app_id)
    if job_id:
        sql('delete from recruitment.jobs where id = %d' % job_id)
    print('    Đã trả cài đặt email như cũ, xóa tin thử và đơn ứng tuyển thử.')

print('\n%s' % ('TẤT CẢ ĐỀU ĐÚNG' if fails == 0 else '%d MỤC SAI' % fails))
sys.exit(1 if fails else 0)
