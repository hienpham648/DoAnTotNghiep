"""Kiểm thử phí đăng tin qua API Gateway: ba loại tin, tin miễn phí đầu tiên, trạng thái chờ thanh toán.

Chạy: python kiem_thu_thanh_toan.py <nhà tuyển dụng> <nhà tuyển dụng khác> <quản trị viên>
Nhà tuyển dụng đầu phải CHƯA dùng lượt đăng tin miễn phí.
Script ghi dữ liệu thật vào database (ba tin thử tên bắt đầu bằng "Tin thu thanh toan"), và dùng mất lượt
miễn phí của tài khoản; chạy xong phải xóa các tin thử (xóa tin thì lượt miễn phí được trả lại):
    delete from recruitment.jobs where title like 'Tin thu thanh toan%';
Phần chuyển khoản thật không nằm ở đây: cần khóa payOS trong backend/local.properties và thao tác trên web.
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


def expect(label, cond, detail=''):
    global fails
    print('%s %-58s %s' % ('OK ' if cond else 'SAI', label, str(detail)[:90]))
    if not cond:
        fails += 1


def wait_for(label, fn, seconds=15):
    start = time.time()
    while time.time() - start < seconds:
        v = fn()
        if v:
            return expect(label, True, 'sau %.1f giây: %s' % (time.time() - start, v))
        time.sleep(0.5)
    expect(label, False, 'không thấy sau %d giây' % seconds)


employer, other, admin = (int(x) for x in sys.argv[1:4])
em, ot, ad = token(employer, 'employer'), token(other, 'employer'), token(admin, 'admin')
category = call('GET', '/api/categories')[1][0]['id']


def new_job(name, tier, code=201):
    body = {'title': 'Tin thu thanh toan ' + name, 'categoryId': category, 'city': 'Hà Nội', 'address': 'Số 1 đường thử',
            'latitude': None, 'longitude': None, 'salaryMin': 20000, 'salaryMax': 25000, 'salaryUnit': 'hour', 'hoursPerShift': 4, 'daysMin': 3, 'daysMax': 5,
            'employmentType': 'part_time', 'shifts': ['morning'], 'slots': 1, 'deadline': HAN_NOP,
            'description': 'Tin thử, sẽ bị xóa.', 'requirements': '', 'benefits': ''}
    if tier:
        body['tier'] = tier
    return t('đăng tin %s (%s)' % (name, tier), 'POST', '/api/employer/jobs', em, body, expect=code)


print('== Bảng giá')
pricing = t('bảng giá', 'GET', '/api/employer/pricing', em)
expect('đơn giá mỗi ngày 1.000 / 1.500 / 2.000', [(x['tier'], x['perDay']) for x in pricing['tiers']]
       == [('standard', 1000), ('featured', 1500), ('urgent', 2000)], pricing['tiers'])
# Số ngày hiển thị tính cả hôm nay và ngày hạn nộp
DAYS = 6
expect('tài khoản còn lượt miễn phí', pricing['freePostAvailable'] is True)

print('== Đăng tin')
a = new_job('A', 'standard')
b = new_job('B', 'featured')
c = new_job('C', None)
new_job('D', 'vip', code=400)
expect('tin B là tin nổi bật, phí 1.500 đ nhân số ngày', (b['tier'], b['price']) == ('featured', 1500 * DAYS), (b['tier'], b['price']))
expect('không gửi loại tin thì là tin thường', c['tier'] == 'standard', c['tier'])

print('== Quản trị viên duyệt')
ra = t('duyệt tin thường đầu tiên', 'POST', '/api/admin/jobs/%d/approve' % a['id'], ad)
expect('tin A miễn phí, hiển thị ngay', (ra['status'], ra['freePost']) == ('approved', True), (ra['status'], ra['freePost']))
rb = t('duyệt tin nổi bật', 'POST', '/api/admin/jobs/%d/approve' % b['id'], ad)
expect('tin B chờ thanh toán', (rb['status'], rb['freePost']) == ('awaiting_payment', False), rb['status'])
rc = t('duyệt tin thường thứ hai', 'POST', '/api/admin/jobs/%d/approve' % c['id'], ad)
expect('tin C chờ thanh toán (đã hết lượt miễn phí)', rc['status'] == 'awaiting_payment', rc['status'])
expect('hết lượt miễn phí', call('GET', '/api/employer/pricing', em)[1]['freePostAvailable'] is False)
wait_for('thông báo "chờ thanh toán" tới nhà tuyển dụng', lambda: [
    n['body'] for n in call('GET', '/api/notifications', em)[1] if n['type'] == 'job_awaiting_payment'][:1])

print('== Tin chờ thanh toán chưa hiển thị')
t('tin A xem công khai được', 'GET', '/api/jobs/%d' % a['id'], None)
t('tin B chưa xem công khai được', 'GET', '/api/jobs/%d' % b['id'], None, expect=404)
found = [j['id'] for j in call('GET', '/api/jobs?q=Tin%20thu%20thanh%20toan')[1]]
expect('tìm kiếm chỉ thấy tin A', found == [a['id']], found)
waiting = [r['job']['id'] for r in t('quản trị viên xem tin chờ thanh toán', 'GET', '/api/admin/jobs?status=awaiting_payment', ad)]
expect('danh sách có tin B và C', {b['id'], c['id']} <= set(waiting), waiting)
dash = t('thống kê quản trị', 'GET', '/api/admin/dashboard', ad)
expect('thống kê có doanh thu và số tin chờ thanh toán',
       dash['awaitingPaymentJobs'] >= 2 and 'revenue' in dash and 'paidPayments' in dash,
       (dash['awaitingPaymentJobs'], dash.get('revenue'), dash.get('paidPayments')))

print('== Thanh toán')
t('tài khoản khác không thanh toán hộ được', 'POST', '/api/employer/jobs/%d/payment' % b['id'], ot, expect=404)
t('tin đã hiển thị thì không thanh toán', 'POST', '/api/employer/jobs/%d/payment' % a['id'], em, expect=400)
status, pay = call('POST', '/api/employer/jobs/%d/payment' % b['id'], em)
if status == 503:
    expect('chưa có khóa payOS: báo rõ PAYMENT_NOT_CONFIGURED', pay.get('code') == 'PAYMENT_NOT_CONFIGURED', pay)
else:
    expect('tạo mã thanh toán', status == 200 and pay.get('qrCode') and pay['amount'] == 1500 * DAYS and pay['status'] == 'pending',
           (status, str(pay)[:70]))
    if status == 200:
        again = t('bấm lại thì dùng mã cũ', 'POST', '/api/employer/jobs/%d/payment' % b['id'], em)
        expect('không tạo mã thứ hai', again['id'] == pay['id'], (again['id'], pay['id']))
        chk = t('hỏi trạng thái', 'GET', '/api/employer/payments/%d' % pay['id'], em)
        expect('chưa chuyển khoản thì vẫn chờ', chk['status'] == 'pending', chk['status'])
        t('tài khoản khác không xem được giao dịch', 'GET', '/api/employer/payments/%d' % pay['id'], ot, expect=404)
t('thông báo giả không chữ ký: nhận nhưng bỏ qua', 'POST', '/api/payments/payos/webhook', None,
  {'code': '00', 'data': {'orderCode': 123, 'amount': 15000}, 'signature': 'sai'})
expect('tin B vẫn chờ thanh toán sau thông báo giả',
       [m['job']['status'] for m in call('GET', '/api/employer/jobs', em)[1] if m['job']['id'] == b['id']] == ['awaiting_payment'])

print('== Hủy tin đang chờ thanh toán')
rc = t('hủy tin C', 'POST', '/api/employer/jobs/%d/close' % c['id'], em)
expect('tin C đã đóng', rc['status'] == 'closed', rc['status'])

print('== Sắp xếp và lọc theo loại tin')
urgent = t('lọc tin tuyển gấp', 'GET', '/api/jobs?tier=urgent', None)
expect('chỉ có tin tuyển gấp', urgent and all(j['tier'] == 'urgent' for j in urgent), len(urgent))
order = [j['tier'] for j in call('GET', '/api/jobs?limit=100')[1]]
rank = {'urgent': 0, 'featured': 1, 'standard': 2}
expect('tuyển gấp → nổi bật → thường', order == sorted(order, key=rank.get), order[:12])

print('\n%s' % ('TẤT CẢ ĐỀU ĐÚNG' if fails == 0 else '%d MỤC SAI' % fails))
sys.exit(1 if fails else 0)
