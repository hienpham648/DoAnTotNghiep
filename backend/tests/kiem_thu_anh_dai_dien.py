"""Kiểm thử ảnh đại diện qua API Gateway: xem, tải lên, thay, xóa.

Chạy: python kiem_thu_anh_dai_dien.py <sinh viên> <nhà tuyển dụng> <quản trị viên>
Script ghi dữ liệu thật: tải một ảnh thử lên cho hai tài khoản rồi xóa, trả về hình mặc định ở cuối.
KHÔNG chạy với tài khoản đang có ảnh đại diện thật: ảnh đó sẽ bị thay rồi xóa (script dừng nếu thấy có ảnh).
"""
import json
import struct
import sys
import urllib.error
import urllib.request
import uuid
import zlib

from kiem_thu_doc import GATEWAY, call, token

fails = 0


def expect(label, cond, detail=''):
    global fails
    print('%s %-58s %s' % ('OK ' if cond else 'SAI', label, str(detail)[:90]))
    if not cond:
        fails += 1


def png(color):
    """Một ảnh PNG 8 × 8 một màu, tạo bằng tay để không cần thư viện ảnh."""
    def chunk(kind, data):
        body = kind + data
        return struct.pack('>I', len(data)) + body + struct.pack('>I', zlib.crc32(body))
    rows = b''.join(b'\x00' + bytes(color) * 8 for _ in range(8))
    return (b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', 8, 8, 8, 2, 0, 0, 0))
            + chunk(b'IDAT', zlib.compress(rows)) + chunk(b'IEND', b''))


def get_image(user_id):
    try:
        with urllib.request.urlopen('%s/api/avatars/%s' % (GATEWAY, user_id), timeout=20) as r:
            return r.status, r.headers.get('Content-Type'), r.headers.get('Cache-Control'), r.read()
    except urllib.error.HTTPError as e:
        return e.code, None, None, b''


def upload(tok, content, filename='anh.png'):
    boundary = uuid.uuid4().hex
    body = (('--%s\r\nContent-Disposition: form-data; name="file"; filename="%s"\r\n'
             'Content-Type: application/octet-stream\r\n\r\n' % (boundary, filename)).encode()
            + content + ('\r\n--%s--\r\n' % boundary).encode())
    req = urllib.request.Request(GATEWAY + '/api/avatars/me', data=body, method='POST')
    req.add_header('Content-Type', 'multipart/form-data; boundary=' + boundary)
    if tok:
        req.add_header('Authorization', 'Bearer ' + tok)
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            return r.status, json.loads(r.read() or b'null')
    except urllib.error.HTTPError as e:
        raw = e.read()
        try:
            return e.code, json.loads(raw)
        except ValueError:
            return e.code, None


student, employer, admin = (int(x) for x in sys.argv[1:4])
st, em, ad = token(student, 'student'), token(employer, 'employer'), token(admin, 'admin')

for name, tok in (('sinh viên', st), ('nhà tuyển dụng', em)):
    if call('GET', '/api/avatars/me', tok)[1].get('custom'):
        sys.exit('Tài khoản %s đang có ảnh đại diện thật, không chạy kiểm thử để khỏi làm mất ảnh.' % name)

print('== Chưa tải ảnh: hình mặc định theo vai trò')
s_status, s_type, s_cache, s_default = get_image(student)
e_status, e_type, _, e_default = get_image(employer)
# Hình mặc định là một ảnh JPG gán ngẫu nhiên lúc đăng ký (từ 08/10/2026), trước đó là hình PNG chung
expect('sinh viên: trả hình mặc định, không cần đăng nhập',
       s_status == 200 and s_type in ('image/png', 'image/jpeg') and len(s_default) > 100, (s_status, s_type))
expect('nhà tuyển dụng: hình mặc định khác sinh viên', e_status == 200 and e_default != s_default, len(e_default))
expect('trình duyệt hỏi lại máy chủ trước khi dùng ảnh đã lưu', s_cache and 'no-cache' in s_cache, s_cache)
expect('quản trị viên không có ảnh đại diện', get_image(admin)[0] == 404, get_image(admin)[0])
expect('mã người dùng không tồn tại', get_image(999999)[0] == 404)
expect('trạng thái: đang dùng hình mặc định', call('GET', '/api/avatars/me', st)[1] == {'custom': False})

print('== Tải ảnh lên')
red, blue = png((220, 30, 30)), png((30, 60, 220))
expect('chưa đăng nhập không tải lên được', upload(None, red)[0] == 401, upload(None, red)[0])
expect('quản trị viên không tải lên được', upload(ad, red)[0] == 403, upload(ad, red)[0])
status, v = upload(st, b'%PDF-1.4 day khong phai anh', 'gia-lam-anh.png')
expect('file không phải ảnh bị từ chối dù đuôi .png', status == 400, (status, v))
status, v = upload(st, red + b'\x00' * (2 * 1024 * 1024))
expect('ảnh quá 2 MB bị từ chối', status == 400, (status, v))
expect('sinh viên tải ảnh PNG', upload(st, red) == (200, {'custom': True}))
status, ctype, _, content = get_image(student)
expect('xem lại đúng ảnh vừa tải', (status, ctype, content) == (200, 'image/png', red), (status, ctype, len(content)))
expect('ảnh của nhà tuyển dụng không đổi', get_image(employer)[3] == e_default)
expect('nhà tuyển dụng tải ảnh', upload(em, blue) == (200, {'custom': True}))
expect('mỗi tài khoản một ảnh riêng', get_image(employer)[3] == blue and get_image(student)[3] == red)

print('== Thay và xóa')
expect('sinh viên thay ảnh khác', upload(st, blue)[0] == 200 and get_image(student)[3] == blue)
expect('xóa ảnh: về hình mặc định', call('DELETE', '/api/avatars/me', st) == (200, {'custom': False}) and get_image(student)[3] == s_default)
expect('nhà tuyển dụng xóa ảnh', call('DELETE', '/api/avatars/me', em)[0] == 200 and get_image(employer)[3] == e_default)
expect('xóa khi không có ảnh vẫn không lỗi', call('DELETE', '/api/avatars/me', st)[0] == 200)

print('== Dữ liệu trả về có mã người dùng để web lấy ảnh')
convs = call('GET', '/api/chat/conversations', st)[1]
expect('cuộc trò chuyện có partnerId', not convs or isinstance(convs[0].get('partnerId'), int), convs[0].get('partnerId') if convs else 'không có cuộc trò chuyện nào')
jobs = call('GET', '/api/employer/jobs', em)[1]
apps = call('GET', '/api/employer/jobs/%d/applications' % jobs[0]['job']['id'], em)[1]['applicants'] if jobs else []
expect('ứng viên của tin có studentId', not apps or isinstance(apps[0].get('studentId'), int), apps[0].get('studentId') if apps else 'tin chưa có ứng viên')

print('\n%s' % ('TẤT CẢ ĐỀU ĐÚNG' if fails == 0 else '%d MỤC SAI' % fails))
sys.exit(1 if fails else 0)
