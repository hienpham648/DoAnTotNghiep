"""Kiểm thử WebSocket (tin nhắn và thông báo tức thì), qua API Gateway.

Phần bảo mật của kết nối:
- Kết nối không kèm token, token sai: bị từ chối. Địa chỉ web lạ (Origin) bị từ chối ngay lúc bắt tay.
- Chỉ đăng ký được hàng đợi riêng của mình; đăng ký đích khác và gửi khung SEND bị từ chối.
Phần tín hiệu:
- Sinh viên gửi tin (REST): nhà tuyển dụng nhận tín hiệu ngay (đo độ trễ), người không liên quan không nhận gì.
- Bên nhận đọc tin: số chưa đọc đổi nên được báo.
- Thông báo tạo từ sự kiện Kafka thật: chuông của người nhận được báo ngay.
Dùng cuộc trò chuyện mẫu giữa sinh viên 1001 và nhà tuyển dụng 1103 (mặc định). Chạy xong xóa tin thử, khôi phục mốc đã đọc,
xóa thông báo thử.
Cần: pip install websocket-client. Hệ thống phải đang chạy (npm run dev).
Chạy: python kiem_thu_websocket.py [mã cuộc trò chuyện] [mã sinh viên] [mã nhà tuyển dụng]
"""
import json
import os
import subprocess
import sys
import time

import websocket

from db_dich_vu import database_cua
from kiem_thu_doc import GATEWAY, call, token

PSQL = r'Z:\AppLaptop\PostgreSQL\bin\psql.exe'
WS = GATEWAY.replace('http', 'ws', 1)
ORIGIN = 'http://localhost:5173'  # địa chỉ web mặc định (WEB_URL); bản máy chủ thật thì đặt VIECSV_ORIGIN
ORIGIN = os.environ.get('VIECSV_ORIGIN', ORIGIN)
fails = 0


def expect(label, cond, detail=''):
    global fails
    print('%s %-66s %s' % ('OK ' if cond else 'SAI', label, str(detail)[:80]))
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


# ---------------------------------------------------------------- STOMP tối thiểu

def frame(command, headers=None, body=''):
    head = ''.join('%s:%s\n' % kv for kv in (headers or {}).items())
    return '%s\n%s\n%s\0' % (command, head, body)


def parse(raw):
    raw = raw if isinstance(raw, str) else raw.decode('utf-8')
    raw = raw.lstrip('\n')
    if not raw:
        return None
    head, _, body = raw.partition('\n\n')
    lines = head.split('\n')
    headers = dict(l.split(':', 1) for l in lines[1:] if ':' in l)
    return lines[0], headers, body.rstrip('\0')


class Stomp:
    def __init__(self, path, tok, origin=ORIGIN):
        self.ws = websocket.create_connection(WS + path, origin=origin, timeout=5)
        self.reply = None
        headers = {'accept-version': '1.2', 'heart-beat': '0,0'}
        if tok:
            headers['Authorization'] = 'Bearer ' + tok
        self.ws.send(frame('CONNECT', headers))
        self.reply = self.read(5)

    def read(self, seconds):
        """Một khung tiếp theo, hoặc None nếu hết thời gian / kết nối đã đóng."""
        self.ws.settimeout(seconds)
        try:
            return parse(self.ws.recv())
        except (websocket.WebSocketTimeoutException, websocket.WebSocketConnectionClosedException, OSError):
            return None

    def send(self, command, headers=None, body=''):
        self.ws.send(frame(command, headers, body))

    def subscribe(self, destination='/user/queue/events'):
        self.send('SUBSCRIBE', {'id': 'sub-0', 'destination': destination})

    def channels(self, seconds):
        """Mọi kênh nhận được trong khoảng thời gian, kèm thời điểm nhận đầu tiên."""
        end = time.time() + seconds
        got, first = [], None
        while time.time() < end:
            f = self.read(max(0.1, end - time.time()))
            if f and f[0] == 'MESSAGE':
                first = first or time.time()
                got += json.loads(f[2]).get('channels', [])
        return got, first

    def wait_for(self, wanted, seconds):
        """Chờ tới khi nhận đủ các kênh mong đợi. Trả về (các kênh đã nhận, giây đã chờ)."""
        start = time.time()
        got = []
        while time.time() - start < seconds and not set(wanted) <= set(got):
            f = self.read(max(0.1, seconds - (time.time() - start)))
            if f and f[0] == 'MESSAGE':
                got += json.loads(f[2]).get('channels', [])
        return got, time.time() - start

    def close(self):
        try:
            self.ws.close()
        except Exception:  # noqa
            pass


