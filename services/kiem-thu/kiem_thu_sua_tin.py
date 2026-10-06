"""Kiểm thử sửa tin tuyển dụng qua API Gateway.

Chạy: python kiem_thu_sua_tin.py <nhà tuyển dụng> <nhà tuyển dụng khác> <quản trị viên> <sinh viên>
Nhà tuyển dụng đầu phải CÒN lượt đăng tin miễn phí (để có một tin đã tính phí mà không cần chuyển khoản).
Script ghi dữ liệu thật: các tin thử tên bắt đầu bằng "Tin thu sua"; chạy xong xóa bằng
    delete from recruitment.jobs where title like 'Tin thu sua%';
"""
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


def expect(label, cond, detail=''):
    global fails
    print('%s %-62s %s' % ('OK ' if cond else 'SAI', label, str(detail)[:90]))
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


employer, other, admin, student = (int(x) for x in sys.argv[1:5])
em, oe, ad, st = token(employer, 'employer'), token(other, 'employer'), token(admin, 'admin'), token(student, 'student')
cats = call('GET', '/api/categories')[1]


def body(title, **over):
    b = {'title': title, 'categoryId': cats[0]['id'], 'city': 'Hà Nội', 'address': 'Số 1 đường thử',
         'latitude': None, 'longitude': None, 'salaryMin': 20000, 'salaryMax': 25000, 'salaryUnit': 'hour',
         'employmentType': 'part_time', 'tier': 'standard', 'cvRequired': False, 'shifts': ['morning'], 'slots': 3,
         'deadline': '2030-01-01', 'description': 'Mo ta ban dau.', 'requirements': 'Yeu cau 1\nYeu cau 2', 'benefits': ''}
    b.update(over)
    return b


def status_of(jid):
    return next(m['job'] for m in call('GET', '/api/employer/jobs', em)[1] if m['job']['id'] == jid)


def review_of(jid, status='pending'):
    """Tin đó trong trang kiểm duyệt của quản trị viên."""
    return next(r for r in call('GET', '/api/admin/jobs?status=' + status, ad)[1] if r['job']['id'] == jid)


def changed(jid):
    return {c['field']: (c['before'], c['after']) for c in review_of(jid)['changes']}


print('== Sửa tin đang chờ duyệt')
a = t('đăng tin A', 'POST', '/api/employer/jobs', em, body('Tin thu sua A'), expect=201)
A = a['id']
e = t('lấy dữ liệu để sửa', 'GET', '/api/employer/jobs/%d' % A, em)
expect('có đủ nội dung gốc, chưa khóa phí', (e['description'], e['requirements'], e['feeLocked'], e['accepted']) == ('Mo ta ban dau.', 'Yeu cau 1\nYeu cau 2', False, 0), e['requirements'])
t('nhà tuyển dụng khác không lấy được', 'GET', '/api/employer/jobs/%d' % A, oe, expect=404)
t('nhà tuyển dụng khác không sửa được', 'PUT', '/api/employer/jobs/%d' % A, oe, body('Tin thu sua A bi chiem'), expect=404)
t('sinh viên không sửa được', 'PUT', '/api/employer/jobs/%d' % A, st, body('x'), expect=403)
t('lương tối đa nhỏ hơn tối thiểu', 'PUT', '/api/employer/jobs/%d' % A, em, body('Tin thu sua A', salaryMin=30000, salaryMax=20000), expect=400)
t('hạn nộp trong quá khứ', 'PUT', '/api/employer/jobs/%d' % A, em, body('Tin thu sua A', deadline='2020-01-01'), expect=400)
t('thiếu tiêu đề', 'PUT', '/api/employer/jobs/%d' % A, em, body(''), expect=400)
u = t('sửa mọi thứ, kể cả loại tin và hạn nộp', 'PUT', '/api/employer/jobs/%d' % A, em, body(
    'Tin thu sua A da sua', categoryId=cats[1]['id'], city='Đà Nẵng', salaryMin=30000, salaryMax=40000, salaryUnit='shift',
    employmentType='seasonal', tier='standard', cvRequired=True, shifts=['evening', 'night'], slots=5, deadline='2030-02-02',
    description='Mo ta moi.', requirements='Yeu cau moi', benefits='Quyen loi moi'))
expect('các trường đã đổi, tin vẫn chờ duyệt', (u['title'], u['categoryId'], u['city'], u['salaryMin'], u['salaryUnit'], u['employmentType'],
       u['cvRequired'], u['shifts'], u['slots'], u['deadline'], u['status']) == ('Tin thu sua A da sua', cats[1]['id'], 'Đà Nẵng', 30000, 'shift',
       'seasonal', True, ['evening', 'night'], 5, '2030-02-02', 'pending'), u)
