"""Kiểm thử quản lý danh mục địa điểm (thành phố) và đề xuất địa điểm qua API Gateway.

Chạy: python kiem_thu_dia_diem.py <nhà tuyển dụng> <quản trị viên>
Kiểm tra cả việc identity-service nhận sự kiện Kafka và cập nhật bản sao danh mục: nhà tuyển dụng lưu
hồ sơ doanh nghiệp với thành phố mới (hồ sơ nằm ở identity-service), đổi tên thành phố thì hồ sơ đổi theo.
Script ghi dữ liệu thật: tạm đổi thành phố trong hồ sơ của nhà tuyển dụng rồi trả lại như cũ; các địa điểm thử
(tên bắt đầu bằng "Dia diem thu") được xóa ở cuối. Góp ý thử còn lại xóa bằng:
    delete from recruitment.feedbacks where content like 'Noi dung thu%';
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
    print('%s %-58s %s' % ('OK ' if cond else 'SAI', label, str(detail)[:90]))
    if not cond:
        fails += 1


def wait_for(label, fn, seconds=20):
    start = time.time()
    while time.time() - start < seconds:
        v = fn()
        if v:
            return expect(label, True, 'sau %.1f giây: %s' % (time.time() - start, v))
        time.sleep(0.5)
    expect(label, False, 'không thấy sau %d giây' % seconds)


def public_names():
    return call('GET', '/api/cities')[1]


def row(name):
    return next((c for c in call('GET', '/api/admin/cities', ad)[1] if c['name'] == name), None)


employer, admin = (int(x) for x in sys.argv[1:3])
em, ad = token(employer, 'employer'), token(admin, 'admin')

# Hồ sơ doanh nghiệp hiện tại, để gửi lại nguyên vẹn chỉ đổi thành phố
profile = call('GET', '/api/employer/profile', em)[1]
FIELDS = ['companyName', 'industry', 'companySize', 'description', 'website', 'address', 'city', 'contactName',
          'contactEmail', 'phone', 'taxCode']


def save_profile(city):
    body = {k: profile.get(k) for k in FIELDS}
    body['city'] = city
    return call('PUT', '/api/employer/profile', em, body)


print('== Quản trị viên quản lý địa điểm')
rows = t('danh sách kèm số tin, hồ sơ', 'GET', '/api/admin/cities', ad)
used = next(r for r in rows if r['jobs'] > 0)
t('nhà tuyển dụng không vào được', 'GET', '/api/admin/cities', em, expect=403)
c = t('thêm địa điểm', 'POST', '/api/admin/cities', ad, {'name': ' Dia diem  thu A'}, expect=201)
expect('tên được bỏ khoảng trắng thừa', c['name'] == 'Dia diem thu A', c['name'])
expect('địa điểm mới xếp cuối danh sách công khai', public_names()[-1] == 'Dia diem thu A', public_names())
t('thêm trùng tên (khác hoa thường)', 'POST', '/api/admin/cities', ad, {'name': 'dia DIEM thu a'}, expect=409)
t('đổi tên trùng địa điểm khác', 'PUT', '/api/admin/cities/%d' % c['id'], ad, {'name': used['name']}, expect=409)
t('xóa địa điểm đang có tin dùng bị chặn', 'DELETE', '/api/admin/cities/%d' % used['id'], ad, expect=409)

print('== identity-service nhận sự kiện (hồ sơ doanh nghiệp chọn thành phố mới)')
wait_for('lưu hồ sơ với địa điểm mới', lambda: save_profile('Dia diem thu A')[0] == 200 and 'đã lưu')
wait_for('bản sao ở recruitment thấy hồ sơ dùng địa điểm này', lambda: (row('Dia diem thu A') or {}).get('profiles') == 1 and 'profiles = 1')
t('đang có hồ sơ dùng thì không xóa được', 'DELETE', '/api/admin/cities/%d' % c['id'], ad, expect=409)

print('== Đổi tên: tin và hồ sơ đổi theo')
r = t('đổi tên địa điểm', 'PUT', '/api/admin/cities/%d' % c['id'], ad, {'name': 'Dia diem thu B'})
expect('số hồ sơ đi theo tên mới', (r['name'], r['profiles']) == ('Dia diem thu B', 1), (r['name'], r['profiles']))
wait_for('hồ sơ ở identity-service đổi theo', lambda: call('GET', '/api/employer/profile', em)[1].get('city') == 'Dia diem thu B' and 'Dia diem thu B')
expect('tên cũ không còn trong danh sách công khai', 'Dia diem thu A' not in public_names())

print('== Trả hồ sơ về như cũ rồi xóa')
status, back = save_profile(profile.get('city'))
expect('trả thành phố cũ cho hồ sơ', status == 200 and back.get('city') == profile.get('city'), (status, back.get('city') if isinstance(back, dict) else back))
wait_for('không còn hồ sơ dùng địa điểm thử', lambda: (row('Dia diem thu B') or {}).get('profiles') == 0 and 'profiles = 0')
t('xóa địa điểm chưa dùng', 'DELETE', '/api/admin/cities/%d' % c['id'], ad, expect=204)
expect('đã mất khỏi danh sách công khai', 'Dia diem thu B' not in public_names())
wait_for('identity-service cũng đã xóa (lưu hồ sơ với tên đó bị từ chối)', lambda: save_profile('Dia diem thu B')[0] == 400 and 'bị từ chối')

print('== Nhà tuyển dụng đề xuất địa điểm')
t('đề xuất địa điểm đã có', 'POST', '/api/employer/feedback', em,
  {'kind': 'city', 'suggestedName': used['name'], 'content': 'Noi dung thu dia diem da co'}, expect=409)
f1 = t('đề xuất địa điểm mới', 'POST', '/api/employer/feedback', em,
       {'kind': 'city', 'suggestedName': 'Dia diem thu C', 'content': 'Noi dung thu: can them dia diem'}, expect=201)
f2 = t('đề xuất địa điểm thứ hai', 'POST', '/api/employer/feedback', em,
       {'kind': 'city', 'suggestedName': 'Dia diem thu D', 'content': 'Noi dung thu: dia diem thu hai'}, expect=201)
r = t('quản trị viên thêm địa điểm này', 'POST', '/api/admin/feedback/%d/accept' % f1['id'], ad, {'note': 'Da them'})
expect('góp ý thành đã tiếp nhận', r['status'] == 'accepted', r['status'])
expect('địa điểm được thêm vào danh mục', 'Dia diem thu C' in public_names())
wait_for('nhà tuyển dụng nhận thông báo', lambda: [n['body'] for n in call('GET', '/api/notifications', em)[1]
                                                   if n['type'] == 'feedback_accepted' and 'Dia diem thu C' in n['body']][:1])
r = t('không tiếp nhận đề xuất thứ hai', 'POST', '/api/admin/feedback/%d/decline' % f2['id'], ad, {'note': 'Chua co nhu cau'})
expect('địa điểm bị từ chối không được thêm', r['status'] == 'declined' and 'Dia diem thu D' not in public_names())
t('xóa địa điểm thử', 'DELETE', '/api/admin/cities/%d' % row('Dia diem thu C')['id'], ad, expect=204)
expect('danh mục trở lại như ban đầu', public_names() == [x['name'] for x in rows], public_names())

print('\n%s' % ('TẤT CẢ ĐỀU ĐÚNG' if fails == 0 else '%d MỤC SAI' % fails))
sys.exit(1 if fails else 0)
