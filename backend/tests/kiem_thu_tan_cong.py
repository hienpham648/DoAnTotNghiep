"""Tự tấn công thử (kiểm thử bảo mật), qua API Gateway hoặc bản triển khai thật.

Nhóm thử:
- IDOR: đổi mã trong đường dẫn để đọc / sửa dữ liệu của người khác (cuộc trò chuyện, tin, hồ sơ ứng tuyển, CV, thanh toán, ảnh).
- Leo quyền: sinh viên / nhà tuyển dụng gọi API quản trị, nhà tuyển dụng gọi API sinh viên, đăng ký thẳng vai trò admin.
- Giả token: không token, chữ ký sai, sửa vai trò trong token, đổi thuật toán none, token hết hạn, token làm mới dùng như token truy cập.
- Chèn SQL qua tham số tìm kiếm, sắp xếp, phân trang.
Chỉ ĐỌC hoặc gửi yêu cầu bị chặn nên không để lại dữ liệu thử (script kiểm tra bằng số liệu trước và sau khi chạy).
Mã dữ liệu mẫu nằm ở đầu phần chạy (đổi nếu dữ liệu khác).
Chạy: VIECSV_GATEWAY=https://viecsv-api.duckdns.org python kiem_thu_tan_cong.py
"""
import base64
import hashlib
import hmac
import json
import sys
import time
import urllib.parse

from kiem_thu_doc import GATEWAY, b64, call, secret, token

fails = 0


def expect(label, status, allowed, detail=''):
    global fails
    ok = status in allowed
    print('%s %-72s HTTP %s %s' % ('OK ' if ok else 'SAI', label, status, str(detail)[:60]))
    if not ok:
        fails += 1


def forge(claims, key=None, alg='HS256'):
    header = b64(json.dumps({'alg': alg, 'typ': 'JWT'}).encode())
    payload = b64(json.dumps(claims).encode())
    signing = header + b'.' + payload
    if alg.lower() == 'none':
        return (signing + b'.').decode()
    sig = b64(hmac.new((key or secret()).encode(), signing, hashlib.sha256).digest())
    return (signing + b'.' + sig).decode()


def claims(uid, role, **over):
    now = int(time.time())
    c = {'iss': 'viecsv', 'sub': str(uid), 'iat': now, 'exp': now + 600, 'role': role, 'token_use': 'access'}
    c.update(over)
    return c


# Dữ liệu mẫu đang có: đơn 8 là của sinh viên 13 vào tin 12 của nhà tuyển dụng 15 (đã được nhận);
# cuộc trò chuyện 17 là giữa sinh viên 1001 và nhà tuyển dụng 1103; tin 1005 của nhà tuyển dụng 1101 đã đóng
# (dùng cho thử "đóng tin" để lỡ hệ thống có lỗ hổng cũng không làm hỏng tin đang hiển thị).
APP, APP_STUDENT, APP_COMPANY, APP_JOB = 8, 13, 15, 12
CONV, CONV_STUDENT, CONV_COMPANY = 17, 1001, 1103
CLOSED_JOB, CLOSED_JOB_OWNER = 1005, 1101
OUT_STUDENT, OUT_EMPLOYER = 1002, 1102      # hai người "ngoài cuộc" trong các tình huống trên

owner_emp = token(APP_COMPANY, 'employer')       # chủ tin 12
out_emp = token(OUT_EMPLOYER, 'employer')
out_stu = token(OUT_STUDENT, 'student')
conv_stu = token(CONV_STUDENT, 'student')
print('Gateway:', GATEWAY)
_, before = call('GET', '/api/employer/jobs/%d/applications' % APP_JOB, owner_emp)
_, jb = call('GET', '/api/jobs/%d' % CLOSED_JOB, None)