e = call('GET', '/api/employer/jobs/%d' % A, em)[1]
expect('nội dung dài cũng đã đổi', (e['description'], e['requirements'], e['benefits']) == ('Mo ta moi.', 'Yeu cau moi', 'Quyen loi moi'))
r = review_of(A)
expect('tin mới chưa ai duyệt: sửa không tính là "đã sửa"', r['edited'] is False and r['changes'] == [], r['edited'])

print('== Sửa tin bị từ chối rồi gửi lại')
t('quản trị viên từ chối', 'POST', '/api/admin/jobs/%d/reject' % A, ad, {'reason': 'Mo ta chua ro'})
expect('tin ở trạng thái bị từ chối', status_of(A)['status'] == 'rejected')
u = t('sửa lại tin bị từ chối', 'PUT', '/api/employer/jobs/%d' % A, em, body('Tin thu sua A lan 2', deadline='2030-02-02'))
expect('tin quay về chờ duyệt, hết lý do từ chối', (u['status'], u['rejectReason']) == ('pending', None), (u['status'], u['rejectReason']))
ch = changed(A)
expect('quản trị viên thấy tin đã được sửa', review_of(A)['edited'] is True)
expect('đúng các mục đã đổi so với bản bị từ chối', set(ch) == {'title', 'category', 'employmentType', 'cvRequired', 'slots', 'city',
       'salaryMin', 'salaryMax', 'salaryUnit', 'shifts', 'description', 'requirements', 'benefits'}, sorted(ch))
expect('có giá trị trước và sau', ch['title'] == ('Tin thu sua A da sua', 'Tin thu sua A lan 2') and ch['shifts'] == ('evening,night', 'morning')
       and ch['benefits'] == ('Quyen loi moi', ''), (ch['title'], ch['shifts'], ch['benefits']))
expect('mục không đổi thì không liệt kê', 'deadline' not in ch and 'address' not in ch and 'tier' not in ch)
t('sửa thêm lần nữa trước khi được duyệt', 'PUT', '/api/employer/jobs/%d' % A, em, body('Tin thu sua A lan 2', deadline='2030-02-02', address='So 9 duong moi'))
ch = changed(A)
expect('vẫn so với bản quản trị viên đã xem, không phải bản sửa gần nhất', ch['title'][0] == 'Tin thu sua A da sua' and ch['address'] == ('Số 1 đường thử', 'So 9 duong moi'), (ch['title'], ch.get('address')))
wait_for('quản trị viên nhận thông báo tin sửa lại', lambda: [n['body'] for n in call('GET', '/api/notifications', ad)[1]
                                                               if n['title'] == 'Tin tuyển dụng sửa lại chờ duyệt' and 'Tin thu sua A lan 2' in n['body']][:1])

print('== Tin đã hiển thị (dùng lượt miễn phí): sửa thì tạm ẩn, duyệt lại không mất phí')
r = t('duyệt tin A', 'POST', '/api/admin/jobs/%d/approve' % A, ad)
if not (r['status'] == 'approved' and r['freePost']):
    sys.exit('Tài khoản %d hết lượt miễn phí nên tin thử đang chờ thanh toán; không thử tiếp được.' % employer)
