"""Kiểm thử các luồng ghi dữ liệu và luồng sự kiện qua API Gateway."""
import sys
import time

from kiem_thu_doc import call, check, token

fails = 0


def t(*a, **k):
    global fails
    ok, v = check(*a, **k)
    if not ok:
        fails += 1
    return v


def wait_for(label, fn, seconds=15):
    """Chờ tới khi fn() trả giá trị đúng (sự kiện đi qua Kafka cần một khoảnh khắc)."""
    global fails
    start = time.time()
    while time.time() - start < seconds:
        v = fn()
        if v:
            print('OK  %-52s sau %.1f giây  %s' % (label, time.time() - start, str(v)[:90]))
            return v
        time.sleep(0.5)
    print('SAI %-52s không thấy sau %d giây' % (label, seconds))
    fails += 1
    return None


student_id, employer_id, admin_id, other_student = (int(x) for x in sys.argv[1:5])
st, em, ad = token(student_id, 'student'), token(employer_id, 'employer'), token(admin_id, 'admin')
st2 = token(other_student, 'student')

print('== Việc đã lưu (recruitment)')
jobs = call('GET', '/api/jobs')[1]
job = jobs[0]
t('lưu việc', 'PUT', '/api/student/saved-jobs/%d' % job['id'], st, expect=204)
saved = t('danh sách đã lưu', 'GET', '/api/student/saved-jobs', st)
t('bỏ lưu', 'DELETE', '/api/student/saved-jobs/%d' % job['id'], st, expect=204)

print('== Sửa hồ sơ ở identity, bản sao ở recruitment tự cập nhật qua Kafka')
p = call('GET', '/api/student/profile', st)[1]
mark = 'Kiểm thử %d' % int(time.time())
body = {k: p[k] for k in ('fullName', 'phone', 'dateOfBirth', 'school', 'major', 'studyYear', 'city', 'skills', 'availability')}
body['bio'] = mark
t('cập nhật hồ sơ', 'PUT', '/api/student/profile', st, body)

print('== Ứng tuyển (recruitment) -> thông báo cho nhà tuyển dụng (communication, qua Kafka)')
before = len(call('GET', '/api/notifications', em)[1])
app = t('ứng tuyển', 'POST', '/api/student/applications', st, {'jobId': job['id'], 'message': 'Em xin ứng tuyển'}, expect=201)
t('ứng tuyển lần hai bị chặn', 'POST', '/api/student/applications', st, {'jobId': job['id']}, expect=409)
wait_for('nhà tuyển dụng nhận thông báo ứng viên mới',
         lambda: [n['title'] for n in call('GET', '/api/notifications', em)[1]][:1]
         if len(call('GET', '/api/notifications', em)[1]) > before else None)
applicants = t('danh sách ứng viên', 'GET', '/api/employer/jobs/%d/applications' % job['id'], em)
mine = [a for a in applicants['applicants'] if a['id'] == app['id']][0]
print('    ứng viên: %s | email %s | CV %s' % (mine['studentName'], 'có' if mine['email'] else 'THIẾU', mine['cvFileName']))
if mine['cvFileName']:
    status, _ = call('GET', '/api/employer/applications/%d/cv' % app['id'], em)
    print('%s xem bản chụp CV của đơn -> %s' % ('OK ' if status == 200 else 'SAI', status))
    fails += status != 200

print('== Nhắn tin: communication hỏi recruitment về đơn ứng tuyển (REST nội bộ)')
conv = t('sinh viên mở trò chuyện từ đơn', 'POST', '/api/chat/conversations', st, {'applicationId': app['id']})
t('sinh viên gửi tin', 'POST', '/api/chat/conversations/%d/messages' % conv['id'], st, {'content': 'Chào anh chị'}, expect=201)
t('nhà tuyển dụng thấy tin chưa đọc', 'GET', '/api/chat/unread', em)
t('nhà tuyển dụng đọc tin', 'GET', '/api/chat/conversations/%d/messages' % conv['id'], em)

print('== Duyệt hồ sơ (recruitment) -> thông báo cho sinh viên')
before = len(call('GET', '/api/notifications', st)[1])
t('nhận hồ sơ', 'POST', '/api/employer/applications/%d/review' % app['id'], em, {'decision': 'accepted', 'feedback': 'Hẹn gặp'})
wait_for('sinh viên nhận thông báo được nhận',
         lambda: [n['type'] for n in call('GET', '/api/notifications', st)[1]][:1]
         if len(call('GET', '/api/notifications', st)[1]) > before else None)

print('== Chốt ứng viên: recruitment gọi communication để mở trò chuyện (REST nội bộ)')
posts = call('GET', '/api/talent-posts')[1]
other = [x for x in posts if x['studentName'] != p['fullName']]
if other:
    pick = t('chốt ứng viên', 'POST', '/api/employer/picks', em, {'postId': other[0]['id']})
    print('    mã cuộc trò chuyện trả về: %s' % (pick or {}).get('conversationId'))
    if not (pick or {}).get('conversationId'):
        fails += 1
        print('SAI không có mã cuộc trò chuyện')

print('== Khóa tài khoản (identity ghi Redis) có hiệu lực ngay ở dịch vụ khác')
t('trước khi khóa: sinh viên khác xem đơn', 'GET', '/api/student/applications', st2)
t('quản trị viên khóa', 'POST', '/api/admin/users/%d/lock' % other_student, ad, {'reason': 'Kiểm thử'})
t('bị khóa: recruitment chặn', 'GET', '/api/student/applications', st2, expect=403)
t('bị khóa: vẫn nhắn hỗ trợ được', 'GET', '/api/support/messages', st2)
wait_for('hộp thư hỗ trợ thấy trạng thái khóa (bản sao tài khoản)',
         lambda: [x for x in [call('POST', '/api/admin/support/users/%d' % other_student, ad)[1]] if x and x.get('locked')])
t('quản trị viên mở khóa', 'POST', '/api/admin/users/%d/unlock' % other_student, ad)
t('mở khóa: recruitment cho qua', 'GET', '/api/student/applications', st2)

print('\nSố kiểm tra sai: %d' % fails)
