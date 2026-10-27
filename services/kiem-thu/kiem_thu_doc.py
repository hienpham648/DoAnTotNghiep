"""Kiểm thử qua API Gateway bằng access token tự ký (khóa lấy từ services/local.properties)."""
import base64
import hashlib
import hmac
import json
import os
import sys
import time
import urllib.error
import urllib.request

# Mặc định gọi API Gateway khi chạy bằng npm run dev; bản Docker / máy chủ thật thì đặt biến VIECSV_GATEWAY,
# ví dụ VIECSV_GATEWAY=http://localhost:8090 (Caddy chuyển /api sang Gateway)
GATEWAY = os.environ.get('VIECSV_GATEWAY', 'http://localhost:8080')


def secret():
    for line in open(r'Z:\DoAnTotNghiep\services\local.properties', encoding='utf-8'):
        if line.startswith('app.jwt.secret'):
            return line.split('=', 1)[1].strip()
    raise SystemExit('Thiếu app.jwt.secret')


def b64(data):
    return base64.urlsafe_b64encode(data).rstrip(b'=')


def token(user_id, role):
    now = int(time.time())
    header = b64(json.dumps({'alg': 'HS256'}).encode())
    claims = b64(json.dumps({'iss': 'viecsv', 'sub': str(user_id), 'iat': now, 'exp': now + 600,
                             'role': role, 'token_use': 'access'}).encode())
    signing = header + b'.' + claims
    sig = b64(hmac.new(secret().encode(), signing, hashlib.sha256).digest())
    return (signing + b'.' + sig).decode()


def call(method, path, tok=None, body=None, base=GATEWAY):
    req = urllib.request.Request(base + path, method=method)
    if tok:
        req.add_header('Authorization', 'Bearer ' + tok)
    data = None
    if body is not None:
        data = json.dumps(body).encode()
        req.add_header('Content-Type', 'application/json')
    try:
        with urllib.request.urlopen(req, data=data, timeout=20) as r:
            raw = r.read()
            status = r.status
    except urllib.error.HTTPError as e:
        raw = e.read()
        status = e.code
    except Exception as e:  # noqa
        return 0, str(e)
    try:
        return status, json.loads(raw) if raw else None
    except ValueError:
        return status, raw[:60]


def brief(v):
    if isinstance(v, list):
        return 'list[%d]' % len(v)
    if isinstance(v, dict):
        s = json.dumps(v, ensure_ascii=False)
        return s[:110]
    return str(v)[:110]


def check(label, method, path, tok=None, body=None, expect=200):
    status, v = call(method, path, tok, body)
    ok = status == expect
    print('%s %-52s %s -> %s  %s' % ('OK ' if ok else 'SAI', label, method, status, brief(v)))
    return ok, v