t('tin đang hiển thị công khai', 'GET', '/api/jobs/%d' % A, None)
e = call('GET', '/api/employer/jobs/%d' % A, em)[1]
expect('tin đã tính phí: khóa loại tin và hạn nộp', e['feeLocked'] is True)
status, v = call('PUT', '/api/employer/jobs/%d' % A, em, body('Tin thu sua A lan 3', deadline='2030-02-02', tier='urgent'))
expect('đổi loại tin bị chặn, mã JOB_FEE_LOCKED', status == 400 and v.get('code') == 'JOB_FEE_LOCKED', (status, v))
status, v = call('PUT', '/api/employer/jobs/%d' % A, em, body('Tin thu sua A lan 3', deadline='2031-01-01'))
expect('đổi hạn nộp bị chặn', status == 400 and v.get('code') == 'JOB_FEE_LOCKED', (status, v))
expect('tin vẫn nguyên, vẫn hiển thị', status_of(A)['title'] == 'Tin thu sua A lan 2' and call('GET', '/api/jobs/%d' % A)[0] == 200)
app = t('sinh viên ứng tuyển', 'POST', '/api/student/applications', st, {'jobId': A, 'message': None}, expect=201)
t('nhận ứng viên', 'POST', '/api/employer/applications/%d/review' % app['id'], em, {'decision': 'accepted', 'feedback': None})
status, v = call('PUT', '/api/employer/jobs/%d' % A, em, body('Tin thu sua A lan 3', deadline='2030-02-02', slots=0))
expect('số lượng 0 bị chặn', status == 400, (status, v))
u = t('sửa nội dung, giữ loại tin và hạn nộp', 'PUT', '/api/employer/jobs/%d' % A, em, body('Tin thu sua A lan 3', deadline='2030-02-02', slots=1, description='Mo ta lan 3.'))
expect('tin về chờ duyệt, vẫn giữ lượt miễn phí', (u['status'], u['freePost'], u['title']) == ('pending', True, 'Tin thu sua A lan 3'), (u['status'], u['freePost']))
ch = changed(A)
expect('tin đang hiển thị được sửa: đúng bốn mục đã đổi', set(ch) == {'title', 'slots', 'description', 'address'}, sorted(ch))
expect('số lượng 3 → 1', ch['slots'] == ('3', '1'), ch.get('slots'))
t('tin tạm ẩn khỏi trang công khai', 'GET', '/api/jobs/%d' % A, None, expect=404)
expect('hồ sơ đã nộp vẫn còn', len(call('GET', '/api/employer/jobs/%d/applications' % A, em)[1]['applicants']) == 1)
r = t('duyệt lại', 'POST', '/api/admin/jobs/%d/approve' % A, ad)
expect('hiển thị ngay, không qua chờ thanh toán', r['status'] == 'approved' and r['freePost'], r['status'])
r = review_of(A, 'approved')
expect('duyệt xong thì hết dấu "đã sửa"', r['edited'] is False and r['changes'] == [])
t('sửa lại y nguyên, không đổi gì', 'PUT', '/api/employer/jobs/%d' % A, em, body('Tin thu sua A lan 3', deadline='2030-02-02', slots=1, description='Mo ta lan 3.'))
r = review_of(A)
expect('gửi lại không đổi gì: có dấu đã sửa, danh sách thay đổi rỗng', r['edited'] is True and r['changes'] == [], r['changes'])
t('duyệt lại lần nữa', 'POST', '/api/admin/jobs/%d/approve' % A, ad)
expect('nội dung công khai là bản mới', call('GET', '/api/jobs/%d' % A)[1]['description'] == 'Mo ta lan 3.')
expect('không tốn thêm lượt miễn phí của tin khác', call('GET', '/api/employer/pricing', em)[1]['freePostAvailable'] is False)

print('== Tin đang chờ thanh toán: sửa thì phải duyệt lại, đổi được loại tin')
b = t('đăng tin B (nổi bật)', 'POST', '/api/employer/jobs', em, body('Tin thu sua B', tier='featured'), expect=201)
B = b['id']
r = t('duyệt tin B', 'POST', '/api/admin/jobs/%d/approve' % B, ad)
expect('tin B chờ thanh toán 15.000', (r['status'], r['price']) == ('awaiting_payment', 15000), (r['status'], r['price']))
status, pay = call('POST', '/api/employer/jobs/%d/payment' % B, em)
print('    (tạo mã thanh toán: %s)' % status)
u = t('sửa tin B, đổi sang tuyển gấp', 'PUT', '/api/employer/jobs/%d' % B, em, body('Tin thu sua B da sua', tier='urgent', deadline='2030-03-03'))
expect('tin về chờ duyệt với loại tin mới', (u['status'], u['tier'], u['price'], u['deadline']) == ('pending', 'urgent', 20000, '2030-03-03'), (u['status'], u['tier']))
if status == 200:
    old = call('GET', '/api/employer/payments/%d' % pay['id'], em)[1]
    expect('mã thanh toán cũ không còn chờ', old['status'] != 'pending', old['status'])
t('chưa duyệt lại thì chưa thanh toán được', 'POST', '/api/employer/jobs/%d/payment' % B, em, expect=400)
r = t('duyệt lại tin B', 'POST', '/api/admin/jobs/%d/approve' % B, ad)
expect('chờ thanh toán theo giá mới 20.000', (r['status'], r['price']) == ('awaiting_payment', 20000), (r['status'], r['price']))

print('== Tin đã đóng: không sửa được')
t('đóng tin B', 'POST', '/api/employer/jobs/%d/close' % B, em)
t('sửa tin đã đóng', 'PUT', '/api/employer/jobs/%d' % B, em, body('Tin thu sua B lan 2'), expect=400)

print('\n%s' % ('TẤT CẢ ĐỀU ĐÚNG' if fails == 0 else '%d MỤC SAI' % fails))
sys.exit(1 if fails else 0)
