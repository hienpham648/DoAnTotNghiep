"""Kiểm thử yêu cầu xóa tài khoản qua API Gateway (14/11/2026).

Chạy: python kiem_thu_xoa_tai_khoan.py <quản trị viên> <sinh viên đang có lần làm việc> <mã lần làm việc của sinh viên đó> <nhà tuyển dụng có tin đang hiển thị>
Script tạo một tài khoản sinh viên thử (email @viecsv.test, kích hoạt thẳng bằng psql), nhập lý do, nhận và
nhập mã OTP (mã gán bằng psql) để xóa, rồi thử đăng ký lại. Tài khoản thử còn lại ở dạng đã xóa (ẩn danh).
Chạy xong xóa dấu vết chặn 90 ngày của tài khoản thử và trả lần làm việc về như cũ.
"""
import os
import random
import subprocess
import sys

from kiem_thu_doc import call, token

PSQL = r"Z:/AppLaptop/PostgreSQL/bin/psql.exe"


def sql(statement):
    here = os.path.dirname(os.path.abspath(__file__))
    pw = next(ln.split('=', 1)[1].strip() for ln in open(os.path.join(here, '..', 'local.properties'), encoding='utf-8')
              if ln.startswith('spring.datasource.password='))
    out = subprocess.run([PSQL, '-U', 'postgres', '-d', 'viecsv', '-At', '-c', statement], capture_output=True, text=True,
                         encoding='utf-8', env=dict(os.environ, PGPASSWORD=pw, PGCLIENTENCODING='UTF8'))
    if out.returncode != 0:
        raise SystemExit(out.stderr)
    return out.stdout.strip()

# BCrypt của "123456" (mã OTP thử)
OTP_HASH = '$2a$10$NGdiD9pBVeiVc7WAtZVAqu1f9OQwZ6BsP8E6fLwFnD9HO3vQd6H7i'
fails = 0


def expect(label, cond, detail=''):
    global fails
    fails += 0 if cond else 1
    print('%-3s %-62s %s' % ('OK' if cond else 'SAI', label, str(detail)[:110]))


admin, busy_student, busy_work, busy_employer = (int(x) for x in sys.argv[1:5])
ad = token(admin, 'admin')
n = random.randint(100000, 999999)
email = 'xoa.thu%d@viecsv.test' % n
phone = '09%08d' % random.randint(0, 99999999)
body = {'role': 'student', 'name': 'Sinh vien xoa thu', 'email': email, 'phone': phone, 'password': 'tram0147x', 'acceptTerms': True}

print('== Tạo tài khoản thử')
s, d = call('POST', '/api/auth/register', None, body)
expect('đăng ký', s in (200, 201), (s, d))
uid = int(sql("select id from identity.users where email = '%s'" % email))
sql("update identity.users set status = 'active', email_verified_at = now() where id = %d" % uid)
st = token(uid, 'student')