def connected(path, tok, origin=ORIGIN):
    """Mở kết nối đã xác thực và đã đăng ký hàng đợi riêng."""
    s = Stomp(path, tok, origin)
    assert s.reply and s.reply[0] == 'CONNECTED', 'Không kết nối được: %s' % (s.reply,)
    s.subscribe()
    time.sleep(0.3)
    return s


conv = int(sys.argv[1]) if len(sys.argv) > 1 else 17
student = int(sys.argv[2]) if len(sys.argv) > 2 else 1001
employer = int(sys.argv[3]) if len(sys.argv) > 3 else 1103
outsider = 1002 if student != 1002 else 1003
stok, etok, otok = token(student, 'student'), token(employer, 'employer'), token(outsider, 'student')

print('== Bảo mật kết nối')
s = Stomp('/ws/chat', None)
expect('CONNECT không kèm token bị từ chối', s.reply and s.reply[0] == 'ERROR', s.reply and s.reply[1].get('message'))
s.close()
s = Stomp('/ws/chat', 'chuoi.token.sai')
expect('CONNECT kèm token sai bị từ chối', s.reply and s.reply[0] == 'ERROR', s.reply and s.reply[1].get('message'))
s.close()
try:
    websocket.create_connection(WS + '/ws/chat', origin='https://trang-la.example', timeout=5).close()
    expect('Địa chỉ web lạ (Origin) bị chặn lúc bắt tay', False)
except websocket.WebSocketBadStatusException as e:
    expect('Địa chỉ web lạ (Origin) bị chặn lúc bắt tay', e.status_code == 403, 'HTTP %s' % e.status_code)

s = Stomp('/ws/chat', stok)
expect('CONNECT kèm token đúng thì vào được', s.reply and s.reply[0] == 'CONNECTED')
s.subscribe('/queue/events')  # hàng đợi chung của bộ môi giới: nghe được tín hiệu của mọi người
f = s.read(2)
expect('Đăng ký hàng đợi chung bị từ chối', f and f[0] == 'ERROR', f and f[1].get('message'))
s.close()
s = connected('/ws/chat', stok)
s.send('SEND', {'destination': '/user/%d/queue/events' % employer}, '{"channels":["chat:999"]}')
f = s.read(2)
expect('Gửi khung SEND lên máy chủ bị từ chối', f and f[0] == 'ERROR', f and f[1].get('message'))
s.close()

print('== Tin nhắn tức thì')
before = sql("select student_last_read_id || ',' || company_last_read_id || ',' || coalesce(last_message_at::text, '') "
             "from chat.conversations where id = %d" % conv)
S1, S2 = connected('/ws/chat', stok), connected('/ws/chat', stok)  # hai tab của sinh viên
E, O = connected('/ws/chat', etok), connected('/ws/chat', otok)
sent = time.time()
status, msg = call('POST', '/api/chat/conversations/%d/messages' % conv, stok, {'content': 'Kiểm thử WebSocket'})
expect('Sinh viên gửi tin qua REST', status == 201, status)
msg_id = msg['id'] if status == 201 else 0

got, waited = E.wait_for(['chat:%d' % conv, 'list:chat', 'unread:messages'], 5)
expect('Nhà tuyển dụng nhận tín hiệu tin mới, chuông chưa đọc, danh sách',
       {'chat:%d' % conv, 'list:chat', 'unread:messages'} <= set(got), got)
