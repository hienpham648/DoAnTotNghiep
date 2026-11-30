"""Kiểm thử lịch sử thanh toán (nhà tuyển dụng) và trang Giao dịch (quản trị viên) qua API Gateway.

Chạy: python kiem_thu_lich_su_thanh_toan.py <nhà tuyển dụng> <nhà tuyển dụng khác> <quản trị viên> <sinh viên>
Script ghi dữ liệu thật: một tin thử "Tin thu lich su" và một mã thanh toán thật bên payOS (không chuyển tiền,
mã được hủy khi đóng tin). Chạy xong xóa bằng
    delete from recruitment.jobs where title like 'Tin thu lich su%';
(xóa tin thì giao dịch gắn với tin đó bị xóa theo).
"""
import sys
from datetime import datetime, timezone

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
    print('%s %-62s %s' % ('OK ' if cond else 'SAI', label, str(detail)[:90]))
    if not cond:
        fails += 1


employer, other, admin, student = (int(x) for x in sys.argv[1:5])
em, oe, ad, st = token(employer, 'employer'), token(other, 'employer'), token(admin, 'admin'), token(student, 'student')

print('== Phân quyền')
t('nhà tuyển dụng xem lịch sử của mình', 'GET', '/api/employer/payments', em)
t('sinh viên không xem được', 'GET', '/api/employer/payments', st, expect=403)
t('chưa đăng nhập không xem được', 'GET', '/api/employer/payments', None, expect=401)
t('nhà tuyển dụng không vào được trang giao dịch của quản trị viên', 'GET', '/api/admin/payments', em, expect=403)
t('trạng thái lọc không hợp lệ', 'GET', '/api/admin/payments?status=bua', ad, expect=400)

before_mine = call('GET', '/api/employer/payments', em)[1]
before_all = call('GET', '/api/admin/payments', ad)[1]
# Giờ trong dữ liệu là UTC dạng ISO nên so sánh chuỗi được
now_utc = datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%S')
expect('giao dịch quá hạn không còn ghi "đang chờ"', all(
    p['status'] != 'pending' or p['expiresAt'] > now_utc for p in before_mine + before_all['items']),
    [(p['id'], p['status']) for p in before_all['items']])

print('== Tạo một giao dịch mới rồi xem nó trong lịch sử')
category = call('GET', '/api/categories')[1][0]['id']
job = t('đăng tin nổi bật', 'POST', '/api/employer/jobs', em, {
    'title': 'Tin thu lich su', 'categoryId': category, 'city': 'Hà Nội', 'address': 'Số 1 đường thử',
    'latitude': None, 'longitude': None, 'salaryMin': 20000, 'salaryMax': 25000, 'salaryUnit': 'hour', 'hoursPerShift': 4, 'daysMin': 3, 'daysMax': 5,
    'employmentType': 'part_time', 'tier': 'featured', 'cvRequired': False, 'shifts': ['morning'], 'slots': 1,
    'deadline': HAN_NOP, 'description': 'Tin thử, sẽ bị xóa.', 'requirements': '', 'benefits': ''}, expect=201)
t('duyệt tin', 'POST', '/api/admin/jobs/%d/approve' % job['id'], ad)
status, pay = call('POST', '/api/employer/jobs/%d/payment' % job['id'], em)
if status != 200:
    print('BỎ QUA phần tạo giao dịch: cổng thanh toán trả %s %s' % (status, pay))
else:
    mine = call('GET', '/api/employer/payments', em)[1]
    expect('lịch sử có thêm đúng một giao dịch, nằm trên cùng', len(mine) == len(before_mine) + 1 and mine[0]['id'] == pay['id'], len(mine))
    row = mine[0]
    expect('đúng tin, loại tin, số tiền, trạng thái', (row['jobId'], row['jobTitle'], row['tier'], row['amount'], row['status'])
           == (job['id'], 'Tin thu lich su', 'featured', 1500 * 6, 'pending'), row)
    expect('có nội dung chuyển khoản và mã đơn để đối chiếu', row['description'] == pay['description'] and row['orderCode'] > 0 and row['paidAt'] is None,
           (row['description'], row['orderCode']))
    expect('không lộ mã QR hay số tài khoản trong danh sách', 'qrCode' not in row and 'accountNumber' not in row)
    expect('nhà tuyển dụng khác không thấy giao dịch này', pay['id'] not in [p['id'] for p in call('GET', '/api/employer/payments', oe)[1]])

    everything = call('GET', '/api/admin/payments', ad)[1]
    found = [p for p in everything['items'] if p['id'] == pay['id']]
    expect('quản trị viên thấy giao dịch kèm tên nhà tuyển dụng', found and found[0]['companyId'] == employer and found[0]['companyName'], found[:1])
    expect('tổng số giao dịch tăng 1, doanh thu không đổi (chưa trả tiền)',
           (everything['totalCount'], everything['revenue'], everything['paidCount']) == (before_all['totalCount'] + 1, before_all['revenue'], before_all['paidCount']),
           (everything['totalCount'], everything['revenue']))
    expect('danh sách xếp mới nhất trước', [p['createdAt'] for p in everything['items']] == sorted((p['createdAt'] for p in everything['items']), reverse=True))
    pending = call('GET', '/api/admin/payments?status=pending', ad)[1]
    expect('lọc "đang chờ": có giao dịch này, chỉ gồm giao dịch đang chờ', pay['id'] in [p['id'] for p in pending['items']]
           and all(p['status'] == 'pending' for p in pending['items']), len(pending['items']))
    paid = call('GET', '/api/admin/payments?status=paid', ad)[1]
    expect('lọc "đã thanh toán": không có giao dịch này, tổng tiền = doanh thu',
           pay['id'] not in [p['id'] for p in paid['items']] and sum(p['amount'] for p in paid['items']) == paid['revenue'], paid['revenue'])
    expect('các tổng không phụ thuộc tab đang lọc', (pending['totalCount'], pending['revenue']) == (everything['totalCount'], everything['revenue']))

    t('nhà tuyển dụng đóng tin', 'POST', '/api/employer/jobs/%d/close' % job['id'], em)

dash = call('GET', '/api/admin/dashboard', ad)[1]
now = call('GET', '/api/admin/payments', ad)[1]
expect('doanh thu khớp trang Tổng quan', (now['revenue'], now['paidCount']) == (dash['revenue'], dash['paidPayments']), (now['revenue'], dash['revenue']))

print('\n%s' % ('TẤT CẢ ĐỀU ĐÚNG' if fails == 0 else '%d MỤC SAI' % fails))
sys.exit(1 if fails else 0)
