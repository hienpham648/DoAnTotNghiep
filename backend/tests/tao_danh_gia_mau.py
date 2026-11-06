"""Tạo dữ liệu mẫu: vài đánh giá bị báo cáo, để quản trị viên xem thử mục "Đánh giá bị báo cáo".

Đánh giá một chiều (từ 02/11/2026): nhà tuyển dụng đánh giá sinh viên, sinh viên báo cáo đánh giá từ 3 sao trở xuống
mà mình thấy sai sự thật. Dùng các tài khoản thật đã có: sinh viên ứng tuyển một tin đang tuyển, nhà tuyển dụng nhận,
xác nhận đã làm xong và chấm 3 sao (chấm 1 đến 2 sao phải kèm ảnh nên script không dùng), rồi sinh viên báo cáo.
Mọi bước đi qua API như người dùng thật, nên các tài khoản này sẽ có thêm đơn ứng tuyển, đánh giá và thông báo thật.
"""
import sys

from kiem_thu_doc import call, token

VUA_SU_KIEN, KHO_SHOPPE = 15, 38

# (sinh viên, nhà tuyển dụng, nhận xét của nhà tuyển dụng khi chấm 3 sao, lý do sinh viên báo cáo)
CASES = [
    (26, VUA_SU_KIEN, 'Hay đi trễ, có hôm báo nghỉ sát giờ làm khiến bên mình không kịp tìm người thay.',
     'Em chỉ xin nghỉ đúng một buổi vì bị sốt và đã báo trước một ngày qua tin nhắn. Các buổi còn lại em đều có mặt đúng giờ.'),
    (34, KHO_SHOPPE, 'Đóng hàng còn chậm, nhiều lần phải nhắc mới làm đúng quy trình.',
     'Em làm đúng quy trình được hướng dẫn, trưởng ca chưa từng nhắc em lần nào. Em có tin nhắn xác nhận của trưởng ca.'),
    (13, KHO_SHOPPE, 'Làm được hai buổi rồi tự ý bỏ việc, không báo lại.',
     'Em làm đủ ba tuần theo thỏa thuận và đã bàn giao ca cuối với trưởng ca. Có lẽ bên kho nhầm em với bạn khác.'),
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
for student, company, comment, reason in CASES:
    st, em = token(student, 'student'), token(company, 'employer')
    app_id, title = engage(student, company)
    if app_id is None:
        print('BỎ QUA sinh viên %d - nhà tuyển dụng %d: không tạo được lần làm việc (hồ sơ thiếu hoặc đã ứng tuyển hết các tin)' % (student, company))
        continue
    # Nhà tuyển dụng xác nhận đã làm xong thì mới đánh giá được
    assert call('POST', '/api/employer/reviews/confirm', em, {'applicationId': app_id, 'pickId': None})[0] == 200
    status, r1 = call('POST', '/api/employer/reviews', em,
                      {'applicationId': app_id, 'pickId': None, 'rating': 3, 'criterion1': 3, 'criterion2': 3, 'comment': comment})
    assert status == 201, (status, r1)
    status, v = call('POST', '/api/student/reviews/%d/report' % r1['id'], st, {'reason': reason})
    assert status == 200, (status, v)
    made += 1
    print('OK  %-34s | sinh viên báo cáo đánh giá 3 sao | tin: %s' % ('%s - %s' % (r1['subjectName'], r1['authorName']), title))

print()
print('Đã tạo %d / %d đánh giá bị báo cáo.' % (made, len(CASES)))
sys.exit(0 if made else 1)
