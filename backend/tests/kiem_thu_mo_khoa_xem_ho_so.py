"""Kiểm thử giới hạn xem hồ sơ ứng viên và gói mở khóa 24 giờ qua API Gateway.

Chạy: python kiem_thu_mo_khoa_xem_ho_so.py <nhà tuyển dụng đã xác minh> <sinh viên hiện ở Tìm ứng viên>
Thử: hết 5 hồ sơ trong ngày thì báo 429; tạo mã thanh toán 10.000 đ thật trên payOS (không trừ tiền), gọi lại thì dùng
lại mã cũ; "tiền về" (gửi sự kiện payment.paid như payment-service phát khi payOS xác nhận) thì được xem không giới hạn
24 giờ, không mua chồng được; hết 24 giờ thì giới hạn quay lại; giao dịch hiện trong lịch sử thanh toán.
Chạy xong tự xóa giao dịch, gói, lượt xem thử và trả bộ đếm trong Redis như cũ.
"""
import json
import os
import subprocess
import sys
import time
from datetime import datetime, timezone

from db_dich_vu import database_cua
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


def redis(*args):
    return subprocess.run(['docker', 'exec', 'viecsv-redis', 'redis-cli', *args], capture_output=True, text=True).stdout.strip()


def kafka(topic, key, value):
    """Gửi một sự kiện lên Kafka (khóa:giá trị), như dịch vụ khác phát."""
    subprocess.run(['docker', 'exec', '-i', 'viecsv-kafka', '/opt/kafka/bin/kafka-console-producer.sh',
                    '--bootstrap-server', 'localhost:9092', '--topic', topic, '--property', 'parse.key=true',
                    '--property', 'key.separator=|'], input=key + '|' + json.dumps(value) + '\n', text=True,
                   capture_output=True, encoding='utf-8')


employer, student = int(sys.argv[1]), int(sys.argv[2])
em = token(employer, 'employer')
today = datetime.now().strftime('%Y-%m-%d')
key = 'viecsv:candidate-views:%d:%s' % (employer, today)
saved = redis('SMEMBERS', key).split()
had_view = psql('select count(*) from recruitment.candidate_views where company_id = %d and student_id = %d' % (employer, student)) != '0'
payment_id = None

try:
    psql('delete from recruitment.candidate_passes where company_id = %d' % employer)

    print('== Giới hạn 5 hồ sơ mỗi ngày')
    redis('DEL', key)
    redis('SADD', key, *['gia%d' % i for i in range(5)])
    psql('delete from recruitment.candidate_views where company_id = %d and student_id = %d' % (employer, student))
    r = call('GET', '/api/employer/candidates?page=1&size=1', em)[1]
    expect('còn 0 lượt, chưa có gói', r['viewsLeft'] == 0 and r['passUntil'] is None, (r['viewsLeft'], r['passUntil']))
    r = call('GET', '/api/employer/candidates/%d' % student, em)
    expect('xem hồ sơ thứ 6 thì báo 429 kèm giá mở khóa', r[0] == 429 and r[1].get('code') == 'CANDIDATE_VIEW_LIMIT'
           and '10.000' in r[1].get('message', ''), r)

    print('== Tạo mã thanh toán mở khóa (payOS thật, không trừ tiền)')
    t('khách không tạo được', 'POST', '/api/employer/candidate-pass/payment', None, expect=401)
    t('sinh viên không tạo được', 'POST', '/api/employer/candidate-pass/payment', token(student, 'student'), expect=403)
    p = t('tạo mã thanh toán', 'POST', '/api/employer/candidate-pass/payment', em)
    payment_id = p['id']
    expect('loại mở khóa, 10.000 đ, không gắn tin', p['kind'] == 'candidate_pass' and p['amount'] == 10000
           and p['jobId'] is None and p['tier'] is None, (p['kind'], p['amount']))
    expect('có mã QR và trang thanh toán payOS', bool(p['qrCode']) and bool(p['checkoutUrl']))
    expect('nội dung chuyển khoản riêng cho gói', p['description'] == 'VSVHS%d' % employer, p['description'])
    p2 = t('bấm lại thì dùng lại mã cũ', 'POST', '/api/employer/candidate-pass/payment', em)
    expect('cùng một giao dịch', p2['id'] == payment_id, (p2['id'], payment_id))
    rows = call('GET', '/api/employer/payments', em)[1]
    expect('lịch sử thanh toán có giao dịch mở khóa', any(x['id'] == payment_id and x['kind'] == 'candidate_pass' for x in rows))

    print('== Tiền về: xem không giới hạn 24 giờ')
    paid_at = datetime.now(timezone.utc)
    kafka('payment.paid', 'company-%d' % employer, {'paymentId': payment_id, 'jobId': None, 'companyId': employer,
                                                     'amount': 10000, 'paidAt': paid_at.isoformat(), 'kind': 'candidate_pass'})
    until = None
    for _ in range(30):
        until = call('GET', '/api/employer/candidates?page=1&size=1', em)[1]['passUntil']
        if until:
            break
        time.sleep(0.5)
    expect('có gói mở khóa', until is not None, until)
    if until:
        hours = (datetime.fromisoformat(until.replace('Z', '+00:00')) - paid_at).total_seconds() / 3600
        expect('hạn 24 giờ kể từ lúc tiền về', 23.9 < hours < 24.1, round(hours, 2))
    d = t('xem được hồ sơ dù đã hết 5 lượt', 'GET', '/api/employer/candidates/%d' % student, em)
    expect('hồ sơ chi tiết ghi hạn gói', d and d['passUntil'] == until)
    r = call('POST', '/api/employer/candidate-pass/payment', em)
    expect('đang còn gói thì không mua thêm', r[0] == 400 and r[1].get('code') == 'PASS_ACTIVE', r)
    kafka('payment.paid', 'company-%d' % employer, {'paymentId': payment_id, 'jobId': None, 'companyId': employer,
                                                     'amount': 10000, 'paidAt': paid_at.isoformat(), 'kind': 'candidate_pass'})
    time.sleep(2)
    expect('nhận trùng sự kiện không tạo gói thứ hai',
           psql('select count(*) from recruitment.candidate_passes where company_id = %d' % employer) == '1')

    print('== Hết 24 giờ thì quay về giới hạn')
    psql("update recruitment.candidate_passes set starts_at = now() - interval '25 hours', expires_at = now() - interval '1 hour' "
         'where company_id = %d' % employer)
    r = call('GET', '/api/employer/candidates?page=1&size=1', em)[1]
    expect('không còn gói', r['passUntil'] is None, r['passUntil'])
    psql('delete from recruitment.candidate_views where company_id = %d and student_id = %d' % (employer, student))
    redis('SREM', key, str(student))
    r = call('GET', '/api/employer/candidates/%d' % student, em)
    expect('hết gói thì lại báo 429', r[0] == 429 and r[1].get('code') == 'CANDIDATE_VIEW_LIMIT', r[0])
finally:
    if payment_id:
        psql('delete from payment.payments where id = %d' % payment_id)
    psql('delete from recruitment.candidate_passes where company_id = %d' % employer)
    if not had_view:
        psql('delete from recruitment.candidate_views where company_id = %d and student_id = %d' % (employer, student))
    redis('DEL', key)
    if saved:
        redis('SADD', key, *saved)
        redis('EXPIRE', key, '172800')
    print('    Đã xóa giao dịch, gói, lượt xem thử và trả bộ đếm Redis như cũ.')

print('\n%s' % ('TẤT CẢ ĐỀU ĐÚNG' if fails == 0 else '%d MỤC SAI' % fails))
sys.exit(1 if fails else 0)