if __name__ == '__main__':
    student_id, employer_id, admin_id = (int(x) for x in sys.argv[1:4])
    st, em, ad = token(student_id, 'student'), token(employer_id, 'employer'), token(admin_id, 'admin')
    fails = 0

    def t(*a, **k):
        global fails
        ok, v = check(*a, **k)
        if not ok:
            fails += 1
        return v

    print('== Công khai')
    t('danh mục', 'GET', '/api/categories')
    t('thành phố', 'GET', '/api/cities')
    jobs = t('tìm việc', 'GET', '/api/jobs')
    t('tìm việc có lọc', 'GET', '/api/jobs?sort=deadline&limit=3')
    if jobs:
        t('chi tiết tin', 'GET', '/api/jobs/%d' % jobs[0]['id'])
        t('trang công ty', 'GET', '/api/companies/%d' % jobs[0]['companyId'])
    if jobs:
        t('đánh giá công khai của công ty (review)', 'GET', '/api/companies/%d/reviews' % jobs[0]['companyId'])
    # Tin tìm việc của sinh viên đã bỏ (23/10/2026): API không còn, không được lộ dữ liệu
    t('tin tìm việc đã bỏ: khách gọi bị chặn', 'GET', '/api/talent-posts', expect=401)

    print('== Phân quyền tại Gateway')
    t('API sinh viên không token', 'GET', '/api/student/profile', expect=401)
    t('sinh viên gọi API quản trị', 'GET', '/api/admin/users', st, expect=403)
    t('đường dẫn nội bộ qua Gateway', 'GET', '/internal/applications/1', ad, expect=403)

    print('== Sinh viên')
    t('thông tin tài khoản (identity)', 'GET', '/api/auth/me', st)
    profile = t('hồ sơ (identity)', 'GET', '/api/student/profile', st)
    t('gợi ý việc làm (recruitment)', 'GET', '/api/student/recommendations', st)
    t('đơn đã ứng tuyển (recruitment)', 'GET', '/api/student/applications', st)
    t('việc đã lưu (recruitment)', 'GET', '/api/student/saved-jobs', st)
    t('tin tìm việc đã bỏ: không còn API', 'GET', '/api/student/posts', st, expect=404)
    t('cuộc trò chuyện (chat)', 'GET', '/api/chat/conversations', st)
    t('tin chưa đọc (chat)', 'GET', '/api/chat/unread', st)
    t('thông báo (notification)', 'GET', '/api/notifications', st)
    t('cài đặt email thông báo (notification)', 'GET', '/api/notifications/email-setting', st)
    t('giải trình khi bị khóa (chat)', 'GET', '/api/support/messages', st)
    t('đánh giá (review)', 'GET', '/api/student/reviews', st)
    t('đánh giá về chính mình (review)', 'GET', '/api/reviews/students/%d' % student_id, st)
    t('trạng thái trợ lý AI (assistant)', 'GET', '/api/assistant/status', st)

    print('== Nhà tuyển dụng')
    t('hồ sơ doanh nghiệp (identity)', 'GET', '/api/employer/profile', em)
    t('tổng quan (recruitment)', 'GET', '/api/employer/dashboard', em)
    my_jobs = t('tin của tôi (recruitment)', 'GET', '/api/employer/jobs', em)
    if my_jobs:
        t('ứng viên của một tin, kèm điểm đánh giá (recruitment -> review)', 'GET',
          '/api/employer/jobs/%d/applications' % my_jobs[0]['job']['id'], em)
    t('chốt ứng viên đã bỏ: không còn API', 'GET', '/api/employer/picks', em, expect=404)
    t('theo dõi tuyển dụng (recruitment)', 'GET', '/api/employer/stats', em)
    t('lịch sử thanh toán (payment)', 'GET', '/api/employer/payments', em)
    t('đánh giá (review)', 'GET', '/api/employer/reviews', em)
    t('góp ý đã gửi (moderation)', 'GET', '/api/employer/feedback', em)
    t('cuộc trò chuyện (chat)', 'GET', '/api/chat/conversations', em)
    t('thông báo (notification)', 'GET', '/api/notifications', em)

    print('== Quản trị viên')
    t('tổng quan, kèm doanh thu (recruitment -> payment)', 'GET', '/api/admin/dashboard', ad)
    t('thống kê, báo cáo (recruitment -> payment)', 'GET', '/api/admin/stats?from=2026-10-01&to=2026-10-31', ad)
    t('người dùng (identity)', 'GET', '/api/admin/users', ad)
    t('tin chờ duyệt (recruitment)', 'GET', '/api/admin/jobs', ad)
    t('tin tìm việc đã bỏ: không còn API', 'GET', '/api/admin/posts', ad, expect=404)
    t('giao dịch (payment)', 'GET', '/api/admin/payments', ad)
    t('báo xấu (moderation)', 'GET', '/api/admin/reports', ad)
    t('góp ý (moderation)', 'GET', '/api/admin/feedback', ad)
    t('đánh giá bị báo cáo (review)', 'GET', '/api/admin/reviews', ad)
    t('ngành nghề (recruitment)', 'GET', '/api/admin/categories', ad)
    t('hộp thư giải trình (chat)', 'GET', '/api/admin/support/threads', ad)
    t('thông báo (notification)', 'GET', '/api/notifications', ad)

    print('\nSố kiểm tra sai: %d' % fails)
