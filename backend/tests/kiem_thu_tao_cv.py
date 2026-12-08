"""Kiểm thử tạo CV trực tuyến qua API Gateway.

Chạy: python kiem_thu_tao_cv.py <sinh viên CHƯA có CV> <nhà tuyển dụng>
Thử: bản nháp điền sẵn từ hồ sơ, lưu nháp (làm sạch nội dung, giới hạn số dòng), xem trước (thoát ký tự HTML),
tạo PDF cả ba mẫu (đúng định dạng, tên file tiếng Việt, CV dài sang trang 2), đặt làm CV hiện tại, phân quyền.
Chạy xong tự xóa CV và bản nháp vừa tạo của sinh viên (vì vậy cần sinh viên chưa có CV, để không mất CV thật).
"""
import json
import os
import re
import subprocess
import sys
import urllib.error
import urllib.request
import zlib

from db_dich_vu import database_cua
from kiem_thu_doc import GATEWAY, call, check, token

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
    print('%s %-62s %s' % ('OK ' if cond else 'SAI', label, str(detail)[:100]))
    if not cond:
        fails += 1


def psql(statement):
    env = dict(os.environ, PGCLIENTENCODING='UTF8')
    for line in open(r'Z:\DoAnTotNghiep\backend\local.properties', encoding='utf-8'):
        if line.startswith('spring.datasource.password='):
            env['PGPASSWORD'] = line.split('=', 1)[1].strip()
    return subprocess.run([PSQL, '-U', 'postgres', '-d', database_cua(statement), '-At', '-c', statement], env=env,
                          capture_output=True, text=True, encoding='utf-8').stdout.strip()


def raw(path, tok, body):
    """POST trả về nội dung thô (HTML / PDF) kèm header."""
    req = urllib.request.Request(GATEWAY + path, data=json.dumps(body).encode(), method='POST',
                                 headers={'Authorization': 'Bearer ' + tok, 'Content-Type': 'application/json'})
    try:
        r = urllib.request.urlopen(req, timeout=60)
        return r.status, r.headers, r.read()
    except urllib.error.HTTPError as e:
        return e.code, e.headers, e.read()


def pages(pdf):
    """Số trang: đọc /Count của cây trang. PDF nén các đối tượng vào luồng (object stream) nên phải giải nén trước."""
    texts = [pdf]
    for m in re.finditer(rb'stream\r?\n(.*?)\r?\nendstream', pdf, re.S):
        try:
            texts.append(zlib.decompress(m.group(1)))
        except zlib.error:
            pass
    counts = [int(c) for t in texts for c in re.findall(rb'/Type\s*/Pages\b[^>]*?/Count\s+(\d+)|/Count\s+(\d+)[^>]*?/Type\s*/Pages\b', t)
              for c in c if c]
    return max(counts, default=0)


student, employer = int(sys.argv[1]), int(sys.argv[2])
st, em = token(student, 'student'), token(employer, 'employer')
if psql('select coalesce(cv_url, \'\') from identity.student_profiles where user_id = %d' % student):
    sys.exit('Sinh viên %d đang có CV; hãy chọn sinh viên chưa có CV để không mất CV thật.' % student)
had_draft = psql('select count(*) from identity.cv_drafts where student_id = %d' % student) == '1'

