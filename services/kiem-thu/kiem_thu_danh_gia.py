"""Kiểm thử đánh giá sau khi làm việc (hai chiều) và các cơ chế chống đánh giá sai sự thật, qua API Gateway.

Chạy: python kiem_thu_danh_gia.py <nhà tuyển dụng> <nhà tuyển dụng khác> <sinh viên> <sinh viên 2> <quản trị viên> <sinh viên 3>
Nhà tuyển dụng đầu phải CÒN lượt đăng tin miễn phí (tin thử là tin thường, cần hiển thị ngay để ứng tuyển);
ba sinh viên phải đủ hồ sơ để ứng tuyển.

Thử các quy tắc:
- chưa xác nhận làm xong thì không ai đánh giá được; sinh viên tự xác nhận khi nhà tuyển dụng chưa xác nhận sau 14 ngày;
- đánh giá mù hai chiều: chỉ hiện khi cả hai bên đã đánh giá, hoặc khi hết hạn đánh giá (14 ngày sau khi làm xong);
- hai tiêu chí bắt buộc, chấm 1–2 sao phải nêu lý do tối thiểu 30 ký tự;
- sinh viên báo "chưa đi làm": đánh giá của nhà tuyển dụng tạm giữ, quản trị viên kết luận (có đi làm / chưa đi làm);
- phản hồi công khai một lần; báo cáo đánh giá; điểm trung bình chỉ tính khi có từ 3 đánh giá.
Mốc "14 ngày" được thử bằng cách lùi thời gian của lần làm việc thử trong database (psql).

Script ghi dữ liệu thật: một tin thử, ba đơn ứng tuyển được nhận và các đánh giá gắn với chúng. Chạy xong tự xóa
(xóa lần làm việc thì đánh giá gắn với nó bị xóa theo; xóa tin thì đơn bị xóa theo, lượt miễn phí được trả lại).
"""
import os
import subprocess
import sys
import time

from kiem_thu_doc import call, check, token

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


def wait_for(label, fn, seconds=15):
    start = time.time()
    while time.time() - start < seconds:
        v = fn()
        if v:
            return expect(label, True, 'sau %.1f giây: %s' % (time.time() - start, v))
        time.sleep(0.5)
    expect(label, False, 'không thấy sau %d giây' % seconds)


def notes(tok, kind, text):
    return [n['body'] for n in call('GET', '/api/notifications?limit=30', tok)[1] if n['type'] == kind and text in n['body']][:1]


def sql(statement):
    env = dict(os.environ, PGCLIENTENCODING='UTF8')
    for line in open(r'Z:\DoAnTotNghiep\services\local.properties', encoding='utf-8'):
        if line.startswith('spring.datasource.password='):
            env['PGPASSWORD'] = line.split('=', 1)[1].strip()
    subprocess.run([PSQL, '-U', 'postgres', '-d', 'viecsv', '-q', '-c', statement], env=env, capture_output=True)


def ref(aid):
    return {'applicationId': aid, 'pickId': None}


def body(aid, rating, c1=4, c2=4, comment=None):
    return dict(ref(aid), rating=rating, criterion1=c1, criterion2=c2, comment=comment)


def pending(tok, role, aid):
    return [p for p in call('GET', '/api/%s/reviews' % role, tok)[1]['pending'] if p['kind'] == 'application' and p['id'] == aid]


def wait_work(tok, role, aid):
    # Lần làm việc tới review-service qua sự kiện Kafka (recruitment.work) nên có thể trễ một chút
    for _ in range(30):
        mine = pending(tok, role, aid)
        if mine:
            return mine[0]
        time.sleep(0.5)
    return None


employer, other_employer, s1, s2, admin, s3 = (int(x) for x in sys.argv[1:7])
em, oe, st, st2, ad, st3 = (token(employer, 'employer'), token(other_employer, 'employer'), token(s1, 'student'),
                            token(s2, 'student'), token(admin, 'admin'), token(s3, 'student'))
LONG = 'Nghi lam ba buoi lien tiep ma khong bao truoc, quan phai goi nguoi khac thay.'

