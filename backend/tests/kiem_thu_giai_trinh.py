"""Kiểm thử: chỉ tài khoản đang bị khóa mới trao đổi (giải trình) được với quản trị viên, qua API Gateway.

- Sinh viên, nhà tuyển dụng không bị khóa: không gửi được tin cho quản trị viên (SUPPORT_CLOSED).
- Quản trị viên không mở được cuộc trao đổi với tài khoản không bị khóa.
- Tài khoản bị khóa: gửi giải trình được, quản trị viên trả lời được.
- Mở khóa xong: cuộc trao đổi chỉ còn để xem lại, quản trị viên không gửi được nữa.

Dùng sinh viên mẫu (mặc định 1001) và quản trị viên đầu tiên. Script tạm khóa rồi mở khóa tài khoản đó,
chạy xong xóa tin nhắn, cuộc trao đổi và thông báo sinh ra.
Chạy: python kiem_thu_giai_trinh.py [mã sinh viên]
"""
import os
import subprocess
import sys
import time

from db_dich_vu import database_cua
from kiem_thu_doc import call, token

PSQL = r'Z:\AppLaptop\PostgreSQL\bin\psql.exe'
fails = 0


def expect(label, cond, detail=''):
    global fails
    print('%s %-62s %s' % ('OK ' if cond else 'SAI', label, str(detail)[:90]))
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


def wait_for(fn, seconds=20):
    """Chờ sự kiện Kafka tới chat-service (bản sao trạng thái tài khoản)."""
    end = time.time() + seconds
    while True:
        result = fn()
        if result[0] or time.time() > end:
            return result
        time.sleep(1)


student = int(sys.argv[1]) if len(sys.argv) > 1 else 1001
admin = int(sql("select id from identity.users where role = 'admin' order by id limit 1"))
if sql('select status from identity.users where id = %d' % student) != 'active':
    sys.exit('Tài khoản %d phải đang hoạt động (không bị khóa).' % student)
had_thread = sql('select id from chat.support_threads where user_id = %d' % student)
st, ad = token(student, 'student'), token(admin, 'admin')

print('1. Tài khoản không bị khóa')
s, v = call('POST', '/api/support/messages', st, {'content': 'Cho em hỏi quản trị viên một việc.'})
expect('sinh viên không gửi được tin cho quản trị viên', s == 403 and v.get('code') == 'SUPPORT_CLOSED', (s, v))
s, v = call('POST', '/api/admin/support/users/%d' % student, ad)
expect('quản trị viên không mở được trao đổi', s == 403 and v.get('code') == 'SUPPORT_CLOSED', (s, v))

try:
    print('2. Tài khoản bị khóa')
    s, v = call('POST', '/api/admin/users/%d/lock' % student, ad, {'reason': 'Khóa thử để kiểm thử giải trình.'})
    expect('khóa tài khoản', s == 200, (s, v))
    ok, (s, thread) = wait_for(lambda: (lambda r: (r[0] == 200, r))(call('POST', '/api/admin/support/users/%d' % student, ad)))
    expect('quản trị viên mở được trao đổi', ok, (s, thread))
    s, v = call('POST', '/api/support/messages', st, {'content': 'Em xin giải trình lý do bị khóa tài khoản.'})
    expect('sinh viên bị khóa gửi được giải trình', s in (200, 201), (s, v))
    s, v = call('POST', '/api/admin/support/threads/%d/messages' % thread['id'], ad, {'content': 'Quản trị viên đã nhận giải trình.'})
    expect('quản trị viên trả lời được', s in (200, 201), (s, v))
    s, v = call('GET', '/api/jobs/page?page=1&size=1', st)
    s2, v2 = call('GET', '/api/student/applications', st)
    expect('tài khoản bị khóa không dùng được chức năng khác', s2 == 403 and v2.get('code') == 'ACCOUNT_LOCKED', (s2, v2))

    print('3. Mở khóa xong')
    s, v = call('POST', '/api/admin/users/%d/unlock' % student, ad)
    expect('mở khóa tài khoản', s == 200, (s, v))
    ok, (s, v) = wait_for(lambda: (lambda r: (r[0] == 403, r))(
        call('POST', '/api/admin/support/threads/%d/messages' % thread['id'], ad, {'content': 'Thử gửi sau khi mở khóa.'})))
    expect('quản trị viên không gửi được nữa (chỉ xem lại)', ok and v.get('code') == 'SUPPORT_CLOSED', (s, v))
    s, v = call('GET', '/api/admin/support/threads/%d/messages' % thread['id'], ad)
    expect('vẫn xem lại được cuộc trao đổi', s == 200 and len(v) >= 2, s)
finally:
    if sql('select status from identity.users where id = %d' % student) == 'locked':
        call('POST', '/api/admin/users/%d/unlock' % student, ad)
    tid = sql('select id from chat.support_threads where user_id = %d' % student)
    if tid and not had_thread:
        sql('delete from chat.support_messages where thread_id = %s' % tid)
        sql('delete from chat.support_threads where id = %s' % tid)
    sql("delete from notification.notifications where user_id = %d and created_at > now() - interval '10 minutes'" % student)
    sql("delete from notification.notifications where type like 'support%%' and created_at > now() - interval '10 minutes'")

print('\nKết quả: %s' % ('mọi mục đều đúng' if fails == 0 else '%d mục sai' % fails))