try:
    print('== Phân quyền')
    t('nhà tuyển dụng không dùng được', 'GET', '/api/student/cv-builder', em, expect=403)
    t('khách không dùng được', 'GET', '/api/student/cv-builder', None, expect=401)

    print('== Bản nháp điền sẵn từ hồ sơ')
    profile = call('GET', '/api/student/profile', st)[1]
    d = t('lấy bản nháp', 'GET', '/api/student/cv-builder', st)
    c = d['content']
    if not had_draft:
        expect('chưa lưu lần nào', d['savedAt'] is None, d['savedAt'])
        expect('điền sẵn họ tên, email, số điện thoại', c['fullName'] == profile['fullName'] and c['email'] == profile['email']
               and c['phone'] == profile['phone'], (c['fullName'], c['email']))
        expect('điền sẵn học vấn và kỹ năng', (not profile['school'] or c['education'][0]['title'] == profile['school'])
               and sorted(c['skills']) == sorted(profile['skills']), c['education'])

    print('== Lưu nháp: nội dung được làm sạch')
    messy = dict(c, template='khong-co', fullName='  Nguyễn Văn Thử  ', objective='x' * 5000,
                 experience=[{'title': 'Việc %d' % i, 'subtitle': None, 'time': None, 'description': None} for i in range(20)]
                 + [{'title': '  ', 'subtitle': '', 'time': None, 'description': None}],
                 skills=['Giao tiếp', ' ', 'Giao tiếp', 'Tin học'])
    s = t('lưu bản nháp', 'PUT', '/api/student/cv-builder', st, messy)
    sc = s['content']
    expect('mẫu không hợp lệ về "classic"', sc['template'] == 'classic', sc['template'])
    expect('bỏ khoảng trắng thừa', sc['fullName'] == 'Nguyễn Văn Thử', sc['fullName'])
    expect('cắt mục tiêu quá dài (1500 ký tự)', len(sc['objective']) == 1500, len(sc['objective']))
    expect('tối đa 12 dòng mỗi mục, bỏ dòng trống', len(sc['experience']) == 12, len(sc['experience']))
    expect('bỏ kỹ năng trống, trùng', sc['skills'] == ['Giao tiếp', 'Tin học'], sc['skills'])
    expect('có thời điểm lưu', s['savedAt'], s['savedAt'])
    again = call('GET', '/api/student/cv-builder', st)[1]
    expect('đọc lại đúng bản đã lưu', again['content'] == sc and again['savedAt'])

    print('== Xem trước')
    evil = dict(sc, fullName='<script>alert(1)</script> Thử', objective='Dòng 1\nDòng 2 & "ngoặc"')
    status, headers, html = raw('/api/student/cv-builder/preview', st, evil)
    html = html.decode('utf-8')
    expect('trả HTML', status == 200 and 'text/html' in headers.get('Content-Type', ''), (status, headers.get('Content-Type')))
    expect('thoát ký tự HTML (không chèn được mã)', '<script>' not in html and '&lt;script&gt;' in html)
    expect('giữ xuống dòng, thoát & và ngoặc kép', 'Dòng 1<br/>Dòng 2 &amp; &quot;ngoặc&quot;' in html)
    expect('xem trước không lưu nội dung', call('GET', '/api/student/cv-builder', st)[1]['content']['fullName'] == 'Nguyễn Văn Thử')

    print('== Tạo PDF ba mẫu')
    long_cv = dict(sc, experience=[{'title': 'Vị trí %d' % i, 'subtitle': 'Cửa hàng thử %d' % i, 'time': '2025',
                                     'description': 'Mô tả công việc khá dài để CV sang trang hai. ' * 6} for i in range(12)])
    for tpl in ('classic', 'modern', 'photo'):
        status, headers, pdf = raw('/api/student/cv-builder/pdf', st, dict(sc, template=tpl))
        expect('mẫu %s: file PDF' % tpl, status == 200 and pdf[:5] == b'%PDF-' and headers.get('Content-Type') == 'application/pdf',
               (status, len(pdf)))
        status, headers, pdf = raw('/api/student/cv-builder/pdf', st, dict(long_cv, template=tpl))
        expect('mẫu %s: CV dài sang nhiều trang' % tpl, status == 200 and pages(pdf) >= 2, pages(pdf))
    cd = headers.get('Content-Disposition', '')
    expect('tên file có họ tên tiếng Việt', "filename*=UTF-8''CV%20-%20Nguy%E1%BB%85n%20V%C4%83n%20Th%E1%BB%AD.pdf" in cd, cd)
    expect('tải PDF cũng lưu bản nháp', call('GET', '/api/student/cv-builder', st)[1]['content']['template'] == 'photo')

    print('== Dùng làm CV của tôi')
    p = t('đặt làm CV hiện tại', 'POST', '/api/student/cv-builder/use', st, dict(sc, template='modern'))
    expect('hồ sơ có CV mới đúng tên', p['cvFileName'] == 'CV - Nguyễn Văn Thử.pdf' and p['cvUploadedAt'], p['cvFileName'])
    req = urllib.request.Request(GATEWAY + '/api/student/cv', headers={'Authorization': 'Bearer ' + st})
    body = urllib.request.urlopen(req, timeout=30).read()
    expect('xem CV trong hồ sơ ra đúng file PDF', body[:5] == b'%PDF-', len(body))
    expect('file lưu trong thư mục CV của identity-service',
           psql('select cv_url from identity.student_profiles where user_id = %d' % student).startswith('identity/cv/%d/' % student))
finally:
    call('DELETE', '/api/student/cv', st)
    if not had_draft:
        psql('delete from identity.cv_drafts where student_id = %d' % student)
    print('    Đã xóa CV và bản nháp vừa tạo của sinh viên %d.' % student)

print('\n%s' % ('TẤT CẢ ĐỀU ĐÚNG' if fails == 0 else '%d MỤC SAI' % fails))
sys.exit(1 if fails else 0)
