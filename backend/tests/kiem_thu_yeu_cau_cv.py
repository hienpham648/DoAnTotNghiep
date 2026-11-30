"""Kiểm thử "yêu cầu CV" của tin tuyển dụng qua API Gateway: lọc, đăng tin, chặn ứng tuyển khi thiếu CV.

Chạy: python kiem_thu_yeu_cau_cv.py <nhà tuyển dụng> <quản trị viên> <sinh viên 1> <sinh viên 2> ...
Cần ít nhất một sinh viên đủ hồ sơ; script tự tìm trong danh sách một bạn chưa có CV và một bạn đã có CV
(thiếu loại nào thì bỏ qua phần kiểm tra đó và báo rõ).
Script ghi dữ liệu thật: hai tin thử tên bắt đầu bằng "Tin thu yeu cau CV" và đơn ứng tuyển vào đó; xóa bằng
    delete from recruitment.jobs where title like 'Tin thu yeu cau CV%';
Tin thử là tin thường: nhà tuyển dụng phải còn lượt đăng tin miễn phí thì tin mới hiển thị ngay sau khi duyệt
và thử ứng tuyển được; hết lượt thì tin chờ thanh toán và phần ứng tuyển được bỏ qua.
"""
import sys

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


employer, admin = int(sys.argv[1]), int(sys.argv[2])
students = [int(x) for x in sys.argv[3:]]
em, ad = token(employer, 'employer'), token(admin, 'admin')

print('== Lọc theo yêu cầu CV')
everything = call('GET', '/api/jobs?limit=100')[1]
none = call('GET', '/api/jobs?limit=100&cvRequired=false')[1]
need = call('GET', '/api/jobs?limit=100&cvRequired=true')[1]
expect('việc không cần CV: không lẫn tin yêu cầu CV', none and all(not j['cvRequired'] for j in none), len(none))
expect('tin yêu cầu CV: chỉ gồm tin yêu cầu CV', need and all(j['cvRequired'] for j in need), len(need))
expect('hai nhóm cộng lại bằng tất cả', len(none) + len(need) == len(everything), (len(none), len(need), len(everything)))
paged = call('GET', '/api/jobs/page?cvRequired=false')[1]
expect('API phân trang lọc giống vậy', paged['total'] == len(none) and all(not j['cvRequired'] for j in paged['items']), paged['total'])
combo = call('GET', '/api/jobs?limit=100&cvRequired=false&tier=urgent')[1]
expect('kết hợp với bộ lọc khác', all(not j['cvRequired'] and j['tier'] == 'urgent' for j in combo), len(combo))

print('== Đăng tin')
category = call('GET', '/api/categories')[1][0]['id']


def new_job(name, cv):
    body = {'title': 'Tin thu yeu cau CV ' + name, 'categoryId': category, 'city': 'Hà Nội', 'address': 'Số 1 đường thử',
            'latitude': None, 'longitude': None, 'salaryMin': 20000, 'salaryMax': 25000, 'salaryUnit': 'hour', 'hoursPerShift': 4, 'daysMin': 3, 'daysMax': 5,
            'employmentType': 'part_time', 'tier': 'standard', 'shifts': ['morning'], 'slots': 5, 'deadline': HAN_NOP,
            'description': 'Tin thử, sẽ bị xóa.', 'requirements': '', 'benefits': ''}
    if cv is not None:
        body['cvRequired'] = cv
    return t('đăng tin %s (cvRequired=%s)' % (name, cv), 'POST', '/api/employer/jobs', em, body, expect=201)


a = new_job('A', True)
b = new_job('B', None)
expect('tin A yêu cầu CV', a['cvRequired'] is True)
expect('không gửi thì là việc không cần CV', b['cvRequired'] is False)

print('== Ứng tuyển tin yêu cầu CV')
ra = t('duyệt tin A', 'POST', '/api/admin/jobs/%d/approve' % a['id'], ad)
if ra['status'] != 'approved':
    print('BỎ QUA phần ứng tuyển: tài khoản %d hết lượt miễn phí nên tin thử đang chờ thanh toán' % employer)
else:
    without_cv = with_cv = None
    for sid in students:
        tok = token(sid, 'student')
        prof = call('GET', '/api/student/profile', tok)[1]
        if prof.get('cvFileName'):
            with_cv = with_cv or tok
        else:
            without_cv = without_cv or tok
    if without_cv:
        status, v = call('POST', '/api/student/applications', without_cv, {'jobId': a['id'], 'message': None})
        if status == 403 and v.get('code') == 'PROFILE_INCOMPLETE':
            print('BỎ QUA: sinh viên chưa có CV cũng chưa đủ hồ sơ nên bị chặn từ bước trước')
        else:
            expect('sinh viên chưa có CV bị chặn, mã CV_REQUIRED', status == 403 and v.get('code') == 'CV_REQUIRED', (status, v))
    else:
        print('BỎ QUA: không có sinh viên nào chưa có CV để thử')
    if with_cv:
        status, v = call('POST', '/api/student/applications', with_cv, {'jobId': a['id'], 'message': None})
        if status == 403 and v.get('code') == 'PROFILE_INCOMPLETE':
            print('BỎ QUA: sinh viên có CV nhưng chưa đủ hồ sơ')
        else:
            expect('sinh viên có CV ứng tuyển được', status == 201 and v.get('cvFileName'), (status, str(v)[:60]))
    else:
        print('BỎ QUA: không có sinh viên nào đã có CV để thử')

print('\n%s' % ('TẤT CẢ ĐỀU ĐÚNG' if fails == 0 else '%d MỤC SAI' % fails))
sys.exit(1 if fails else 0)
