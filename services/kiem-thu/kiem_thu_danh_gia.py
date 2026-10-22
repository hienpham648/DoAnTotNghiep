"""Kiểm thử đánh giá sau khi làm việc (hai chiều) và báo cáo đánh giá qua API Gateway.

Chạy: python kiem_thu_danh_gia.py <nhà tuyển dụng> <nhà tuyển dụng khác> <sinh viên> <sinh viên khác> <quản trị viên>
Nhà tuyển dụng đầu phải CÒN lượt đăng tin miễn phí (tin thử là tin thường, cần hiển thị ngay để ứng tuyển).
Script ghi dữ liệu thật: một tin thử, một đơn ứng tuyển được nhận và các đánh giá gắn với đơn đó. Xóa bằng
    delete from review.works where context like 'Tin thu danh gia%';
    delete from recruitment.jobs where title like 'Tin thu danh gia%';
(xóa lần làm việc thì đánh giá gắn với nó bị xóa theo; xóa tin thì đơn bị xóa theo, lượt miễn phí được trả lại).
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


def notes(tok, kind, text):
    return [n['body'] for n in call('GET', '/api/notifications', tok)[1] if n['type'] == kind and text in n['body']][:1]


employer, other_employer, student, other_student, admin = (int(x) for x in sys.argv[1:6])
em, oe, st, os_, ad = (token(employer, 'employer'), token(other_employer, 'employer'), token(student, 'student'),
                       token(other_student, 'student'), token(admin, 'admin'))

before_student = call('GET', '/api/reviews/students/%d' % student, em)[1]
before_company = call('GET', '/api/companies/%d/reviews' % employer)[1]

print('== Chuẩn bị: đăng tin, sinh viên ứng tuyển, nhà tuyển dụng nhận')
category = call('GET', '/api/categories')[1][0]['id']
job = t('đăng tin thử', 'POST', '/api/employer/jobs', em, {
    'title': 'Tin thu danh gia', 'categoryId': category, 'city': 'Hà Nội', 'address': 'Số 1 đường thử',
    'latitude': None, 'longitude': None, 'salaryMin': 20000, 'salaryMax': 25000, 'salaryUnit': 'hour',
    'employmentType': 'part_time', 'tier': 'standard', 'cvRequired': False, 'shifts': ['morning'], 'slots': 2,
    'deadline': '2030-01-01', 'description': 'Tin thử, sẽ bị xóa.', 'requirements': '', 'benefits': ''}, expect=201)
approved = t('duyệt tin', 'POST', '/api/admin/jobs/%d/approve' % job['id'], ad)
if approved['status'] != 'approved':
    sys.exit('Tài khoản %d hết lượt miễn phí nên tin thử đang chờ thanh toán; không thử tiếp được.' % employer)
app = t('sinh viên ứng tuyển', 'POST', '/api/student/applications', st, {'jobId': job['id'], 'message': None}, expect=201)
aid = app['id']

print('== Chưa được nhận thì chưa đánh giá được')
t('nhà tuyển dụng đánh giá đơn chưa nhận', 'POST', '/api/employer/reviews', em,
  {'applicationId': aid, 'pickId': None, 'rating': 5, 'comment': None}, expect=404)
t('nhận ứng viên', 'POST', '/api/employer/applications/%d/review' % aid, em, {'decision': 'accepted', 'feedback': None})

REF = {'applicationId': aid, 'pickId': None}


def pending(tok, role):
    return [p for p in call('GET', '/api/%s/reviews' % role, tok)[1]['pending'] if p['kind'] == 'application' and p['id'] == aid]


print('== Nhà tuyển dụng chưa xác nhận làm xong: không ai đánh giá được')
# Lần làm việc tới review-service qua sự kiện Kafka (recruitment.work) nên có thể trễ một chút
for _ in range(20):
    mine = pending(em, 'employer')
    if mine:
        break
    time.sleep(0.5)
expect('nhà tuyển dụng: có trong danh sách, chưa đánh giá được', mine and mine[0]['ready'] is False, mine)
status, v = call('POST', '/api/employer/reviews', em, dict(REF, rating=1, comment='Chua xac nhan'))
expect('nhà tuyển dụng đánh giá khi chưa xác nhận bị chặn', status == 403 and v.get('code') == 'WORK_NOT_CONFIRMED', (status, v))
status, v = call('POST', '/api/student/reviews', st, dict(REF, rating=5, comment=None))
expect('sinh viên đánh giá cũng bị chặn', status == 403 and v.get('code') == 'WORK_NOT_CONFIRMED', (status, v))
mine = pending(st, 'student')
expect('sinh viên: thấy công việc, chưa đánh giá được', mine and mine[0]['ready'] is False, mine)

print('== Nhà tuyển dụng xác nhận: hai bên đánh giá được')
t('thiếu thông tin lần làm việc', 'POST', '/api/employer/reviews/confirm', em, {'applicationId': None, 'pickId': None}, expect=400)
t('nhà tuyển dụng khác xác nhận hộ', 'POST', '/api/employer/reviews/confirm', oe, REF, expect=404)
t('sinh viên không tự xác nhận được', 'POST', '/api/employer/reviews/confirm', st, REF, expect=403)
c = t('nhà tuyển dụng xác nhận làm xong', 'POST', '/api/employer/reviews/confirm', em, REF)
expect('đã đánh giá được', c['ready'] is True, c)
t('xác nhận lại lần nữa không lỗi', 'POST', '/api/employer/reviews/confirm', em, REF)
wait_for('sinh viên nhận thông báo', lambda: notes(st, 'work_confirmed', 'Tin thu danh gia'))
expect('sinh viên: giờ đánh giá được, không phải xác nhận gì', pending(st, 'student')[0]['ready'] is True)

print('== Nhà tuyển dụng đánh giá sinh viên')
t('thiếu số sao', 'POST', '/api/employer/reviews', em, dict(REF, rating=None, comment=None), expect=400)
t('số sao ngoài 1-5', 'POST', '/api/employer/reviews', em, dict(REF, rating=6, comment=None), expect=400)
t('không nêu lần làm việc', 'POST', '/api/employer/reviews', em, {'applicationId': None, 'pickId': None, 'rating': 4, 'comment': None}, expect=400)
t('nhà tuyển dụng khác đánh giá hộ', 'POST', '/api/employer/reviews', oe, dict(REF, rating=1, comment=None), expect=404)
r1 = t('đánh giá 4 sao kèm nhận xét', 'POST', '/api/employer/reviews', em, dict(REF, rating=4, comment='  Di lam dung gio  '), expect=201)
expect('nhận xét được bỏ khoảng trắng thừa', r1['comment'] == 'Di lam dung gio' and r1['direction'] == 'to_student', r1['comment'])
t('đánh giá lần hai bị chặn', 'POST', '/api/employer/reviews', em, dict(REF, rating=5, comment=None), expect=409)
wait_for('sinh viên nhận thông báo', lambda: notes(st, 'review_received', 'Tin thu danh gia'))

print('== Ai xem được đánh giá về sinh viên')
after = t('nhà tuyển dụng khác xem được', 'GET', '/api/reviews/students/%d' % student, oe)
expect('thêm đúng một đánh giá', after['count'] == before_student['count'] + 1, (before_student['count'], after['count']))
expect('có tên nhà tuyển dụng viết', after['items'][0]['authorName'] and after['items'][0]['rating'] == 4, after['items'][0]['authorName'])
t('chính sinh viên xem được', 'GET', '/api/reviews/students/%d' % student, st)
t('sinh viên khác không xem được', 'GET', '/api/reviews/students/%d' % student, os_, expect=403)
t('khách không xem được', 'GET', '/api/reviews/students/%d' % student, None, expect=401)
rows = call('GET', '/api/employer/jobs/%d/applications' % job['id'], em)[1]['applicants']
expect('danh sách ứng viên có điểm đánh giá', rows[0]['reviewCount'] == after['count'] and rows[0]['rating'] == after['average'],
       (rows[0]['rating'], rows[0]['reviewCount']))

print('== Sinh viên đánh giá lại nhà tuyển dụng')
board = call('GET', '/api/student/reviews', st)[1]
expect('sinh viên đánh giá được mà không cần chờ', pending(st, 'student') and pending(st, 'student')[0]['ready'] is True)
expect('thấy đánh giá về mình', board['received']['count'] == after['count'])
t('sinh viên khác đánh giá hộ', 'POST', '/api/student/reviews', os_, {'applicationId': aid, 'pickId': None, 'rating': 1, 'comment': None}, expect=404)
r2 = t('đánh giá 5 sao', 'POST', '/api/student/reviews', st,
       {'applicationId': aid, 'pickId': None, 'rating': 5, 'comment': 'Tra luong dung hen'}, expect=201)
t('đánh giá lần hai bị chặn', 'POST', '/api/student/reviews', st, {'applicationId': aid, 'pickId': None, 'rating': 1, 'comment': None}, expect=409)
wait_for('nhà tuyển dụng nhận thông báo', lambda: notes(em, 'review_received', 'Tin thu danh gia'))
public = t('trang công ty: ai cũng xem được', 'GET', '/api/companies/%d/reviews' % employer, None)
expect('thêm đúng một đánh giá', public['count'] == before_company['count'] + 1, (before_company['count'], public['count']))
expect('không lộ tên và mã sinh viên', public['items'][0]['authorName'] is None and public['items'][0]['authorId'] is None, public['items'][0])
board = call('GET', '/api/employer/reviews', em)[1]
expect('nhà tuyển dụng: hết chờ, có trong "đã đánh giá"', not [p for p in board['pending'] if p['id'] == aid and p['kind'] == 'application']
       and [g for g in board['given'] if g['id'] == r1['id']])

print('== Đánh giá chưa ai báo cáo thì quản trị viên không thấy, không gỡ được')


def reported(state):
    return {r['id']: r for r in call('GET', '/api/admin/reviews?state=' + state, ad)[1]}


expect('danh sách chờ xử lý không có hai đánh giá vừa tạo', not ({r1['id'], r2['id']} & set(reported('pending'))))
t('gỡ đánh giá chưa bị báo cáo', 'POST', '/api/admin/reviews/%d/hide' % r2['id'], ad, {'reason': 'x'}, expect=404)
t('nhà tuyển dụng không vào được trang quản trị', 'GET', '/api/admin/reviews', em, expect=403)

print('== Sinh viên báo cáo đánh giá về mình, quản trị viên giữ lại')
t('lý do quá ngắn', 'POST', '/api/student/reviews/%d/report' % r1['id'], st, {'reason': 'sai'}, expect=400)
t('sinh viên khác báo cáo hộ', 'POST', '/api/student/reviews/%d/report' % r1['id'], os_, {'reason': 'Danh gia nay khong dung su that'}, expect=404)
t('người viết tự báo cáo đánh giá của mình', 'POST', '/api/employer/reviews/%d/report' % r1['id'], em, {'reason': 'Danh gia nay khong dung su that'}, expect=404)
rep = t('sinh viên báo cáo', 'POST', '/api/student/reviews/%d/report' % r1['id'], st, {'reason': '  Toi di lam day du, khong nghi buoi nao  '})
expect('tình trạng: chờ quản trị viên xem', rep['reportState'] == 'pending' and rep['reportReason'] == 'Toi di lam day du, khong nghi buoi nao', rep['reportState'])
t('báo cáo lần hai bị chặn', 'POST', '/api/student/reviews/%d/report' % r1['id'], st, {'reason': 'Bao cao them lan nua cho chac'}, expect=409)
wait_for('quản trị viên nhận thông báo', lambda: notes(ad, 'review_reported', 'Toi di lam day du'))
pend = reported('pending')
expect('quản trị viên thấy đánh giá bị báo cáo kèm lý do, tên hai bên',
       r1['id'] in pend and pend[r1['id']]['reportReason'] and pend[r1['id']]['authorName'] and r2['id'] not in pend)
others = call('GET', '/api/reviews/students/%d' % student, oe)[1]
expect('nhà tuyển dụng khác vẫn thấy đánh giá, không thấy chuyện báo cáo',
       others['count'] == after['count'] and others['items'][0]['reportState'] is None and others['items'][0]['reportReason'] is None)
kept = t('quản trị viên giữ lại đánh giá', 'POST', '/api/admin/reviews/%d/keep' % r1['id'], ad, {'reason': 'Danh gia hop le'})
expect('tình trạng: giữ lại', kept['reportState'] == 'kept' and kept['hidden'] is False, kept['reportState'])
t('xử lý lần hai bị chặn', 'POST', '/api/admin/reviews/%d/hide' % r1['id'], ad, {'reason': 'x'}, expect=400)
mine = [r for r in call('GET', '/api/student/reviews', st)[1]['received']['items'] if r['id'] == r1['id']]
expect('sinh viên thấy kết quả kèm ghi chú, đánh giá vẫn tính điểm', mine and mine[0]['reportState'] == 'kept' and mine[0]['reportNote'] == 'Danh gia hop le', mine)
wait_for('sinh viên nhận thông báo kết quả', lambda: notes(st, 'review_report_kept', 'Tin thu danh gia'))
expect('nằm ở tab "giữ lại", không còn ở "chờ xử lý"', r1['id'] in reported('kept') and r1['id'] not in reported('pending'))

print('== Nhà tuyển dụng báo cáo đánh giá về mình, quản trị viên gỡ')
rep = t('nhà tuyển dụng báo cáo', 'POST', '/api/employer/reviews/%d/report' % r2['id'], em, {'reason': 'Sinh vien nay chua tung lam o day'})
expect('nhà tuyển dụng không thấy tên sinh viên viết', rep['reportState'] == 'pending' and rep['authorName'] is None, rep['authorName'])
t('gỡ đánh giá bị báo cáo', 'POST', '/api/admin/reviews/%d/hide' % r2['id'], ad, {'reason': 'Noi dung khong phu hop'})
public = call('GET', '/api/companies/%d/reviews' % employer)[1]
expect('trang công ty không còn đánh giá đó, điểm tính lại', public['count'] == before_company['count']
       and public['average'] == before_company['average'], (public['count'], public['average']))
given = [g for g in call('GET', '/api/student/reviews', st)[1]['given'] if g['id'] == r2['id']]
expect('người viết thấy đánh giá đã bị gỡ kèm lý do', given and given[0]['hidden'] and given[0]['hiddenReason'], given)
wait_for('người viết nhận thông báo bị gỡ', lambda: notes(st, 'review_hidden', 'Tin thu danh gia'))
wait_for('người báo cáo nhận thông báo đã gỡ', lambda: notes(em, 'review_report_removed', 'Tin thu danh gia'))
expect('nằm ở tab "đã gỡ"', r2['id'] in reported('removed') and r2['id'] not in reported('pending'))

print('\n%s' % ('TẤT CẢ ĐỀU ĐÚNG' if fails == 0 else '%d MỤC SAI' % fails))
sys.exit(1 if fails else 0)
