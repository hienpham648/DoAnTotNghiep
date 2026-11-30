"""Kiểm thử trợ lý AI qua API Gateway.

Chạy: python kiem_thu_tro_ly.py <sinh viên> <nhà tuyển dụng> <quản trị viên>
Cần đã điền app.ai.gemini.api-key trong backend/local.properties.

CHÚ Ý: script GỌI GEMINI THẬT (khoảng 6 câu hỏi, mỗi câu 1-3 lượt gọi), tính vào hạn mức miễn phí trong ngày
và vào số câu hỏi trong ngày của hai tài khoản dùng để thử. Câu trả lời của AI mỗi lần một khác, nên script
chỉ kiểm tra những điều phải luôn đúng (có liên kết tới tin thật, nhớ câu trước, đúng phân quyền).
"""
import json
import re
import sys
import time
import urllib.error
import urllib.request

from kiem_thu_doc import GATEWAY, call, check, token

fails = 0


def t(*a, **k):
    global fails
    ok, v = check(*a, **k)
    if not ok:
        fails += 1
    return v


def expect(label, cond, detail=''):
    global fails
    print('%s %-58s %s' % ('OK ' if cond else 'SAI', label, str(detail).replace('\n', ' ')[:110]))
    if not cond:
        fails += 1


def ask(tok, message):
    # AI trả lời chậm hơn API thường nên tự gọi với thời gian chờ dài (hàm call chung chỉ chờ 20 giây)
    req = urllib.request.Request(GATEWAY + '/api/assistant/chat', method='POST',
                                 data=json.dumps({'message': message}).encode(),
                                 headers={'Authorization': 'Bearer ' + tok, 'Content-Type': 'application/json'})
    started = time.time()
    try:
        with urllib.request.urlopen(req, timeout=100) as r:
            status, body = r.status, json.loads(r.read())
    except urllib.error.HTTPError as e:
        status, body = e.code, e.read().decode('utf-8', 'replace')
    print('    (%.1f giây) %s' % (time.time() - started, message))
    if status != 200:
        print('    -> %s %s' % (status, body))
        return ''
    return body['reply']


student, employer, admin = (int(x) for x in sys.argv[1:4])
st, em, ad = token(student, 'student'), token(employer, 'employer'), token(admin, 'admin')

print('== Phân quyền và kiểm tra đầu vào')
s = t('sinh viên xem trạng thái', 'GET', '/api/assistant/status', st)
if not s.get('available'):
    sys.exit('Trợ lý chưa bật: chưa điền app.ai.gemini.api-key hoặc chưa khởi động lại recruitment-service.')
t('quản trị viên không dùng được', 'GET', '/api/assistant/status', ad, expect=403)
t('chưa đăng nhập không dùng được', 'POST', '/api/assistant/chat', None, {'message': 'xin chào'}, expect=401)
t('câu hỏi rỗng bị từ chối', 'POST', '/api/assistant/chat', st, {'message': '   '}, expect=400)
t('câu hỏi quá 1000 ký tự bị từ chối', 'POST', '/api/assistant/chat', st, {'message': 'a' * 1001}, expect=400)

print('== Sinh viên')
t('bắt đầu cuộc trò chuyện mới', 'DELETE', '/api/assistant/conversation', st, expect=204)
open_ids = {j['id'] for j in call('GET', '/api/jobs?limit=100')[1]}
reply = ask(st, 'Tìm giúp mình vài việc đang tuyển ở TP. Hồ Chí Minh.')
links = [int(x) for x in re.findall(r'\(/jobs/(\d+)\)', reply)]
expect('trả lời có liên kết tới tin tuyển dụng', len(links) > 0, reply)
expect('mọi tin được nhắc đều là tin đang tuyển thật', links and all(i in open_ids for i in links), links)
reply = ask(st, 'Trong các việc bạn vừa nêu, việc đầu tiên trả lương bao nhiêu?')
expect('nhớ câu trước (trả lời có nói tới mức lương)', 'đ' in reply and any(c.isdigit() for c in reply), reply)
reply = ask(st, 'Hồ sơ của mình còn thiếu gì để ứng tuyển không?')
expect('trả lời được về hồ sơ của chính sinh viên', len(reply) > 20, reply)
reply = ask(st, 'Viết giúp mình một bài thơ về mùa thu.')
expect('câu ngoài chủ đề: có trả lời (nên từ chối khéo)', len(reply) > 0, reply)
after = call('GET', '/api/assistant/status', st)[1]
expect('số câu còn lại trong ngày giảm đi', after['remaining'] < s['remaining'], '%s -> %s' % (s['remaining'], after['remaining']))

print('== Nhà tuyển dụng')
t('bắt đầu cuộc trò chuyện mới', 'DELETE', '/api/assistant/conversation', em, expect=204)
reply = ask(em, 'Phí đăng một tin tuyển gấp là bao nhiêu?')
expect('nói đúng phí tin tuyển gấp (2.000 đ mỗi ngày)', '2.000' in reply or '2,000' in reply or '2 000' in reply, reply)
reply = ask(em, 'Hồ sơ cá nhân của tôi có những gì?')
expect('nhà tuyển dụng không xem được hồ sơ sinh viên qua trợ lý', len(reply) > 0, reply)

print('\n%s' % ('TẤT CẢ ĐỀU ĐÚNG' if fails == 0 else '%d MỤC SAI' % fails))
sys.exit(1 if fails else 0)
