"""Kiểm thử lưu file lên S3 (ảnh đại diện, CV), đối chiếu trực tiếp với nội dung trong kho.

Cách chạy trên máy phát triển, dùng kho tương thích S3 (ví dụ SeaweedFS hoặc MinIO chạy bằng Docker) thay cho S3 thật:
  1. Bật kho S3 giả và tạo bucket viecsv-test.
  2. Chạy identity-service với STORAGE_TYPE=s3 S3_BUCKET=viecsv-test S3_REGION=us-east-1
     APP_STORAGE_S3_ENDPOINT=http://localhost:8333 AWS_ACCESS_KEY_ID=... AWS_SECRET_ACCESS_KEY=...
  3. python kiem_thu_luu_file_s3.py
Biến môi trường của script: S3_TEST_ENDPOINT (mặc định http://localhost:8333), S3_TEST_BUCKET (viecsv-test),
S3_TEST_KEY / S3_TEST_SECRET (testkey / testsecret123), VIECSV_IDENTITY (mặc định http://localhost:8081).
Cần: pip install boto3. Dùng một sinh viên mẫu chưa có CV; chạy xong xóa ảnh và CV đã tải nên dữ liệu như cũ.
"""
import io
import os
import struct
import subprocess
import sys
import urllib.error
import urllib.request
import uuid
import zlib

import boto3

from db_dich_vu import database_cua
from kiem_thu_doc import token

BASE = os.environ.get('VIECSV_IDENTITY', 'http://localhost:8081')
BUCKET = os.environ.get('S3_TEST_BUCKET', 'viecsv-test')
PREFIX = 'uploads/'
PSQL = r'Z:\AppLaptop\PostgreSQL\bin\psql.exe'
fails = 0
s3 = boto3.client('s3', endpoint_url=os.environ.get('S3_TEST_ENDPOINT', 'http://localhost:8333'),
                  aws_access_key_id=os.environ.get('S3_TEST_KEY', 'testkey'),
                  aws_secret_access_key=os.environ.get('S3_TEST_SECRET', 'testsecret123'), region_name='us-east-1')


def expect(label, cond, detail=''):
    global fails
    print('%s %-66s %s' % ('OK ' if cond else 'SAI', label, str(detail)[:70]))
    if not cond:
        fails += 1


def sql(statement):
    env = dict(os.environ, PGCLIENTENCODING='UTF8')
    for line in open(r'Z:\DoAnTotNghiep\backend\local.properties', encoding='utf-8'):
        if line.startswith('spring.datasource.password='):
            env['PGPASSWORD'] = line.split('=', 1)[1].strip()
    r = subprocess.run([PSQL, '-U', 'postgres', '-d', database_cua(statement), '-t', '-A', '-c', statement],
                       env=env, capture_output=True, text=True, encoding='utf-8')
    return r.stdout.strip()


def request(method, path, tok, files=None):
    body, headers = None, {'Authorization': 'Bearer ' + tok}
    if files:
        boundary = uuid.uuid4().hex
        out = io.BytesIO()
        for name, (filename, ctype, data) in files.items():
            out.write(('--%s\r\nContent-Disposition: form-data; name="%s"; filename="%s"\r\nContent-Type: %s\r\n\r\n'
                       % (boundary, name, filename, ctype)).encode())
            out.write(data + b'\r\n')
        out.write(('--%s--\r\n' % boundary).encode())
        body = out.getvalue()
        headers['Content-Type'] = 'multipart/form-data; boundary=' + boundary
    req = urllib.request.Request(BASE + path, data=body, method=method, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.status, r.read(), r.headers
    except urllib.error.HTTPError as e:
        return e.code, e.read(), e.headers


def png(width=8, height=8):
    raw = b''.join(b'\x00' + b'\x80\x40\xc0' * width for _ in range(height))
    def chunk(tag, data):
        return struct.pack('>I', len(data)) + tag + data + struct.pack('>I', zlib.crc32(tag + data) & 0xffffffff)
    return b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', width, height, 8, 2, 0, 0, 0)) \
        + chunk(b'IDAT', zlib.compress(raw)) + chunk(b'IEND', b'')


def objects(sub):
    r = s3.list_objects_v2(Bucket=BUCKET, Prefix=PREFIX + sub)
    return [o['Key'] for o in r.get('Contents', [])]


student = sql("select user_id from identity.student_profiles where user_id > 1000 and cv_url is null order by user_id limit 1")
if not student:
    sys.exit('Cần một sinh viên mẫu chưa có CV')
student = int(student)
tok = token(student, 'student')
print('Dùng sinh viên %d, bucket %s' % (student, BUCKET))
before_avatar = len(objects('identity/avatar/%d/' % student))
before_cv = len(objects('identity/cv/%d/' % student))

print('== Ảnh đại diện')
image = png()
status, _, _ = request('POST', '/api/avatars/me', tok, {'file': ('a.png', 'image/png', image)})
expect('Tải ảnh đại diện lên', status == 200, status)
keys = objects('identity/avatar/%d/' % student)
expect('Ảnh nằm trong bucket đúng tiền tố uploads/identity/avatar/<mã>/', len(keys) == before_avatar + 1, keys)
if keys:
    expect('Nội dung trong bucket giống hệt ảnh đã gửi', s3.get_object(Bucket=BUCKET, Key=keys[-1])['Body'].read() == image)
status, data, headers = request('GET', '/api/avatars/%d' % student, tok)
expect('Tải ảnh đại diện về qua API', status == 200 and data == image, '%s, %d byte' % (status, len(data)))
expect('Đúng kiểu ảnh', headers.get('Content-Type', '').startswith('image/png'), headers.get('Content-Type'))
status, _, _ = request('DELETE', '/api/avatars/me', tok)
expect('Xóa ảnh đại diện', status in (200, 204), status)
expect('Ảnh đã bị xóa khỏi bucket', len(objects('identity/avatar/%d/' % student)) == before_avatar)
status, data, _ = request('GET', '/api/avatars/%d' % student, tok)
expect('Xóa rồi thì trả hình mặc định, không lỗi', status == 200 and len(data) > 0 and data != image, status)

print('== CV (PDF)')
pdf = b'%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n' + b'x' * 3000
status, _, _ = request('POST', '/api/student/cv', tok, {'file': ('cv.pdf', 'application/pdf', pdf)})
expect('Tải CV lên', status == 200, status)
keys = objects('identity/cv/%d/' % student)
expect('CV nằm trong bucket đúng tiền tố uploads/identity/cv/<mã>/', len(keys) == before_cv + 1, keys)
if keys:
    expect('Nội dung CV trong bucket giống hệt file đã gửi', s3.get_object(Bucket=BUCKET, Key=keys[-1])['Body'].read() == pdf)
status, data, headers = request('GET', '/api/student/cv', tok)
expect('Xem CV qua API', status == 200 and data == pdf, '%s, %d byte' % (status, len(data)))
expect('Trả về dạng PDF, có độ dài đúng', headers.get('Content-Type') == 'application/pdf'
       and int(headers.get('Content-Length', -1)) == len(pdf), headers.get('Content-Length'))
status, _, _ = request('DELETE', '/api/student/cv', tok)
expect('Xóa CV', status in (200, 204), status)
expect('CV đã bị xóa khỏi bucket', len(objects('identity/cv/%d/' % student)) == before_cv)
status, _, _ = request('GET', '/api/student/cv', tok)
expect('Xóa rồi thì xem CV báo không có (404)', status == 404, status)

print('\nSAI: %d' % fails if fails else '\nTất cả đều đúng')
sys.exit(1 if fails else 0)