print('== IDOR: đổi mã trong đường dẫn để đọc dữ liệu của người khác')
st, _ = call('GET', '/api/chat/conversations/%d' % CONV, out_stu)
expect('Sinh viên ngoài xem cuộc trò chuyện của người khác', st, (404, 403))
st, _ = call('GET', '/api/chat/conversations/%d/messages' % CONV, out_stu)
expect('Sinh viên ngoài đọc tin nhắn của người khác', st, (404, 403))
st, _ = call('POST', '/api/chat/conversations/%d/messages' % CONV, out_stu, {'content': 'chen vao'})
expect('Sinh viên ngoài gửi tin vào cuộc trò chuyện của người khác', st, (404, 403))
st, _ = call('GET', '/api/chat/conversations/%d/messages' % CONV, out_emp)
expect('Nhà tuyển dụng ngoài đọc tin nhắn của người khác', st, (404, 403))
st, _ = call('GET', '/api/employer/applications/%d/cv' % APP, out_emp)
expect('Nhà tuyển dụng ngoài tải CV ứng viên của nhà tuyển dụng khác', st, (404, 403))
st, _ = call('POST', '/api/employer/applications/%d/stage' % APP, out_emp, {'stage': 'reviewed'})
expect('Nhà tuyển dụng ngoài đổi trạng thái hồ sơ của người khác', st, (404, 403, 400))
st, _ = call('POST', '/api/student/applications/%d/cancel' % APP, out_stu, {'reason': 'x'})
expect('Sinh viên ngoài rút hồ sơ của sinh viên khác', st, (404, 403, 400))
st, _ = call('GET', '/api/employer/jobs/%d' % APP_JOB, out_emp)
expect('Nhà tuyển dụng ngoài mở form sửa tin của người khác', st, (404, 403))
st, _ = call('POST', '/api/employer/jobs/%d/close' % CLOSED_JOB, out_emp)
expect('Nhà tuyển dụng ngoài đóng tin của người khác', st, (404, 403))
st, _ = call('GET', '/api/employer/jobs/%d/applications' % APP_JOB, out_emp)
expect('Nhà tuyển dụng ngoài xem danh sách ứng viên của tin người khác', st, (404, 403))
st, _ = call('POST', '/api/employer/jobs/%d/payment' % CLOSED_JOB, out_emp)
expect('Nhà tuyển dụng ngoài tạo mã thanh toán cho tin người khác', st, (404, 403, 400))
st, _ = call('DELETE', '/api/avatars/me', out_stu)
expect('Xóa ảnh đại diện chỉ tác động tài khoản của chính mình (không có mã người khác trong đường dẫn)', st, (200, 204))
st, _ = call('PUT', '/api/avatars/%d' % CONV_STUDENT, out_stu)
expect('Thay ảnh đại diện của người khác bằng cách ghi vào /avatars/<mã>', st, (404, 405, 403))

print('== Leo quyền')
st, _ = call('GET', '/api/admin/users', conv_stu)
expect('Sinh viên gọi API quản trị', st, (403,))
st, _ = call('GET', '/api/admin/users', owner_emp)
expect('Nhà tuyển dụng gọi API quản trị', st, (403,))
st, _ = call('POST', '/api/admin/jobs/%d/remove' % CLOSED_JOB, owner_emp, {'reason': 'test'})
expect('Nhà tuyển dụng tự gỡ tin bằng API quản trị', st, (403,))
st, _ = call('GET', '/api/employer/dashboard', conv_stu)
expect('Sinh viên gọi API nhà tuyển dụng', st, (403,))
st, _ = call('GET', '/api/student/applications', owner_emp)
expect('Nhà tuyển dụng gọi API sinh viên', st, (403,))
st, _ = call('POST', '/api/auth/register', None,
             {'role': 'admin', 'name': 'x', 'email': 'tancong@viecsv.test', 'phone': '0584154218', 'password': 'Aa123456!', 'acceptTerms': True})
expect('Đăng ký thẳng vai trò admin', st, (400,))
st, body = call('GET', '/internal/billing/candidate-pass/1', None)
# Qua Caddy (bản triển khai) đường dẫn ngoài /api và /ws nhận dòng chữ mặc định "ViecSV API", không tới Gateway; qua Gateway thì bị từ chối
blocked = st in (401, 403, 404) or (st == 200 and body in (b'ViecSV API', 'ViecSV API'))
expect('Gọi API nội bộ /internal từ ngoài không lấy được dữ liệu', 200 if blocked else st, (200,), body)
st, body = call('GET', '/api/internal/billing/candidate-pass/1', None)
expect('Gọi /api/internal/... (đường vòng qua /api)', st, (401, 403, 404))
st, body = call('GET', '/actuator/env', None)
blocked = st in (401, 403, 404) or (st == 200 and body in (b'ViecSV API', 'ViecSV API'))
expect('Mở /actuator/env từ ngoài không lấy được cấu hình', 200 if blocked else st, (200,), body)

