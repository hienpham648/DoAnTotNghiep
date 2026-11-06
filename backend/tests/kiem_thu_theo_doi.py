"""Kiểm thử "Theo dõi tuyển dụng" của nhà tuyển dụng và việc đếm lượt xem tin, qua API Gateway.

Chạy: python kiem_thu_theo_doi.py <nhà tuyển dụng> <nhà tuyển dụng khác> <quản trị viên> <sinh viên 1> <sinh viên 2>
Script làm tăng lượt xem thật của một tin đang tuyển của nhà tuyển dụng đầu (4 lượt mỗi lần chạy); không ghi gì khác.
Lượt xem lọc trùng trong 30 phút bằng Redis, nên chạy lại ngay thì script tự xóa các khóa lọc trùng của chính nó.
"""
import subprocess
import sys

from kiem_thu_doc import call, token

fails = 0


def expect(label, cond, detail=''):
    global fails
    print('%s %-62s %s' % ('OK ' if cond else 'SAI', label, str(detail)[:90]))
    if not cond:
        fails += 1


employer, other, admin, s1, s2 = (int(x) for x in sys.argv[1:6])
em, oe, ad, st1, st2 = token(employer, 'employer'), token(other, 'employer'), token(admin, 'admin'), token(s1, 'student'), token(s2, 'student')


def stats(tok=em):
    return call('GET', '/api/employer/stats', tok)


status, s = stats()
expect('nhà tuyển dụng xem được', status == 200 and s['days'] == 30 and len(s['daily']) == 30, (status, len(s.get('daily', []))))
expect('sinh viên không xem được', stats(st1)[0] == 403)
expect('chưa đăng nhập không xem được', stats(None)[0] == 401)

print('== Số liệu khớp với trang Tin tuyển dụng')
mine = {m['job']['id']: m for m in call('GET', '/api/employer/jobs', em)[1]}
rows = {j['id']: j for j in s['jobs']}
expect('đủ mọi tin của mình, không lẫn tin công ty khác', set(rows) == set(mine), (len(rows), len(mine)))
expect('số hồ sơ từng tin khớp', all(rows[i]['applications'] == mine[i]['applicants'] for i in mine))
expect('số đã nhận từng tin khớp', all(rows[i]['accepted'] == mine[i]['accepted'] for i in mine))
expect('hồ sơ = chờ xử lý + đã nhận + không phù hợp', all(r['applications'] == r['pending'] + r['accepted'] + r['rejected'] for r in rows.values()))
t = s['totals']
expect('tổng = cộng các tin', (t['views'], t['applications'], t['pending'], t['accepted']) == tuple(
    sum(r[k] for r in rows.values()) for k in ('views', 'applications', 'pending', 'accepted')), t)
dash = call('GET', '/api/employer/dashboard', em)[1]
expect('hồ sơ chờ xử lý, đã nhận khớp trang Tổng quan', (t['pending'], t['accepted']) == (dash['pendingApplications'], dash['acceptedApplications']),
       (t['pending'], t['accepted'], dash['pendingApplications'], dash['acceptedApplications']))
expect('biểu đồ: 30 ngày liên tiếp, tổng không vượt tổng hồ sơ', sum(d['applications'] for d in s['daily']) <= t['applications']
       and [d['date'] for d in s['daily']] == sorted(d['date'] for d in s['daily']), sum(d['applications'] for d in s['daily']))
other_rows = {j['id'] for j in stats(oe)[1]['jobs']}
expect('nhà tuyển dụng khác thấy số liệu của họ, không trùng tin', not (other_rows & set(rows)))

print('== Đếm lượt xem')
job = next(j for j in s['jobs'] if j['status'] == 'approved')
jid = job['id']
# Xóa dấu "vừa xem" của các lần chạy trước để kiểm thử lặp lại được
subprocess.run('docker exec viecsv-redis sh -c "redis-cli --scan --pattern \'viecsv:view:%d:*\' | xargs -r redis-cli del"' % jid,
               shell=True, capture_output=True)


def views():
    return next(j['views'] for j in stats()[1]['jobs'] if j['id'] == jid)


base = views()
call('GET', '/api/jobs/%d' % jid, st1)
expect('sinh viên xem: +1', views() == base + 1, (base, views()))
call('GET', '/api/jobs/%d' % jid, st1)
call('GET', '/api/jobs/%d' % jid, st1)
expect('cùng người xem lại trong 30 phút: không tăng', views() == base + 1, views())
call('GET', '/api/jobs/%d' % jid, st2)
expect('sinh viên khác xem: +1', views() == base + 2, views())
call('GET', '/api/jobs/%d' % jid, None)
call('GET', '/api/jobs/%d' % jid, None)
expect('khách xem (cùng một máy, hai lần): +1', views() == base + 3, views())
call('GET', '/api/jobs/%d' % jid, em)
expect('chủ tin tự xem: không tính', views() == base + 3, views())
call('GET', '/api/jobs/%d' % jid, ad)
expect('quản trị viên xem: không tính', views() == base + 3, views())
call('GET', '/api/jobs/%d' % jid, oe)
expect('nhà tuyển dụng khác xem: +1', views() == base + 4, views())
call('GET', '/api/jobs?limit=50')
expect('xem danh sách không tính là xem tin', views() == base + 4, views())

print('\n%s' % ('TẤT CẢ ĐỀU ĐÚNG' if fails == 0 else '%d MỤC SAI' % fails))
sys.exit(1 if fails else 0)