print('    độ trễ từ lúc gửi tới lúc bên nhận có tín hiệu: %.0f ms' % ((time.time() - sent) * 1000))
expect('Tín hiệu tới trong chưa đầy 1 giây (cùng máy)', waited < 1.0, '%.2f giây' % waited)
got2, _ = S2.wait_for(['chat:%d' % conv], 3)
expect('Tab khác của người gửi cũng nhận tín hiệu', 'chat:%d' % conv in got2, got2)
expect('Tab khác của người gửi không bị tăng số chưa đọc', 'unread:messages' not in got2, got2)
got3, _ = O.channels(2)
expect('Người không liên quan không nhận được gì', got3 == [], got3)

status, rows = call('GET', '/api/chat/conversations/%d/messages?after=%d' % (conv, max(msg_id - 1, 0)), etok)
expect('Nhà tuyển dụng gọi lại API thấy tin mới', status == 200 and any(m['id'] == msg_id for m in rows), status)
got4, _ = E.wait_for(['unread:messages'], 3)
expect('Đọc xong thì số chưa đọc đổi và được báo', 'unread:messages' in got4, got4)

print('== Thông báo tức thì (sự kiện Kafka thật)')
N = connected('/ws/notifications', etok)
event = json.dumps({'event': 'KiemThuWebSocket', 'userId': employer, 'toAdmins': False, 'type': 'info',
                    'title': 'Kiểm thử WebSocket', 'body': 'Thông báo thử', 'link': None})
subprocess.run(['docker', 'exec', '-i', 'viecsv-kafka', '/opt/kafka/bin/kafka-console-producer.sh',
                '--bootstrap-server', 'localhost:9092', '--topic', 'notification.requested'],
               input=event + '\n', text=True, capture_output=True, encoding='utf-8')
got5, waited = N.wait_for(['unread:notifications'], 10)
expect('Có thông báo mới thì chuông được báo ngay', 'unread:notifications' in got5, '%s, %.2f giây' % (got5, waited))
status, unread = call('GET', '/api/notifications/unread', etok)
expect('Gọi lại API thấy số chưa xem tăng', status == 200 and unread['count'] >= 1, unread)
call('POST', '/api/notifications/read-all', etok)
got6, _ = N.wait_for(['unread:notifications'], 3)
expect('Đánh dấu đã xem thì các tab khác được báo', 'unread:notifications' in got6, got6)
expect('Kênh thông báo không nhận tín hiệu tin nhắn', not any(c.startswith('chat:') for c in got5 + got6), got5 + got6)

print('== Tài khoản bị khóa (trạng thái khóa nằm trong Redis, như khi quản trị viên khóa thật)')
redis = ['docker', 'exec', 'viecsv-redis', 'redis-cli']
subprocess.run(redis + ['set', 'viecsv:locked:%d' % outsider, '1'], capture_output=True)
try:
    L = Stomp('/ws/notifications', otok)
    expect('Tài khoản bị khóa không nối được kênh thông báo', L.reply and L.reply[0] == 'ERROR', L.reply and L.reply[1].get('message'))
    L.close()
    L = Stomp('/ws/chat', otok)
    expect('Tài khoản bị khóa vẫn nối được kênh chat (để giải trình)', L.reply and L.reply[0] == 'CONNECTED')
    L.close()
finally:
    subprocess.run(redis + ['del', 'viecsv:locked:%d' % outsider], capture_output=True)

for sock in (S1, S2, E, O, N):
    sock.close()

# Dọn dẹp: xóa tin thử, trả mốc đã đọc và thời điểm tin cuối như cũ, xóa thông báo thử
if msg_id:
    sql("delete from chat.messages where id = %d" % msg_id)
a, b, c = (before.split(',') + ['', '', ''])[:3]
sql("update chat.conversations set student_last_read_id = %s, company_last_read_id = %s, last_message_at = %s where id = %d"
    % (a or 0, b or 0, ("'%s'" % c) if c else 'null', conv))
sql("delete from notification.notifications where user_id = %d and title = 'Kiểm thử WebSocket'" % employer)

print('\nSAI: %d' % fails if fails else '\nTất cả đều đúng')
sys.exit(1 if fails else 0)
