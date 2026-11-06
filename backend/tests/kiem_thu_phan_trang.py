"""Kiểm thử phân trang kết quả tìm việc (GET /api/jobs/page) qua API Gateway. Chỉ đọc, không ghi dữ liệu.

Chạy: python kiem_thu_phan_trang.py
So với /api/jobs (trả cả danh sách): ghép các trang lại phải ra đúng danh sách đó, cùng thứ tự, không trùng, không sót.
"""
import sys
import urllib.parse

from kiem_thu_doc import call

fails = 0


def expect(label, cond, detail=''):
    global fails
    print('%s %-58s %s' % ('OK ' if cond else 'SAI', label, str(detail)[:90]))
    if not cond:
        fails += 1


def page(**q):
    status, v = call('GET', '/api/jobs/page?' + urllib.parse.urlencode(q))
    assert status == 200, (status, v)
    return v


def full(**q):
    return [j['id'] for j in call('GET', '/api/jobs?' + urllib.parse.urlencode(dict(q, limit=100)))[1]]


first = page()
expect('mặc định trang 1, mỗi trang 10 tin', (first['page'], first['size'], len(first['items'])) == (1, 10, 10),
       (first['page'], first['size'], len(first['items'])))
expect('tổng số tin và số trang khớp nhau', first['totalPages'] == -(-first['total'] // 10), (first['total'], first['totalPages']))

for label, q in [('không lọc', {}), ('từ khóa', {'q': 'nhân viên'}), ('thành phố', {'city': 'Hà Nội'}),
                 ('ngành nghề', {'category': 'Kho vận'}), ('ca làm (truy vấn có DISTINCT)', {'shifts': 'evening,night'}),
                 ('sắp hết hạn', {'sort': 'deadline'}), ('loại tin', {'tier': 'featured'})]:
    p1 = page(**q)
    ids = []
    for n in range(1, p1['totalPages'] + 1):
        ids += [j['id'] for j in page(page=n, **q)['items']]
    want = full(**q)
    same_order = ids == want if 'sort' not in q else sorted(ids) == sorted(want)
    expect('ghép các trang = cả danh sách: ' + label, len(ids) == p1['total'] == len(set(ids)) and same_order,
           '%d tin, %d trang' % (p1['total'], p1['totalPages']))

tiers = [j['tier'] for n in range(1, first['totalPages'] + 1) for j in page(page=n)['items']]
rank = {'urgent': 0, 'featured': 1, 'standard': 2}
expect('qua các trang vẫn tuyển gấp → nổi bật → thường', tiers == sorted(tiers, key=rank.get), ''.join(t[0] for t in tiers))
last = page(page=first['totalPages'])
expect('trang cuối có phần còn lại', len(last['items']) == first['total'] - 10 * (first['totalPages'] - 1), len(last['items']))
expect('trang vượt quá thì rỗng, tổng vẫn đúng', (page(page=99)['items'], page(page=99)['total']) == ([], first['total']))
expect('trang 0 hoặc âm coi như trang 1', page(page=0)['items'] == first['items'] and page(page=-3)['page'] == 1)
expect('cỡ trang bị giới hạn 50', page(size=1000)['size'] == 50)
expect('không có kết quả: 0 tin, 0 trang', (lambda v: (v['total'], v['totalPages'], v['items']))(page(q='khong-co-tin-nao-nhu-vay')) == (0, 0, []))

print('\n%s' % ('TẤT CẢ ĐỀU ĐÚNG' if fails == 0 else '%d MỤC SAI' % fails))
sys.exit(1 if fails else 0)
