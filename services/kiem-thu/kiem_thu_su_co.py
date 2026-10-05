"""Kiểm thử bản sao dữ liệu qua Kafka và khả năng chịu lỗi khi một dịch vụ ngừng."""
import subprocess
import sys
import time

from kiem_thu_doc import call, check, token

fails = 0


def t(*a, **k):
    global fails
    ok, v = check(*a, **k)
    if not ok:
        fails += 1
    return v


def wait_for(label, fn, seconds=20):
    global fails
    start = time.time()
    while time.time() - start < seconds:
        try:
            v = fn()
        except Exception:  # noqa
            v = None
        if v:
            print('OK  %-58s sau %.1f giây' % (label, time.time() - start))
            return v
        time.sleep(0.5)
    print('SAI %-58s không thấy sau %d giây' % (label, seconds))
    fails += 1
    return None


student, employer2, admin = (int(x) for x in sys.argv[1:4])
ad, st = token(admin, 'admin'), token(student, 'student')


def thread_locked():
    return call('POST', '/api/admin/support/users/%d' % student, ad)[1].get('locked')


print('== Khóa / mở khóa: bản sao tài khoản ở communication cập nhật qua Kafka')
t('khóa', 'POST', '/api/admin/users/%d/lock' % student, ad, {'reason': 'Kiểm thử'})
wait_for('hộp thư hỗ trợ thấy tài khoản bị khóa', lambda: thread_locked() is True)
t('mở khóa', 'POST', '/api/admin/users/%d/unlock' % student, ad)
wait_for('hộp thư hỗ trợ thấy tài khoản đã mở', lambda: thread_locked() is False)

print('== Xác minh doanh nghiệp ở identity, trang công ty ở recruitment cập nhật qua Kafka')


def company_status():
    return call('GET', '/api/companies/%d' % employer2)[1]['company']['verificationStatus']


print('    trạng thái ban đầu: %s' % company_status())
t('từ chối xác minh', 'POST', '/api/admin/companies/%d/reject' % employer2, ad, {'reason': 'Kiểm thử'})
wait_for('recruitment thấy trạng thái rejected', lambda: company_status() == 'rejected')
t('xác minh', 'POST', '/api/admin/companies/%d/verify' % employer2, ad)
wait_for('recruitment thấy trạng thái verified', lambda: company_status() == 'verified')

if len(sys.argv) > 4 and sys.argv[4] == 'down':
    print('== communication-service ngừng: hệ thống còn lại vẫn chạy, sự kiện chờ trong Kafka')
    before = len(call('GET', '/api/notifications', st)[1])
    pid = subprocess.run('netstat -ano | findstr ":8083 " | findstr LISTENING', shell=True, capture_output=True,
                         text=True).stdout.split()[-1]
    subprocess.run('taskkill /PID %s /F' % pid, shell=True, capture_output=True)
    time.sleep(2)
    wait_for('thông báo: Gateway trả 503 thay vì treo',
             lambda: call('GET', '/api/notifications', st)[0] == 503, 30)
    print('    nội dung: %s' % (call('GET', '/api/notifications', st)[1],))
    t('tìm việc vẫn chạy (recruitment)', 'GET', '/api/jobs')
    t('hồ sơ vẫn chạy (identity)', 'GET', '/api/student/profile', st)
    t('khóa khi communication đang ngừng', 'POST', '/api/admin/users/%d/lock' % student, ad, {'reason': 'Kiểm thử'})
    t('mở khóa (sinh ra thông báo "đã mở khóa")', 'POST', '/api/admin/users/%d/unlock' % student, ad)
    print('    đã tắt communication-service; số thông báo trước đó của sinh viên: %d' % before)
    print(before)

print('\nSố kiểm tra sai: %d' % fails)
