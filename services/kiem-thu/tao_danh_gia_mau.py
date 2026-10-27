"""Tạo dữ liệu mẫu: vài đánh giá bị báo cáo, để quản trị viên xem thử mục "Đánh giá bị báo cáo".

Dùng các tài khoản thật đã có: sinh viên ứng tuyển một tin đang tuyển, nhà tuyển dụng nhận và xác nhận
đã làm xong, hai bên đánh giá nhau, sau đó một bên báo cáo đánh giá về mình. Mọi bước đi qua API như người dùng thật,
nên các tài khoản này sẽ có thêm đơn ứng tuyển, đánh giá và thông báo thật.
"""
import sys

from kiem_thu_doc import call, token

VUA_SU_KIEN, KHO_SHOPPE = 15, 38

# (sinh viên, nhà tuyển dụng, đánh giá của nhà tuyển dụng, đánh giá của sinh viên hoặc None, ai báo cáo, lý do)
CASES = [
    (26, VUA_SU_KIEN,
     (2, 'Hay đi trễ, có hôm báo nghỉ sát giờ làm khiến bên mình không kịp tìm người thay.'),
     None,
     'student', 'Em chỉ xin nghỉ đúng một buổi vì bị sốt và đã báo trước một ngày qua tin nhắn. Các buổi còn lại em đều có mặt đúng giờ.'),
    (34, KHO_SHOPPE,
     (5, 'Làm việc cẩn thận, đóng hàng nhanh và ít sai sót.'),
     (1, 'Trả lương chậm gần một tháng, quản lý hay quát nhân viên trước mặt mọi người.'),
     'employer', 'Kho đã chuyển lương đúng ngày 5 hằng tháng, có sao kê chuyển khoản. Nội dung về quản lý là không đúng sự thật.'),
    (13, KHO_SHOPPE,
     (1, 'Làm được hai buổi rồi tự ý bỏ việc, không báo lại.'),
     (4, 'Công việc đúng mô tả, kho sạch sẽ, anh chị hướng dẫn nhiệt tình.'),
     'student', 'Em làm đủ ba tuần theo thỏa thuận và đã bàn giao ca cuối với trưởng ca. Có lẽ bên kho nhầm em với bạn khác.'),
]


def open_jobs(company):
    return [j for j in call('GET', '/api/jobs?limit=100')[1] if j['companyId'] == company]


def engage(student, company):
    """Sinh viên ứng tuyển một tin đang tuyển của công ty và được nhận. Trả về (mã đơn, tên tin)."""
    st, em = token(student, 'student'), token(company, 'employer')
    for job in open_jobs(company):
        status, app = call('POST', '/api/student/applications', st, {'jobId': job['id'], 'message': 'Em muốn ứng tuyển vị trí này ạ.'})
        if status != 201:
            continue  # đã ứng tuyển tin này rồi, tin yêu cầu CV... thì thử tin khác
        status, v = call('POST', '/api/employer/applications/%d/review' % app['id'], em, {'decision': 'accepted', 'feedback': None})
        if status == 200:
            return app['id'], job['title']
    return None, None


made = 0
for student, company, by_employer, by_student, reporter, reason in CASES:
    st, em = token(student, 'student'), token(company, 'employer')
    app_id, title = engage(student, company)
    if app_id is None:
        print('BỎ QUA sinh viên %d - nhà tuyển dụng %d: không tạo được lần làm việc (hồ sơ thiếu hoặc đã ứng tuyển hết các tin)' % (student, company))
        continue
    # Nhà tuyển dụng xác nhận đã làm xong thì hai bên mới đánh giá được
    assert call('POST', '/api/employer/reviews/confirm', em, {'applicationId': app_id, 'pickId': None})[0] == 200
    status, r1 = call('POST', '/api/employer/reviews', em,
                      {'applicationId': app_id, 'pickId': None, 'rating': by_employer[0], 'criterion1': by_employer[0], 'criterion2': by_employer[0], 'comment': by_employer[1]})
    assert status == 201, (status, r1)
    target = r1
    if by_student:
        status, r2 = call('POST', '/api/student/reviews', st,
                          {'applicationId': app_id, 'pickId': None, 'rating': by_student[0], 'criterion1': by_student[0], 'criterion2': by_student[0], 'comment': by_student[1]})
        assert status == 201, (status, r2)
        if reporter == 'employer':
            target = r2
    role, tok = ('student', st) if reporter == 'student' else ('employer', em)
    status, v = call('POST', '/api/%s/reviews/%d/report' % (role, target['id']), tok, {'reason': reason})
    assert status == 200, (status, v)
    made += 1
    print('OK  %-34s | %s báo cáo đánh giá %d sao | tin: %s' % (
        '%s ↔ %s' % (r1['subjectName'], r1['authorName']),
        'sinh viên' if reporter == 'student' else 'nhà tuyển dụng', target['rating'], title))

print('\nĐã tạo %d / %d đánh giá bị báo cáo.' % (made, len(CASES)))
sys.exit(0 if made else 1)
