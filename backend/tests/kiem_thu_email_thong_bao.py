"""Kiểm thử gửi email khi có thông báo quan trọng, qua API Gateway.

Chạy: python kiem_thu_email_thong_bao.py <nhà tuyển dụng> <quản trị viên> <sinh viên>
Nhà tuyển dụng phải CÒN lượt đăng tin miễn phí (tin thử cần hiển thị ngay để sinh viên ứng tuyển).

CHÚ Ý: script GỬI MỘT EMAIL THẬT tới hộp thư của tài khoản sinh viên (thông báo "được nhận").
Nhà tuyển dụng được tắt nhận email trong lúc chạy rồi trả lại như cũ, nên chỉ có đúng một thư được gửi.
Kết quả gửi được đọc từ log của notification-service: đường dẫn file log đặt bằng biến môi trường VIECSV_LOG
(chạy bằng npm run dev thì log của mọi dịch vụ nằm chung một chỗ, trỏ VIECSV_LOG vào đó);
không đặt thì đọc backend/logs/notification.log.
Tin thử có tên như tin thật (để email gửi đi trông đúng như người dùng sẽ thấy); cuối script in ra mã tin
và câu lệnh xóa: delete from recruitment.jobs where id = <mã tin>;
"""
import os
import sys
import time

from datetime import date, timedelta

from kiem_thu_doc import call, check, token

# Tin hiển thị tối đa 90 ngày, tin miễn phí tối đa 7 ngày: hạn nộp tính từ hôm nay
HAN_NOP = (date.today() + timedelta(days=5)).isoformat()

LOG = os.environ.get('VIECSV_LOG') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'logs', 'notification.log')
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


def log_lines(since):
    with open(LOG, encoding='utf-8', errors='replace') as f:
        f.seek(since)
        return f.read().splitlines()


def wait_log(label, since, text, seconds=20):
    start = time.time()
    while time.time() - start < seconds:
        hit = [l for l in log_lines(since) if text in l]
        if hit:
            return expect(label, True, 'sau %.1f giây' % (time.time() - start))
        time.sleep(0.5)
    expect(label, False, 'không thấy trong log sau %d giây: %s' % (seconds, text))


TITLE = 'Nhân viên phục vụ quán cà phê cuối tuần'
employer, admin, student = (int(x) for x in sys.argv[1:4])
em, ad, st = token(employer, 'employer'), token(admin, 'admin'), token(student, 'student')

print('== Công tắc nhận email')
s0 = t('sinh viên xem lựa chọn', 'GET', '/api/notifications/email-setting', st)
expect('có địa chỉ email sẽ nhận thư', bool(s0.get('email')) and '@' in s0['email'], s0.get('email', '')[:3] + '***')
e0 = t('nhà tuyển dụng xem lựa chọn', 'GET', '/api/notifications/email-setting', em)
t('chưa đăng nhập không xem được', 'GET', '/api/notifications/email-setting', None, expect=401)
off = t('nhà tuyển dụng tắt nhận email', 'PUT', '/api/notifications/email-setting', em, {'enabled': False})
expect('đã tắt, và lần sau đọc lại vẫn tắt', off['enabled'] is False and call('GET', '/api/notifications/email-setting', em)[1]['enabled'] is False)
t('sinh viên bật nhận email', 'PUT', '/api/notifications/email-setting', st, {'enabled': True})
expect('lựa chọn của người này không ảnh hưởng người kia', call('GET', '/api/notifications/email-setting', st)[1]['enabled'] is True)

try:
    start = os.path.getsize(LOG)
    print('== Việc quan trọng xảy ra')
    category = call('GET', '/api/categories')[1][0]['id']
    job = t('nhà tuyển dụng đăng tin', 'POST', '/api/employer/jobs', em, {
        'title': TITLE, 'categoryId': category, 'city': 'Hà Nội', 'address': 'Số 1 đường thử',
        'latitude': None, 'longitude': None, 'salaryMin': 20000, 'salaryMax': 25000, 'salaryUnit': 'hour', 'hoursPerShift': 4, 'daysMin': 3, 'daysMax': 5,
        'employmentType': 'part_time', 'tier': 'standard', 'cvRequired': False, 'shifts': ['morning'], 'slots': 1,
        'deadline': HAN_NOP, 'description': 'Phục vụ bàn, order và dọn dẹp quán vào thứ Bảy, Chủ nhật.', 'requirements': '', 'benefits': ''}, expect=201)
    r = t('quản trị viên duyệt (nhà tuyển dụng có thông báo "tin được duyệt")', 'POST', '/api/admin/jobs/%d/approve' % job['id'], ad)
    if r['status'] != 'approved':
        sys.exit('Tài khoản %d hết lượt miễn phí nên tin thử đang chờ thanh toán; không thử tiếp được.' % employer)
    # Thông báo của các lần chạy trước (tin thử đã xóa nhưng thông báo còn) không tính
    seen = {n['id'] for n in call('GET', '/api/notifications', st)[1]}
    app = t('sinh viên ứng tuyển (nhà tuyển dụng có thông báo "ứng viên mới")', 'POST', '/api/student/applications', st, {'jobId': job['id'], 'message': None}, expect=201)
    t('nhà tuyển dụng nhận hồ sơ (sinh viên có thông báo "được nhận")', 'POST', '/api/employer/applications/%d/review' % app['id'], em, {'decision': 'accepted', 'feedback': None})

    print('== Email')
    wait_log('đã gửi email "được nhận" cho sinh viên', start, 'Đã gửi email thông báo "application_accepted" tới người dùng %d' % student)
    time.sleep(2)
    lines = log_lines(start)
    expect('nhà tuyển dụng đã tắt nên không nhận thư nào', not [l for l in lines if 'tới người dùng %d' % employer in l and 'email' in l])
    expect('quản trị viên không nhận email', not [l for l in lines if 'tới người dùng %d' % admin in l and 'email' in l])
    expect('gửi đúng một thư cho sinh viên', len([l for l in lines if 'Đã gửi email thông báo' in l and 'tới người dùng %d' % student in l]) == 1)
    expect('không có lỗi gửi thư', not [l for l in lines if 'Không gửi được email' in l or 'Gửi email qua Brevo thất bại' in l])
    bell = [n for n in call('GET', '/api/notifications', st)[1]
            if n['id'] not in seen and n['type'] == 'application_accepted' and TITLE in n['body']]
    expect('thông báo ở cái chuông vẫn có như trước', len(bell) == 1, len(bell))
    expect('nội dung là câu đầy đủ, có tên công ty và tên vị trí', bell and bell[0]['body'].startswith(job['companyName'] + ' đã nhận bạn vào vị trí "' + TITLE + '"'), bell[0]['body'] if bell else '')
    print('    Tin thử có mã %d; xóa bằng: delete from recruitment.jobs where id = %d;' % (job['id'], job['id']))
finally:
    # Trả lựa chọn của hai tài khoản về như trước khi chạy
    call('PUT', '/api/notifications/email-setting', em, {'enabled': e0['enabled']})
    call('PUT', '/api/notifications/email-setting', st, {'enabled': s0['enabled']})

print('\n%s' % ('TẤT CẢ ĐỀU ĐÚNG' if fails == 0 else '%d MỤC SAI' % fails))
sys.exit(1 if fails else 0)
