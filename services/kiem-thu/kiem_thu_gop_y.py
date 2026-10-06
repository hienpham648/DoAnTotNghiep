"""Kiểm thử quản lý ngành nghề và góp ý của nhà tuyển dụng qua API Gateway.

Chạy: python kiem_thu_gop_y.py <nhà tuyển dụng> <sinh viên> <quản trị viên>
Script ghi dữ liệu thật: tạo rồi tự xóa các ngành nghề thử (tên bắt đầu bằng "Nganh thu"), để lại vài góp ý
và thông báo thử; chạy xong xóa bằng:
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


def wait_for(label, fn, seconds=15):
    start = time.time()
    while time.time() - start < seconds:
        v = fn()
        if v:
            return expect(label, True, 'sau %.1f giây: %s' % (time.time() - start, v))
        time.sleep(0.5)
    expect(label, False, 'không thấy sau %d giây' % seconds)


def public_names():
    return [c['name'] for c in call('GET', '/api/categories')[1]]


def notes(tok, kind):
    return [n['body'] for n in call('GET', '/api/notifications', tok)[1] if n['type'] == kind][:1]


employer, student, admin = (int(x) for x in sys.argv[1:4])
em, st, ad = token(employer, 'employer'), token(student, 'student'), token(admin, 'admin')

print('== Quản trị viên quản lý ngành nghề')
rows = t('danh sách kèm số tin', 'GET', '/api/admin/categories', ad)
used = next(r for r in rows if r['jobs'] > 0)
t('nhà tuyển dụng không vào được', 'GET', '/api/admin/categories', em, expect=403)
t('tên quá ngắn', 'POST', '/api/admin/categories', ad, {'name': 'a'}, expect=400)
c = t('thêm ngành nghề', 'POST', '/api/admin/categories', ad, {'name': '  Nganh thu   A '}, expect=201)
expect('tên được bỏ khoảng trắng thừa', c['name'] == 'Nganh thu A', c['name'])
expect('ngành nghề mới có trong danh sách công khai', 'Nganh thu A' in public_names())
t('thêm trùng tên (khác hoa thường)', 'POST', '/api/admin/categories', ad, {'name': 'nganh THU a'}, expect=409)
t('đổi tên', 'PUT', '/api/admin/categories/%d' % c['id'], ad, {'name': 'Nganh thu B'})
t('đổi tên trùng ngành khác', 'PUT', '/api/admin/categories/%d' % c['id'], ad, {'name': used['name']}, expect=409)
t('xóa ngành đang có tin dùng bị chặn', 'DELETE', '/api/admin/categories/%d' % used['id'], ad, expect=409)
t('xóa ngành chưa dùng', 'DELETE', '/api/admin/categories/%d' % c['id'], ad, expect=204)
expect('đã mất khỏi danh sách công khai', 'Nganh thu B' not in public_names())

print('== Nhà tuyển dụng gửi góp ý')
t('sinh viên không gửi được', 'POST', '/api/employer/feedback', st,
  {'kind': 'other', 'suggestedName': None, 'content': 'Noi dung thu cua sinh vien'}, expect=403)
t('đề xuất ngành nghề thiếu tên', 'POST', '/api/employer/feedback', em,
  {'kind': 'category', 'suggestedName': '', 'content': 'Noi dung thu thieu ten nganh'}, expect=400)
t('đề xuất ngành đã có', 'POST', '/api/employer/feedback', em,
  {'kind': 'category', 'suggestedName': used['name'].upper(), 'content': 'Noi dung thu nganh da co'}, expect=409)
t('nội dung quá ngắn', 'POST', '/api/employer/feedback', em,
  {'kind': 'other', 'suggestedName': None, 'content': 'ngan'}, expect=400)
f1 = t('đề xuất ngành nghề mới', 'POST', '/api/employer/feedback', em,
       {'kind': 'category', 'suggestedName': 'Nganh thu C', 'content': 'Noi dung thu: can them nganh nay'}, expect=201)
f2 = t('đề xuất ngành nghề thứ hai', 'POST', '/api/employer/feedback', em,
       {'kind': 'category', 'suggestedName': 'Nganh thu D', 'content': 'Noi dung thu: nganh thu hai'}, expect=201)
f3 = t('góp ý khác', 'POST', '/api/employer/feedback', em,
       {'kind': 'other', 'suggestedName': None, 'content': 'Noi dung thu: gop y ve giao dien'}, expect=201)
mine = t('xem góp ý đã gửi', 'GET', '/api/employer/feedback', em)
expect('ba góp ý mới nhất đang chờ', [x['status'] for x in mine[:3]] == ['pending'] * 3, [x['status'] for x in mine[:3]])
wait_for('quản trị viên nhận thông báo góp ý mới', lambda: notes(ad, 'feedback_new'))

print('== Quản trị viên xử lý')
pend = [x['id'] for x in t('danh sách chờ xem xét', 'GET', '/api/admin/feedback?status=pending', ad)]
expect('có đủ ba góp ý', {f1['id'], f2['id'], f3['id']} <= set(pend), pend)
r = t('tiếp nhận, sửa tên ngành trước khi thêm', 'POST', '/api/admin/feedback/%d/accept' % f1['id'], ad,
      {'name': 'Nganh thu C da sua', 'note': 'Cam on ban'})
expect('góp ý thành đã tiếp nhận', r['status'] == 'accepted' and r['adminNote'] == 'Cam on ban', r['status'])
expect('ngành nghề được thêm với tên đã sửa', 'Nganh thu C da sua' in public_names())
wait_for('nhà tuyển dụng nhận thông báo đã thêm ngành', lambda: notes(em, 'feedback_accepted'))
t('xử lý lần hai bị chặn', 'POST', '/api/admin/feedback/%d/accept' % f1['id'], ad, {}, expect=400)
r = t('không tiếp nhận đề xuất thứ hai', 'POST', '/api/admin/feedback/%d/decline' % f2['id'], ad, {'note': 'Da co nganh tuong tu'})
expect('góp ý thành không tiếp nhận', r['status'] == 'declined', r['status'])
expect('ngành nghề bị từ chối không được thêm', 'Nganh thu D' not in public_names())
wait_for('nhà tuyển dụng nhận thông báo từ chối', lambda: notes(em, 'feedback_declined'))
r = t('tiếp nhận góp ý khác (không gửi nội dung)', 'POST', '/api/admin/feedback/%d/accept' % f3['id'], ad)
expect('góp ý khác thành đã tiếp nhận', r['status'] == 'accepted', r['status'])

print('== Dùng ngành nghề mới và dọn dẹp')
new_id = next(c['id'] for c in call('GET', '/api/admin/categories', ad)[1] if c['name'] == 'Nganh thu C da sua')
t('xóa ngành nghề thử', 'DELETE', '/api/admin/categories/%d' % new_id, ad, expect=204)

print('\n%s' % ('TẤT CẢ ĐỀU ĐÚNG' if fails == 0 else '%d MỤC SAI' % fails))
sys.exit(1 if fails else 0)