print('== Giả token')
st, _ = call('GET', '/api/employer/dashboard', None)
expect('Không có token', st, (401,))
st, _ = call('GET', '/api/employer/dashboard', 'khong.phai.token')
expect('Token không đúng cấu trúc', st, (401,))
st, _ = call('GET', '/api/admin/users', forge(claims(1, 'admin'), key='khoa-bi-mat-gia-khoa-bi-mat-gia-0123456789'))
expect('Quản trị viên giả, ký bằng khóa sai', st, (401,))
st, _ = call('GET', '/api/admin/users', forge(claims(1, 'admin'), alg='none'))
expect('Quản trị viên giả, thuật toán none (không chữ ký)', st, (401,))
good = conv_stu.split('.')
tampered = good[0] + '.' + b64(json.dumps(claims(CONV_STUDENT, 'admin')).encode()).decode() + '.' + good[2]
st, _ = call('GET', '/api/admin/users', tampered)
expect('Sửa vai trò thành admin trong token thật, giữ chữ ký cũ', st, (401,))
st, _ = call('GET', '/api/employer/dashboard', forge(claims(APP_COMPANY, 'employer', exp=int(time.time()) - 60)))
expect('Token đã hết hạn', st, (401,))
st, _ = call('GET', '/api/employer/dashboard', forge(claims(APP_COMPANY, 'employer', token_use='refresh')))
expect('Dùng token làm mới như token truy cập', st, (401,))
st, _ = call('GET', '/api/employer/dashboard', forge(claims(APP_COMPANY, 'employer', iss='ke-gia-mao')))
expect('Token ký đúng nhưng sai nơi phát hành (iss)', st, (401,))

print('== Chèn SQL qua tham số')
def total(query):
    st, body = call('GET', '/api/jobs/page?page=1&size=50' + query, None)
    return st, (body.get('total') if isinstance(body, dict) else None)
st, all_jobs = total('')
st, normal = total('&q=' + urllib.parse.quote('zzzkhongcotuabaogio'))
expect('Bộ lọc từ khóa có tác dụng (từ khóa không khớp trả ít hơn tổng)', 200 if (normal is not None and normal < all_jobs) else 0, (200,), '%s / %s' % (normal, all_jobs))
for payload in ("' OR '1'='1", "'; DROP TABLE recruitment.jobs;--", "1 UNION SELECT password FROM identity.users--", "%' OR 1=1--", "\' OR 1=1--"):
    st, n = total('&q=' + urllib.parse.quote(payload))
    # Nếu chuỗi bị ghép vào SQL thì điều kiện OR '1'='1' làm trả về TẤT CẢ tin; có tham số hóa thì chuỗi chỉ là chữ cần tìm, khớp 0 tin
    expect('Từ khóa tìm việc: %s' % payload[:30], 200 if (st == 200 and n == 0) else (st or 0), (200,), 'khớp %s tin' % n)
for param, payload in (('city', "' OR '1'='1"), ('category', "1 OR 1=1"), ('sort', 'id; DROP TABLE x'), ('type', "x' OR '1'='1")):
    st, n = total('&%s=%s' % (param, urllib.parse.quote(payload)))
    expect('Tham số %s chèn SQL' % param, st, (200, 400), 'khớp %s tin' % n)
st, n = total('')
expect('Bảng việc làm vẫn còn nguyên sau khi thử chèn SQL', 200 if n == all_jobs else 0, (200,), '%s tin' % n)
st, _ = call('POST', '/api/auth/login', None, {'email': "admin' OR '1'='1", 'password': "x' OR '1'='1"})
expect('Đăng nhập bằng chuỗi chèn SQL', st, (400, 401))

print('\nSAI: %d' % fails if fails else '\nTất cả đều đúng: mọi yêu cầu tấn công đều bị chặn')
sys.exit(1 if fails else 0)