before_student = call('GET', '/api/reviews/students/%d' % s1, em)[1]
before_company = call('GET', '/api/companies/%d/reviews' % employer)[1]
job_id = None
try:
    print('== Chuẩn bị: đăng tin, ba sinh viên ứng tuyển')
    category = call('GET', '/api/categories')[1][0]['id']
    job = t('đăng tin thử', 'POST', '/api/employer/jobs', em, {
        'title': 'Tin thu danh gia', 'categoryId': category, 'city': 'Hà Nội', 'address': 'Số 1 đường thử',
        'latitude': None, 'longitude': None, 'salaryMin': 20000, 'salaryMax': 25000, 'salaryUnit': 'hour',
        'employmentType': 'part_time', 'tier': 'standard', 'cvRequired': False, 'shifts': ['morning'], 'slots': 3,
        'deadline': '2030-01-01', 'description': 'Tin thử, sẽ bị xóa.', 'requirements': '', 'benefits': ''}, expect=201)
    job_id = job['id']
    approved = t('duyệt tin', 'POST', '/api/admin/jobs/%d/approve' % job_id, ad)
    if approved['status'] != 'approved':
        sys.exit('Tài khoản %d hết lượt miễn phí nên tin thử đang chờ thanh toán; không thử tiếp được.' % employer)
    a = t('sinh viên 1 ứng tuyển', 'POST', '/api/student/applications', st, {'jobId': job_id, 'message': None}, expect=201)['id']
    b = t('sinh viên 2 ứng tuyển', 'POST', '/api/student/applications', st2, {'jobId': job_id, 'message': None}, expect=201)['id']
    c = t('sinh viên 3 ứng tuyển', 'POST', '/api/student/applications', st3, {'jobId': job_id, 'message': None}, expect=201)['id']

    print('== Chưa được nhận, chưa xác nhận làm xong thì chưa đánh giá được')
    t('đánh giá đơn chưa nhận', 'POST', '/api/employer/reviews', em, body(a, 5), expect=404)
    for aid in (a, b, c):
        t('nhận ứng viên %d' % aid, 'POST', '/api/employer/applications/%d/review' % aid, em, {'decision': 'accepted', 'feedback': None})
    p = wait_work(em, 'employer', a)
    expect('nhà tuyển dụng: có trong danh sách, chưa đánh giá được', p and p['ready'] is False and p['doneBy'] is None, p)
    status, v = call('POST', '/api/employer/reviews', em, body(a, 4))
    expect('nhà tuyển dụng đánh giá khi chưa xác nhận bị chặn', status == 403 and v.get('code') == 'WORK_NOT_CONFIRMED', (status, v))
    status, v = call('POST', '/api/student/reviews', st, body(a, 5))
    expect('sinh viên đánh giá cũng bị chặn', status == 403 and v.get('code') == 'WORK_NOT_CONFIRMED', (status, v))
    p = wait_work(st, 'student', a)
    expect('sinh viên: chưa tự xác nhận được, biết ngày tự xác nhận', p and not p['canSelfConfirm'] and p['selfConfirmFrom'], p)
    status, v = call('POST', '/api/student/reviews/confirm', st, ref(a))
    expect('sinh viên tự xác nhận khi chưa đủ 14 ngày bị chặn', status == 400 and v.get('code') == 'SELF_CONFIRM_TOO_EARLY', (status, v))

    print('== Nhà tuyển dụng xác nhận làm xong')
    t('thiếu thông tin lần làm việc', 'POST', '/api/employer/reviews/confirm', em, ref(None), expect=400)
    t('nhà tuyển dụng khác xác nhận hộ', 'POST', '/api/employer/reviews/confirm', oe, ref(a), expect=404)
    e = t('nhà tuyển dụng xác nhận làm xong', 'POST', '/api/employer/reviews/confirm', em, ref(a))
    expect('đánh giá được, có hạn đánh giá', e['ready'] is True and e['doneBy'] == 'employer' and e['deadline'], e)
    t('xác nhận lại lần nữa không lỗi', 'POST', '/api/employer/reviews/confirm', em, ref(a))
    wait_for('sinh viên nhận thông báo, được nhắc nếu chưa đi làm', lambda: notes(st, 'work_confirmed', 'Tôi chưa đi làm'))
    p = pending(st, 'student', a)[0]
    expect('sinh viên được hỏi có đi làm không (phản đối được)', p['ready'] and p['canDispute'], p)

    print('== Nội dung đánh giá: tiêu chí bắt buộc, chấm thấp phải nêu lý do')
    t('thiếu số sao', 'POST', '/api/employer/reviews', em, dict(body(a, 4), rating=None), expect=400)
    t('thiếu tiêu chí', 'POST', '/api/employer/reviews', em, dict(body(a, 4), criterion1=None), expect=400)
    t('tiêu chí ngoài 1-5', 'POST', '/api/employer/reviews', em, body(a, 4, c2=0), expect=400)
    status, v = call('POST', '/api/employer/reviews', em, body(a, 2, comment='Khong tot'))
    expect('chấm 2 sao với nhận xét ngắn bị chặn', status == 400 and v.get('code') == 'COMMENT_REQUIRED', (status, v))
    t('nhà tuyển dụng khác đánh giá hộ', 'POST', '/api/employer/reviews', oe, body(a, 4), expect=404)
    r1 = t('nhà tuyển dụng đánh giá 4 sao (đúng giờ 5, thái độ 4)', 'POST', '/api/employer/reviews', em,
           body(a, 4, 5, 4, '  Di lam dung gio  '), expect=201)
    expect('lưu đủ tiêu chí, bỏ khoảng trắng thừa', r1['criterion1'] == 5 and r1['criterion2'] == 4 and r1['comment'] == 'Di lam dung gio', r1)
    expect('chưa công bố, có ngày tự công bố', r1['published'] is False and r1['publishAt'], (r1['published'], r1['publishAt']))
    t('đánh giá lần hai bị chặn', 'POST', '/api/employer/reviews', em, body(a, 5), expect=409)

    print('== Mù hai chiều: bên kia chưa đánh giá thì chưa ai thấy')
    wait_for('sinh viên được báo có đánh giá, không lộ số sao', lambda: [n for n in notes(st, 'review_received', 'Tin thu danh gia') if 'sao' not in n])
    board = call('GET', '/api/student/reviews', st)[1]
    expect('sinh viên chưa thấy đánh giá trong "đánh giá nhận được"', not [r for r in board['received']['items'] if r['id'] == r1['id']])
    expect('sinh viên biết bên kia đã đánh giá', pending(st, 'student', a)[0]['partnerReviewed'] is True)
    others = call('GET', '/api/reviews/students/%d' % s1, oe)[1]
    expect('nhà tuyển dụng khác chưa thấy, điểm chưa đổi', others['count'] == before_student['count'], others['count'])
    t('sinh viên chưa báo cáo được đánh giá chưa công bố', 'POST', '/api/student/reviews/%d/report' % r1['id'], st,
      {'reason': 'Danh gia nay khong dung su that'}, expect=404)
    t('sinh viên chưa phản hồi được đánh giá chưa công bố', 'POST', '/api/student/reviews/%d/reply' % r1['id'], st,
      {'content': 'Cam on quan'}, expect=404)

    print('== Sinh viên báo "chưa đi làm", quản trị viên kết luận có đi làm')
    t('lời giải thích quá ngắn', 'POST', '/api/student/reviews/dispute', st, dict(ref(a), note='Chua'), expect=400)
    t('sinh viên khác phản đối hộ', 'POST', '/api/student/reviews/dispute', st2, dict(ref(a), note='Toi chua di lam buoi nao'), expect=404)
    d = t('sinh viên 1 báo chưa đi làm', 'POST', '/api/student/reviews/dispute', st, dict(ref(a), note='Quan bao huy ca, toi chua lam buoi nao'))
    expect('đang chờ quản trị viên, chưa đánh giá được', d['disputeState'] == 'pending' and d['ready'] is False, d)
    t('báo lần hai bị chặn', 'POST', '/api/student/reviews/dispute', st, dict(ref(a), note='Quan bao huy ca, toi chua lam'), expect=400)
    status, v = call('POST', '/api/student/reviews', st, body(a, 5))
    expect('đang tranh chấp thì sinh viên chưa đánh giá được', status == 409 and v.get('code') == 'WORK_DISPUTED', (status, v))
    given = [g for g in call('GET', '/api/employer/reviews', em)[1]['given'] if g['id'] == r1['id']][0]
    expect('nhà tuyển dụng thấy đánh giá của mình đang tạm giữ', given['held'] is True and given['published'] is False, given['held'])
    wait_for('nhà tuyển dụng được báo', lambda: notes(em, 'work_disputed', 'Tin thu danh gia'))
    wait_for('quản trị viên được báo', lambda: notes(ad, 'work_disputed', 'Quan bao huy ca'))
    disputes = {x['workId']: x for x in call('GET', '/api/admin/reviews/disputes?state=pending', ad)[1] if x['context'] == 'Tin thu danh gia'}
    dw = [x for x in disputes.values() if x['studentId'] == s1]
    expect('quản trị viên thấy tranh chấp kèm đánh giá đang tạm giữ', dw and dw[0]['employerReview'] and dw[0]['employerReview']['id'] == r1['id'], dw)
    t('nhà tuyển dụng không xem được tranh chấp', 'GET', '/api/admin/reviews/disputes', em, expect=403)
    t('thiếu kết luận', 'POST', '/api/admin/reviews/disputes/%d/resolve' % dw[0]['workId'], ad, {'note': 'x'}, expect=400)
    res = t('quản trị viên kết luận: có đi làm', 'POST', '/api/admin/reviews/disputes/%d/resolve' % dw[0]['workId'], ad,
            {'worked': True, 'note': 'Co bang cham cong'})
    expect('đã kết luận', res['result'] == 'worked', res['result'])
    t('kết luận lần hai bị chặn', 'POST', '/api/admin/reviews/disputes/%d/resolve' % dw[0]['workId'], ad, {'worked': False}, expect=404)
    wait_for('sinh viên được báo kết quả', lambda: notes(st, 'dispute_resolved', 'Co bang cham cong'))
    p = pending(st, 'student', a)[0]
    expect('sinh viên đánh giá được, không phản đối được nữa', p['ready'] and not p['canDispute'] and p['disputeState'] == 'worked', p)

    print('== Sinh viên đánh giá lại: hai đánh giá cùng công bố')
    r2 = t('sinh viên đánh giá 5 sao', 'POST', '/api/student/reviews', st, body(a, 5, 5, 5, 'Tra luong dung hen'), expect=201)
    expect('công bố ngay vì hai bên đã đánh giá', r2['published'] is True, r2['published'])
    wait_for('nhà tuyển dụng được báo đã công bố', lambda: notes(em, 'review_published', 'Tin thu danh gia'))
    after = t('nhà tuyển dụng khác xem đánh giá về sinh viên', 'GET', '/api/reviews/students/%d' % s1, oe)
    expect('thêm đúng một đánh giá, có tên người viết', after['count'] == before_student['count'] + 1
           and [i for i in after['items'] if i['id'] == r1['id'] and i['authorName']], after['count'])
    expect('dưới 3 đánh giá thì không tính điểm',
           (after['average'] is None) == (after['count'] < 3), (after['count'], after['average']))
    t('chính sinh viên xem được', 'GET', '/api/reviews/students/%d' % s1, st)
    t('sinh viên khác không xem được', 'GET', '/api/reviews/students/%d' % s1, st2, expect=403)
    t('khách không xem được', 'GET', '/api/reviews/students/%d' % s1, None, expect=401)
    rows = [x for x in call('GET', '/api/employer/jobs/%d/applications' % job_id, em)[1]['applicants'] if x['id'] == a]
    expect('danh sách ứng viên có số lượt và điểm khớp', rows and rows[0]['reviewCount'] == after['count'] and rows[0]['rating'] == after['average'],
           (rows[0]['rating'], rows[0]['reviewCount']) if rows else rows)
    public = t('trang công ty: ai cũng xem được', 'GET', '/api/companies/%d/reviews' % employer, None)
    mine = [i for i in public['items'] if i['id'] == r2['id']]
    expect('thêm đúng một đánh giá, không lộ tên sinh viên', public['count'] == before_company['count'] + 1
           and mine and mine[0]['authorName'] is None and mine[0]['authorId'] is None, public['count'])
    expect('điểm và tiêu chí chỉ có khi đủ 3 đánh giá', (public['average'] is None) == (public['count'] < 3)
           and (public['criterion1'] is None) == (len([i for i in public['items'] if i['criterion1']]) < 3), public)

    print('== Phản hồi công khai')
    t('phản hồi quá ngắn', 'POST', '/api/student/reviews/%d/reply' % r1['id'], st, {'content': 'ok'}, expect=400)
    t('sinh viên khác phản hồi hộ', 'POST', '/api/student/reviews/%d/reply' % r1['id'], st2, {'content': 'Cam on quan nhieu'}, expect=404)
    t('người viết tự phản hồi đánh giá của mình', 'POST', '/api/employer/reviews/%d/reply' % r1['id'], em, {'content': 'Cam on ban nhieu'}, expect=404)
    rp = t('sinh viên phản hồi', 'POST', '/api/student/reviews/%d/reply' % r1['id'], st, {'content': '  Cam on quan da nhan xet  '})
    expect('lưu phản hồi', rp['reply'] == 'Cam on quan da nhan xet' and rp['repliedAt'], rp['reply'])
    t('phản hồi lần hai bị chặn', 'POST', '/api/student/reviews/%d/reply' % r1['id'], st, {'content': 'Sua lai phan hoi'}, expect=409)
    seen = [i for i in call('GET', '/api/reviews/students/%d' % s1, oe)[1]['items'] if i['id'] == r1['id']]
    expect('người khác thấy phản hồi dưới đánh giá', seen and seen[0]['reply'] == 'Cam on quan da nhan xet')
    wait_for('người viết được báo có phản hồi', lambda: notes(em, 'review_reply', 'Tin thu danh gia'))
    t('nhà tuyển dụng phản hồi đánh giá về doanh nghiệp', 'POST', '/api/employer/reviews/%d/reply' % r2['id'], em, {'content': 'Cam on ban da lam viec'})
    public = call('GET', '/api/companies/%d/reviews' % employer)[1]
    expect('trang công ty có phản hồi của nhà tuyển dụng', [i for i in public['items'] if i['id'] == r2['id'] and i['reply']])

    print('== Báo cáo đánh giá (đánh giá bịa đặt, lăng mạ) vẫn như cũ')


    def reported(state):
        return {r['id']: r for r in call('GET', '/api/admin/reviews?state=' + state, ad)[1]}


    expect('đánh giá chưa ai báo cáo không nằm ở danh sách chờ', not ({r1['id'], r2['id']} & set(reported('pending'))))
    t('gỡ đánh giá chưa bị báo cáo', 'POST', '/api/admin/reviews/%d/hide' % r2['id'], ad, {'reason': 'x'}, expect=404)
    t('lý do quá ngắn', 'POST', '/api/student/reviews/%d/report' % r1['id'], st, {'reason': 'sai'}, expect=400)
    rep = t('sinh viên báo cáo', 'POST', '/api/student/reviews/%d/report' % r1['id'], st, {'reason': 'Toi di lam day du, khong nghi buoi nao'})
    expect('chờ quản trị viên xem', rep['reportState'] == 'pending', rep['reportState'])
    t('báo cáo lần hai bị chặn', 'POST', '/api/student/reviews/%d/report' % r1['id'], st, {'reason': 'Bao cao them lan nua cho chac'}, expect=409)
    kept = t('quản trị viên giữ lại', 'POST', '/api/admin/reviews/%d/keep' % r1['id'], ad, {'reason': 'Danh gia hop le'})
    expect('tình trạng: giữ lại', kept['reportState'] == 'kept' and kept['hidden'] is False)
    t('nhà tuyển dụng báo cáo', 'POST', '/api/employer/reviews/%d/report' % r2['id'], em, {'reason': 'Sinh vien nay chua tung lam o day'})
    t('quản trị viên gỡ', 'POST', '/api/admin/reviews/%d/hide' % r2['id'], ad, {'reason': 'Noi dung khong phu hop'})
    public = call('GET', '/api/companies/%d/reviews' % employer)[1]
    expect('trang công ty không còn đánh giá đó', public['count'] == before_company['count'], public['count'])
    wait_for('người viết được báo bị gỡ', lambda: notes(st, 'review_hidden', 'Tin thu danh gia'))

    print('== Sinh viên 2 báo chưa đi làm, quản trị viên kết luận đúng là chưa đi làm')
    t('nhà tuyển dụng xác nhận làm xong cho sinh viên 2', 'POST', '/api/employer/reviews/confirm', em, ref(b))
    rb = t('nhà tuyển dụng đánh giá 1 sao kèm lý do', 'POST', '/api/employer/reviews', em, body(b, 1, 1, 1, LONG), expect=201)
    t('sinh viên 2 báo chưa đi làm', 'POST', '/api/student/reviews/dispute', st2, dict(ref(b), note='Toi chua tung di lam o quan nay'))
    wb = [x for x in call('GET', '/api/admin/reviews/disputes', ad)[1] if x['studentId'] == s2 and x['context'] == 'Tin thu danh gia'][0]
    t('quản trị viên kết luận: chưa đi làm', 'POST', '/api/admin/reviews/disputes/%d/resolve' % wb['workId'], ad, {'worked': False, 'note': None})
    given = [g for g in call('GET', '/api/employer/reviews', em)[1]['given'] if g['id'] == rb['id']][0]
    expect('đánh giá 1 sao của nhà tuyển dụng bị gỡ', given['hidden'] is True and given['hiddenReason'], given['hiddenReason'])
    expect('không còn trong danh sách chờ của sinh viên 2', not pending(st2, 'student', b))
    status, v = call('POST', '/api/student/reviews', st2, body(b, 5))
    expect('sinh viên 2 không đánh giá được nữa', status == 400, (status, v))
    expect('đánh giá bị gỡ không hiện ở hồ sơ sinh viên 2',
           not [i for i in call('GET', '/api/reviews/students/%d' % s2, oe)[1]['items'] if i['id'] == rb['id']])
    expect('nằm ở tab tranh chấp đã xử lý', [x for x in call('GET', '/api/admin/reviews/disputes?state=resolved', ad)[1] if x['workId'] == wb['workId']])
    wait_for('nhà tuyển dụng được báo kết quả', lambda: notes(em, 'dispute_resolved', 'chưa đi làm'))

    print('== Sinh viên 3: nhà tuyển dụng không xác nhận sau 14 ngày thì sinh viên tự xác nhận')
    wait_work(st3, 'student', c)
    sql("update review.works set since = since - interval '15 days' where kind = 'application' and source_id = %d" % c)
    p = pending(st3, 'student', c)[0]
    expect('sinh viên 3 tự xác nhận được', p['canSelfConfirm'] is True, p)
    sc = t('sinh viên 3 bấm "Tôi đã làm xong"', 'POST', '/api/student/reviews/confirm', st3, ref(c))
    expect('đã làm xong do sinh viên xác nhận, đánh giá được', sc['doneBy'] == 'student' and sc['ready'] and not sc['canDispute'], sc)
    wait_for('nhà tuyển dụng được báo', lambda: notes(em, 'work_self_confirmed', 'Tin thu danh gia'))
    rc = t('nhà tuyển dụng đánh giá sinh viên 3', 'POST', '/api/employer/reviews', em, body(c, 3, 3, 4, None), expect=201)
    expect('chưa công bố (sinh viên 3 chưa đánh giá)', rc['published'] is False)

    print('== Hết hạn đánh giá: đánh giá tự công bố, bên còn lại không viết được nữa')
    sql("update review.works set student_done_at = student_done_at - interval '15 days' where kind = 'application' and source_id = %d" % c)
    seen = [i for i in call('GET', '/api/reviews/students/%d' % s3, oe)[1]['items'] if i['id'] == rc['id']]
    expect('đánh giá của nhà tuyển dụng đã hiện', bool(seen))
    status, v = call('POST', '/api/student/reviews', st3, body(c, 5))
    expect('sinh viên 3 hết hạn đánh giá', status == 400 and v.get('code') == 'REVIEW_CLOSED', (status, v))
    expect('không còn nhắc sinh viên 3 đánh giá', not pending(st3, 'student', c))
finally:
    sql("delete from review.works where context like 'Tin thu danh gia%'")
    if job_id:
        sql('delete from recruitment.jobs where id = %d' % job_id)
    print('    Đã xóa tin thử, đơn ứng tuyển, lần làm việc và đánh giá thử.')

print('\n%s' % ('TẤT CẢ ĐỀU ĐÚNG' if fails == 0 else '%d MỤC SAI' % fails))
sys.exit(1 if fails else 0)
