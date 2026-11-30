"""Kiểm thử luồng báo xấu tin tuyển dụng qua API Gateway.

Tạo một tin thử, cho hai sinh viên báo xấu, quản trị viên bỏ qua một báo rồi gỡ tin.
Chạy: python kiem_thu_bao_xau.py <sinh viên 1> <sinh viên 2> <nhà tuyển dụng> <quản trị viên>
Script ghi dữ liệu thật vào database (một tin thử bị gỡ và vài thông báo), chỉ chạy trên database thử.
"""
import sys
import time

from datetime import date, timedelta

from kiem_thu_doc import call, check, token

# Tin hiển thị tối đa 90 ngày, tin miễn phí tối đa 7 ngày: hạn nộp tính từ hôm nay
HAN_NOP = (date.today() + timedelta(days=5)).isoformat()

fails = 0


def t(*a, **k):
    global fails
    ok, v = check(*a, **k)
    if not ok:
        fails += 1
    return v


def wait_for(label, fn, seconds=15):
    global fails
    start = time.time()
    while time.time() - start < seconds:
        v = fn()
        if v:
            print('OK  %-52s sau %.1f giây  %s' % (label, time.time() - start, str(v)[:80]))
            return v
        time.sleep(0.5)
    print('SAI %-52s không thấy sau %d giây' % (label, seconds))
    fails += 1
    return None


def newest(tok, kind):
    return [n['title'] for n in call('GET', '/api/notifications', tok)[1] if n['type'] == kind][:1]


s1, s2, employer, admin = (int(x) for x in sys.argv[1:5])
st1, st2, em, ad = token(s1, 'student'), token(s2, 'student'), token(employer, 'employer'), token(admin, 'admin')

print('== Chuẩn bị: đăng một tin thử và duyệt')
category = call('GET', '/api/categories')[1][0]['id']
job = t('đăng tin thử', 'POST', '/api/employer/jobs', em, {
    'title': 'Tin thử để kiểm tra báo xấu', 'categoryId': category, 'city': 'Hà Nội', 'address': 'Số 1 đường thử',
    'latitude': None, 'longitude': None, 'salaryMin': 20000, 'salaryMax': 25000, 'salaryUnit': 'hour', 'hoursPerShift': 4, 'daysMin': 3, 'daysMax': 5,
    'employmentType': 'part_time', 'shifts': ['morning'], 'slots': 1, 'deadline': HAN_NOP,
    'description': 'Tin thử, sẽ bị gỡ ngay.', 'requirements': '', 'benefits': ''}, expect=201)
jid = job['id']
t('duyệt tin thử', 'POST', '/api/admin/jobs/%d/approve' % jid, ad)

print('== Sinh viên báo xấu')
t('chưa báo: trạng thái', 'GET', '/api/student/jobs/%d/report' % jid, st1)
t('lý do quá ngắn bị từ chối', 'POST', '/api/student/jobs/%d/report' % jid, st1, {'reason': 'ngắn'}, expect=400)
t('sinh viên 1 báo xấu', 'POST', '/api/student/jobs/%d/report' % jid, st1,
  {'reason': 'Yêu cầu đóng 200.000 đồng phí giữ chỗ trước khi nhận việc.'}, expect=201)
t('báo lần hai bị chặn', 'POST', '/api/student/jobs/%d/report' % jid, st1,
  {'reason': 'Báo thêm lần nữa cho chắc chắn.'}, expect=409)
t('sinh viên 2 báo xấu', 'POST', '/api/student/jobs/%d/report' % jid, st2,
  {'reason': 'Sắp xếp công việc không đúng theo nội dung tin đăng.'}, expect=201)
t('nhà tuyển dụng không báo được', 'POST', '/api/student/jobs/%d/report' % jid, em,
  {'reason': 'Nhà tuyển dụng thử gọi API của sinh viên.'}, expect=403)
wait_for('quản trị viên nhận thông báo bị báo xấu', lambda: newest(ad, 'job_reported'))

print('== Quản trị viên xử lý')
pending = t('danh sách chờ xem xét', 'GET', '/api/admin/reports?status=pending', ad)
mine = [r for r in pending if r['job']['id'] == jid]
print('    tin thử có %d báo xấu đang chờ, mỗi dòng ghi %s lượt' % (len(mine), {r['reportsOnJob'] for r in mine}))
if len(mine) != 2:
    fails += 1
second = [r for r in mine if r['reason'].startswith('Sắp xếp')][0]
first = [r for r in mine if r is not second][0]
t('bỏ qua báo xấu của sinh viên 2', 'POST', '/api/admin/reports/%d/dismiss' % second['id'], ad, {'note': 'Chưa đủ căn cứ'})
wait_for('sinh viên 2 nhận thông báo đã xem xét', lambda: newest(st2, 'report_dismissed'))
t('tin vẫn hiển thị sau khi bỏ qua', 'GET', '/api/jobs/%d' % jid)
t('gỡ tin theo báo xấu của sinh viên 1', 'POST', '/api/admin/reports/%d/remove-job' % first['id'], ad,
  {'note': 'Tin yêu cầu ứng viên đóng phí giữ chỗ.'})
t('tin không còn xem công khai được', 'GET', '/api/jobs/%d' % jid, expect=404)
t('xử lý lại báo xấu đã đóng bị chặn', 'POST', '/api/admin/reports/%d/dismiss' % first['id'], ad, expect=400)
wait_for('sinh viên 1 nhận thông báo đã xử lý', lambda: newest(st1, 'report_resolved'))
wait_for('nhà tuyển dụng nhận thông báo tin bị gỡ', lambda: newest(em, 'job_removed'))
resolved = t('danh sách đã gỡ tin', 'GET', '/api/admin/reports?status=resolved', ad)
dismissed = t('danh sách đã bỏ qua', 'GET', '/api/admin/reports?status=dismissed', ad)
print('    đã gỡ: %d, đã bỏ qua: %d' % (len([r for r in resolved if r['job']['id'] == jid]),
                                       len([r for r in dismissed if r['job']['id'] == jid])))

print('\nSố kiểm tra sai: %d' % fails)
