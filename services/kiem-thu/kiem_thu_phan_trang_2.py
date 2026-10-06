"""Kiểm thử phân trang ở server của các danh sách chung: tin tìm việc (công khai), tin chờ kiểm duyệt,
tin tìm việc chờ duyệt, người dùng. Chỉ đọc, không ghi dữ liệu.

Chạy: python kiem_thu_phan_trang_2.py <quản trị viên>
Mỗi API: không gửi page thì trả cả danh sách như trước; gửi page thì trả một trang, tổng số dòng nằm trong
header X-Total-Count. Ghép các trang lại phải ra đúng danh sách đầy đủ.
"""
import json
import sys
import urllib.error
import urllib.parse
import urllib.request

from kiem_thu_doc import GATEWAY, token

fails = 0


def expect(label, cond, detail=''):
    global fails
    print('%s %-66s %s' % ('OK ' if cond else 'SAI', label, str(detail)[:80]))
    if not cond:
        fails += 1


def fetch(path, tok=None, **q):
    """Trả (mã trạng thái, danh sách, tổng trong header hoặc None)."""
    req = urllib.request.Request(GATEWAY + path + ('?' + urllib.parse.urlencode(q) if q else ''))
    if tok:
        req.add_header('Authorization', 'Bearer ' + tok)
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            total = r.headers.get('X-Total-Count')
            return r.status, json.loads(r.read()), None if total is None else int(total)
    except urllib.error.HTTPError as e:
        return e.code, None, None


ad = token(int(sys.argv[1]), 'admin')


def check_paging(label, path, tok, key, size, **q):
    status, everything, total_all = fetch(path, tok, **q)
    ids_all = [key(x) for x in everything]
    expect('%s: không gửi page thì trả cả danh sách, có tổng' % label, status == 200 and total_all == len(everything), (status, total_all))
    _, first, total = fetch(path, tok, page=1, size=size, **q)
    expect('%s: trang 1 có tối đa %d dòng, tổng đúng' % (label, size), len(first) == min(size, len(everything)) and total == len(everything), (len(first), total))
    pages = -(-len(everything) // size)
    ids = []
    for n in range(1, pages + 1):
        ids += [key(x) for x in fetch(path, tok, page=n, size=size, **q)[1]]
    expect('%s: ghép %d trang = cả danh sách, không trùng không sót' % (label, pages), sorted(ids) == sorted(ids_all) and len(set(ids)) == len(ids), len(ids))
    _, beyond, total = fetch(path, tok, page=pages + 5, size=size, **q)
    expect('%s: trang vượt quá thì rỗng, tổng vẫn đúng' % label, beyond == [] and total == len(everything))
    expect('%s: trang 0 coi như trang 1' % label, fetch(path, tok, page=0, size=size, **q)[1] == first)
    return everything


posts = check_paging('tin tìm việc công khai', '/api/talent-posts', None, lambda p: p['id'], 1)
if posts:
    city = posts[0]['city']
    _, filtered, total = fetch('/api/talent-posts', None, page=1, size=50, city=city)
    expect('tin tìm việc: phân trang giữ bộ lọc', filtered and all(p['city'] == city for p in filtered) and total == len(filtered), (city, total))
expect('tin tìm việc: limit cũ vẫn dùng được (trang chủ lấy 4 tin)', len(fetch('/api/talent-posts', None, limit=1)[1]) == min(1, len(posts)))

jobs = check_paging('tin đang tuyển (kiểm duyệt)', '/api/admin/jobs', ad, lambda r: r['job']['id'], 5, status='approved')
_, page1, _ = fetch('/api/admin/jobs', ad, page=1, size=5, status='approved')
expect('tin kiểm duyệt: trang 1 là 5 tin mới nhất', [r['job']['id'] for r in page1] == [r['job']['id'] for r in jobs[:5]], [r['job']['id'] for r in page1])
expect('tin kiểm duyệt: cỡ trang bị giới hạn 100', len(fetch('/api/admin/jobs', ad, page=1, size=1000, status='approved')[1]) <= 100)
expect('tin kiểm duyệt: chưa đăng nhập không xem được', fetch('/api/admin/jobs', None, page=1)[0] == 401)

check_paging('tin tìm việc đã duyệt (quản trị)', '/api/admin/posts', ad, lambda p: p['id'], 1, status='approved')

users = check_paging('người dùng', '/api/admin/users', ad, lambda u: u['id'], 2)
_, students, total = fetch('/api/admin/users', ad, page=1, size=2, role='student')
all_students = [u for u in users if u['role'] == 'student']
expect('người dùng: lọc vai trò rồi mới cắt trang', all(u['role'] == 'student' for u in students) and total == len(all_students), (len(students), total))
word = users[0]['email'].split('@')[0][:4]
_, found, total = fetch('/api/admin/users', ad, page=1, size=50, q=word)
expect('người dùng: tìm theo từ khóa có tổng đúng', found and total == len(found) and all(word in (u['email'] + u['name']).lower() for u in found), (word, total))

print('\n%s' % ('TẤT CẢ ĐỀU ĐÚNG' if fails == 0 else '%d MỤC SAI' % fails))
sys.exit(1 if fails else 0)