try:
    print('== Gửi mã xác nhận (không cần quản trị viên duyệt)')
    s, d = call('GET', '/api/account/deletion', st)
    expect('không vướng gì', s == 200 and d['blockers'] == [], (s, d))
    s, d = call('POST', '/api/account/deletion/otp', st, {'reason': 'ngắn'})
    expect('lý do quá ngắn bị chặn', s == 400, (s, d))
    s, d = call('POST', '/api/account/deletion/otp', ad, {'reason': 'Tôi đã tìm được việc lâu dài, không dùng nữa.'})
    expect('quản trị viên không tự xóa bằng chức năng này', s == 403, (s, d))
    s, d = call('POST', '/api/account/deletion/otp', st, {'reason': 'Tôi đã tìm được việc lâu dài, không dùng nữa.'})
    expect('gửi mã', s == 200, (s, d))
    sql("update identity.email_otps set code_hash = '%s' where user_id = %d and purpose = 'delete_account' and used_at is null" % (OTP_HASH, uid))
    s, d = call('POST', '/api/account/deletion/confirm', st, {'code': '000000', 'reason': 'Tôi đã tìm được việc lâu dài, không dùng nữa.'})
    expect('mã sai bị chặn', s == 400, (s, d))
    s, d = call('POST', '/api/account/deletion/confirm', st, {'code': '123456', 'reason': 'Tôi đã tìm được việc lâu dài, không dùng nữa.'})
    expect('mã đúng: xóa tài khoản', s == 200, (s, d))
    s, d = call('GET', '/api/admin/deletion-requests', ad)
    expect('quản trị viên thấy tài khoản đã xóa kèm lý do', s == 200 and any(r['userId'] == uid and 'việc lâu dài' in r['reason'] for r in d), s)
    s, d = call('GET', '/api/admin/deletion-requests', st)
    expect('sinh viên không xem được trang quản trị', s in (401, 403), s)
    row = sql("select u.email, u.status, u.deleted_at is not null, p.full_name, coalesce(p.phone, '-') "
              "from identity.users u join identity.student_profiles p on p.user_id = u.id where u.id = %d" % uid)
    e2, status, deleted, name, ph = row.split('|')
    expect('đã ẩn danh: email, tên, số điện thoại', e2.startswith('deleted-') and name == 'Người dùng đã xóa' and ph == '-', row)
    expect('tài khoản bị khóa, có ngày xóa', status == 'locked' and deleted == 't', row)
    s, d = call('POST', '/api/auth/login', None, {'email': email, 'password': 'tram0147x'})
    expect('không đăng nhập được nữa', s == 401, (s, d))
    s, d = call('POST', '/api/admin/users/%d/unlock' % uid, ad)
    expect('quản trị viên không mở khóa được tài khoản đã xóa', s == 400, (s, d))

    print('== Chặn đăng ký lại 90 ngày')
    s, d = call('POST', '/api/auth/register', None, body)
    expect('đăng ký lại cùng email bị chặn', s == 409 and d.get('code') == 'RECENTLY_DELETED', (s, d))
    s, d = call('POST', '/api/auth/register', None, dict(body, email='khac.%d@viecsv.test' % n, phone='+84' + phone[1:]))
    expect('email khác nhưng cùng số điện thoại cũng bị chặn', s == 409 and d.get('code') == 'RECENTLY_DELETED', (s, d))

    print('== Còn việc dang dở thì chưa xóa được')
    old = sql("select coalesce(employer_done_at::text, '') || '|' || coalesce(student_done_at::text, '') from review.works where id = %d" % busy_work)
    sql('update review.works set employer_done_at = null, student_done_at = null where id = %d' % busy_work)
    try:
        bs = token(busy_student, 'student')
        s, d = call('GET', '/api/account/deletion', bs)
        expect('sinh viên đang làm việc: có lý do chặn', s == 200 and d['blockers'], d)
        s, d = call('POST', '/api/account/deletion/otp', bs, {'reason': 'Tôi muốn xóa tài khoản này.'})
        expect('gửi mã bị chặn (ACCOUNT_BUSY)', s == 400 and d.get('code') == 'ACCOUNT_BUSY', (s, d))
    finally:
        e_old, s_old = old.split('|')
        sql("update review.works set employer_done_at = %s, student_done_at = %s where id = %d" % (
            "'%s'" % e_old if e_old else 'null', "'%s'" % s_old if s_old else 'null', busy_work))
    s, d = call('GET', '/api/account/deletion', token(busy_employer, 'employer'))
    expect('nhà tuyển dụng còn tin đang hiển thị: có lý do chặn', s == 200 and any('tin tuyển dụng' in b for b in d['blockers']), d)
finally:
    sql("delete from identity.deleted_accounts where deleted_at > now() - interval '15 minutes' and email_hash = encode(sha256('%s'::bytea), 'hex')" % email)
    sql("delete from identity.users where email = 'khac.%d@viecsv.test' and status = 'unverified'" % n)
    sql("delete from notification.notifications where created_at > now() - interval '15 minutes' and type = 'account_deleted'")
    print('== Đã dọn dấu vết chặn đăng ký của tài khoản thử')

print('\n%s' % ('TẤT CẢ ĐỀU ĐÚNG' if fails == 0 else '%d MỤC SAI' % fails))
sys.exit(1 if fails else 0)
