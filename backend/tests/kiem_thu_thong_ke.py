"""Kiểm thử API thống kê, báo cáo của quản trị viên qua API Gateway. Chỉ đọc, không ghi dữ liệu.

Chạy: python kiem_thu_thong_ke.py <quản trị viên> <nhà tuyển dụng>
Đối chiếu số liệu thống kê với chính các API khác của hệ thống và với nhau (tổng các kỳ = tổng cả khoảng).
"""
import sys
import urllib.parse
from datetime import date, timedelta

from kiem_thu_doc import call, token

fails = 0


def expect(label, cond, detail=''):
    global fails
    print('%s %-62s %s' % ('OK ' if cond else 'SAI', label, str(detail)[:90]))
    if not cond:
        fails += 1


admin, employer = int(sys.argv[1]), int(sys.argv[2])
ad, em = token(admin, 'admin'), token(employer, 'employer')


def stats(tok=ad, **q):
    return call('GET', '/api/admin/stats' + ('?' + urllib.parse.urlencode(q) if q else ''), tok)


today = date.today()
status, s = stats()
expect('mặc định: 30 ngày gần nhất, theo ngày', status == 200 and s['bucket'] == 'day' and len(s['points']) == 30
       and s['to'] == today.isoformat() and s['from'] == (today - timedelta(days=29)).isoformat(), (status, s.get('from'), s.get('to')))
expect('nhà tuyển dụng không xem được', stats(em)[0] == 403)
expect('chưa đăng nhập không xem được', stats(None)[0] == 401)

KEYS = ['jobs', 'applications', 'students', 'employers', 'payments', 'revenue']
# Khoảng ngắn thì gộp theo ngày
SHORT = today - timedelta(days=59)
status, short = stats(**{'from': SHORT.isoformat(), 'to': today.isoformat()})
expect('khoảng 60 ngày: gộp theo ngày, không sót ngày trống', status == 200 and short['bucket'] == 'day'
       and len(short['points']) == 60, (short['bucket'], len(short['points'])))
# Khoảng dài (từ trước mọi dữ liệu) thì gộp theo tháng, dùng để đối chiếu tổng với các trang khác
START = date(2026, 7, 1)
status, wide = stats(**{'from': START.isoformat(), 'to': today.isoformat()})
expect('khoảng từ 01/07: gộp theo tháng, đủ các tháng', status == 200 and wide['bucket'] == 'month'
       and len(wide['points']) == (today.year - START.year) * 12 + today.month - START.month + 1, (wide['bucket'], len(wide['points'])))
expect('các ngày liên tiếp, tăng dần', [p['date'] for p in wide['points']] == sorted({p['date'] for p in wide['points']}))
for k in KEYS:
    expect('tổng các ngày = tổng cả kỳ: ' + k, sum(p[k] for p in wide['points']) == wide['totals'][k], wide['totals'][k])

# Đối chiếu với các API khác: mọi tin, mọi đơn đều được tạo sau 01/09/2026
dash = call('GET', '/api/admin/dashboard', ad)[1]
all_jobs = sum(len(call('GET', '/api/admin/jobs?status=' + st, ad)[1]) for st in ['pending', 'awaiting_payment', 'approved', 'rejected', 'closed'])
expect('số tin đăng khớp với trang kiểm duyệt', wide['totals']['jobs'] == all_jobs, (wide['totals']['jobs'], all_jobs))
expect('số sinh viên, nhà tuyển dụng khớp trang Tổng quan', (wide['totals']['students'], wide['totals']['employers']) == (dash['students'], dash['employers']),
       (wide['totals']['students'], wide['totals']['employers'], dash['students'], dash['employers']))
expect('doanh thu, số giao dịch khớp trang Tổng quan', (wide['totals']['revenue'], wide['totals']['payments']) == (dash['revenue'], dash['paidPayments']),
       (wide['totals']['revenue'], dash['revenue']))
expect('tổng theo trạng thái = tổng tin', sum(c['count'] for c in wide['jobsByStatus']) == wide['totals']['jobs'])
expect('tổng theo loại tin = tổng tin', sum(c['count'] for c in wide['jobsByTier']) == wide['totals']['jobs'])
expect('tổng theo địa điểm = tổng tin', sum(c['count'] for c in wide['jobsByCity']) == wide['totals']['jobs'])
expect('tổng theo ngành nghề = tổng tin và tổng lượt ứng tuyển',
       (sum(c['jobs'] for c in wide['byCategory']), sum(c['applications'] for c in wide['byCategory'])) == (wide['totals']['jobs'], wide['totals']['applications']))
expect('có đủ mọi ngành nghề, kể cả ngành không có tin', len(wide['byCategory']) == len(call('GET', '/api/categories')[1]), len(wide['byCategory']))
expect('tổng theo kết quả = tổng lượt ứng tuyển', sum(c['count'] for c in wide['applicationsByStatus']) == wide['totals']['applications'])
top = wide['topCompanies']
expect('nhà tuyển dụng tiêu biểu: tối đa 10, xếp theo lượt ứng tuyển giảm dần',
       len(top) <= 10 and sum(c['jobs'] for c in top) <= wide['totals']['jobs'] and [c['applications'] for c in top] == sorted((c['applications'] for c in top), reverse=True),
       [(c['name'], c['jobs'], c['applications'], c['accepted']) for c in top])

status, year = stats(**{'from': (today - timedelta(days=364)).isoformat(), 'to': today.isoformat()})
expect('12 tháng: gộp theo tháng, mỗi điểm là ngày đầu tháng', status == 200 and year['bucket'] == 'month'
       and 12 <= len(year['points']) <= 13 and all(p['date'].endswith('-01') for p in year['points']), len(year['points']))
for k in KEYS:
    expect('theo tháng, tổng các tháng = tổng cả kỳ: ' + k, sum(p[k] for p in year['points']) == year['totals'][k], year['totals'][k])
expect('theo ngày và theo tháng ra cùng tổng', all(year['totals'][k] == wide['totals'][k] for k in KEYS))

# Kỳ trước: hai nửa liền nhau thì "kỳ trước" của nửa sau phải bằng tổng của nửa đầu
half = 10
a_from, a_to = today - timedelta(days=2 * half - 1), today - timedelta(days=half)
first = stats(**{'from': a_from.isoformat(), 'to': a_to.isoformat()})[1]
second = stats(**{'from': (a_to + timedelta(days=1)).isoformat(), 'to': today.isoformat()})[1]
expect('"kỳ trước" của kỳ sau = tổng của kỳ liền trước', second['previous'] == first['totals'], (second['previous'], first['totals']))

one = stats(**{'from': today.isoformat(), 'to': today.isoformat()})[1]
expect('một ngày: đúng một điểm', len(one['points']) == 1 and one['points'][0]['date'] == today.isoformat())
empty = stats(**{'from': '2025-01-01', 'to': '2025-01-31'})[1]
expect('kỳ không có gì: mọi số bằng 0, vẫn đủ 31 ngày', all(v == 0 for v in empty['totals'].values()) and len(empty['points']) == 31)
expect('ngày bắt đầu sau ngày kết thúc', stats(**{'from': '2026-10-05', 'to': '2026-10-01'})[0] == 400)
expect('khoảng quá 3 năm', stats(**{'from': '2020-01-01', 'to': today.isoformat()})[0] == 400)
expect('ngày sai định dạng', stats(**{'from': 'hom-qua', 'to': today.isoformat()})[0] == 400)

print('\n%s' % ('TẤT CẢ ĐỀU ĐÚNG' if fails == 0 else '%d MỤC SAI' % fails))
sys.exit(1 if fails else 0)
