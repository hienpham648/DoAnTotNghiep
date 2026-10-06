"""Kiểm thử hai việc qua API Gateway: quản trị viên gỡ thẳng một tin đang hiển thị, sinh viên sửa tin tìm việc.

Chạy: python kiem_thu_go_tin_sua_tin_tim_viec.py <nhà tuyển dụng> <quản trị viên> <sinh viên> <sinh viên khác>
Sinh viên phải đủ hồ sơ và đang có dưới 3 tin tìm việc hiển thị / chờ duyệt.

Script ghi dữ liệu thật vào database (một tin tuyển dụng thử, một tin tìm việc thử, vài thông báo, có thể có
email thật gửi tới các tài khoản dùng để thử) và tự xóa hai tin thử khi chạy xong. Tin tuyển dụng thử được đánh
dấu "đã thanh toán" thẳng trong database (bằng psql) để hiển thị mà không cần chuyển khoản.
"""
import os
import subprocess
import sys
import time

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
    print('%s %-62s %s' % ('OK ' if cond else 'SAI', label, str(detail)[:90]))
    if not cond:
        fails += 1


def sql(statement):
    env = dict(os.environ)
    for line in open(r'Z:\DoAnTotNghiep\services\local.properties', encoding='utf-8'):
        if 'password' in line and '=' in line:
            env['PGPASSWORD'] = line.split('=', 1)[1].strip()
            break
    subprocess.run([PSQL, '-U', 'postgres', '-d', 'viecsv', '-q', '-c', statement], env=env, check=True)


def wait_note(label, tok, kind, text, seconds=15):
    start = time.time()
    while time.time() - start < seconds:
        hit = [n for n in call('GET', '/api/notifications', tok)[1] if n['type'] == kind and text in n['body']]
        if hit:
            return expect(label, True, hit[0]['body'])
        time.sleep(0.5)
    expect(label, False, 'không thấy thông báo %s sau %d giây' % (kind, seconds))


employer, admin, student, other = (int(x) for x in sys.argv[1:5])
em, ad, st, st2 = token(employer, 'employer'), token(admin, 'admin'), token(student, 'student'), token(other, 'student')
category = call('GET', '/api/categories')[1][0]['id']
job_id = post_id = None

try:
    print('== Quản trị viên gỡ thẳng một tin đang hiển thị')
    TITLE = 'Nhân viên phát tờ rơi cuối tuần (tin kiểm thử)'
    job = t('nhà tuyển dụng đăng tin', 'POST', '/api/employer/jobs', em, {
        'title': TITLE, 'categoryId': category, 'city': 'Hà Nội', 'address': 'Số 1 đường thử',
        'latitude': None, 'longitude': None, 'salaryMin': 20000, 'salaryMax': 25000, 'salaryUnit': 'hour',
        'employmentType': 'part_time', 'tier': 'standard', 'cvRequired': False, 'shifts': ['morning'], 'slots': 2,
        'deadline': '2030-01-01', 'description': 'Phát tờ rơi tại các cổng trường vào thứ Bảy, Chủ nhật.', 'requirements': '', 'benefits': ''}, expect=201)
    job_id = job['id']
    t('chưa duyệt thì không gỡ được', 'POST', '/api/admin/jobs/%d/remove' % job_id, ad, {'reason': 'Tin vi phạm quy định'}, expect=400)
    r = t('quản trị viên duyệt', 'POST', '/api/admin/jobs/%d/approve' % job_id, ad)
    if r['status'] != 'approved':
        sql("update recruitment.jobs set status = 'approved', paid_at = now() where id = %d" % job_id)
    expect('tin đang hiển thị cho mọi người', call('GET', '/api/jobs/%d' % job_id)[0] == 200)
    t('sinh viên báo xấu tin', 'POST', '/api/student/jobs/%d/report' % job_id, st2, {'reason': 'Tin yêu cầu đóng tiền giữ chỗ trước khi làm.'}, expect=201)

    t('không nêu lý do thì không gỡ được', 'POST', '/api/admin/jobs/%d/remove' % job_id, ad, {'reason': ''}, expect=400)
    t('lý do quá ngắn', 'POST', '/api/admin/jobs/%d/remove' % job_id, ad, {'reason': 'xấu'}, expect=400)
    t('nhà tuyển dụng không gọi được', 'POST', '/api/admin/jobs/%d/remove' % job_id, em, {'reason': 'Tin vi phạm quy định'}, expect=403)
    t('sinh viên không gọi được', 'POST', '/api/admin/jobs/%d/remove' % job_id, st, {'reason': 'Tin vi phạm quy định'}, expect=403)
    t('tin không tồn tại', 'POST', '/api/admin/jobs/99999999/remove', ad, {'reason': 'Tin vi phạm quy định'}, expect=404)
    removed = t('quản trị viên gỡ tin', 'POST', '/api/admin/jobs/%d/remove' % job_id, ad, {'reason': 'Tin yêu cầu ứng viên đóng tiền giữ chỗ.'})
    expect('tin thành "bị từ chối" kèm lý do', removed['status'] == 'rejected' and 'giữ chỗ' in (removed.get('rejectReason') or ''), removed['status'])
    expect('không còn trong danh sách tìm việc', not [j for j in call('GET', '/api/jobs?q=%s' % 'ki%E1%BB%83m%20th%E1%BB%AD')[1] if j['id'] == job_id])
    t('gỡ lần hai thì báo lỗi', 'POST', '/api/admin/jobs/%d/remove' % job_id, ad, {'reason': 'Tin vi phạm quy định'}, expect=400)
    wait_note('nhà tuyển dụng nhận thông báo kèm lý do', em, 'job_removed', 'giữ chỗ')
    wait_note('sinh viên đã báo xấu được báo kết quả', st2, 'report_resolved', TITLE)
    pending = [x for x in call('GET', '/api/admin/reports?status=pending', ad)[1] if x['jobId'] == job_id]
    expect('báo xấu đang chờ của tin đó đã được đóng', not pending, len(pending))
    mine = [j for j in call('GET', '/api/employer/jobs', em)[1] if j['job']['id'] == job_id]
    expect('nhà tuyển dụng vẫn thấy tin để sửa và gửi lại', mine and mine[0]['job']['status'] == 'rejected')

    print('== Sinh viên sửa tin tìm việc')
    body = {'title': 'Sinh viên tìm việc phục vụ buổi tối (tin kiểm thử)', 'categoryId': category, 'city': 'Hà Nội',
            'shifts': ['evening'], 'expectedSalary': 25000, 'salaryUnit': 'hour',
            'description': 'Mình rảnh các buổi tối trong tuần, đã từng làm phục vụ quán ăn.'}
    post = t('sinh viên đăng tin tìm việc', 'POST', '/api/student/posts', st, body, expect=201)
    post_id = post['id']
    path = '/api/student/posts/%d' % post_id
    edit = dict(body, title='Sinh viên tìm việc phục vụ buổi tối và đêm (tin kiểm thử)', shifts=['evening', 'night'], expectedSalary=30000)
    u = t('sửa khi đang chờ duyệt', 'PUT', path, st, edit)
    expect('nội dung mới được lưu', u['title'] == edit['title'] and sorted(u['shifts']) == ['evening', 'night'] and u['expectedSalary'] == 30000 and u['status'] == 'pending', u['status'])
    t('sinh viên khác không sửa được', 'PUT', path, st2, edit, expect=404)
    t('nhà tuyển dụng không sửa được', 'PUT', path, em, edit, expect=403)
    t('chưa đăng nhập không sửa được', 'PUT', path, None, edit, expect=401)
    t('thiếu tiêu đề thì báo lỗi', 'PUT', path, st, dict(edit, title=''), expect=400)
    t('có lương mà thiếu đơn vị thì báo lỗi', 'PUT', path, st, dict(edit, salaryUnit=''), expect=400)
    t('thành phố ngoài danh mục thì báo lỗi', 'PUT', path, st, dict(edit, city='Thành phố không có'), expect=400)
    u = t('bỏ mức lương (thỏa thuận)', 'PUT', path, st, dict(edit, expectedSalary=None, salaryUnit=''))
    expect('lương và đơn vị đều rỗng', u['expectedSalary'] is None and not u['salaryUnit'])

    t('quản trị viên duyệt', 'POST', '/api/admin/posts/%d/approve' % post_id, ad)
    expect('tin hiện ở trang "Sinh viên tìm việc"', call('GET', '/api/talent-posts/%d' % post_id)[0] == 200)
    u = t('sửa tin đang hiển thị', 'PUT', path, st, dict(edit, description='Mình rảnh buổi tối và đêm, có xe máy, đã từng làm phục vụ quán ăn.'))
    expect('tin quay về chờ duyệt', u['status'] == 'pending', u['status'])
    expect('tạm ẩn khỏi trang công khai', call('GET', '/api/talent-posts/%d' % post_id)[0] == 404)
    wait_note('quản trị viên được báo có tin sửa lại', ad, 'post_pending', edit['title'])

    t('quản trị viên từ chối', 'POST', '/api/admin/posts/%d/reject' % post_id, ad, {'reason': 'Tiêu đề chưa rõ công việc muốn tìm.'})
    u = t('sửa tin bị từ chối', 'PUT', path, st, dict(edit, title='Tìm việc phục vụ nhà hàng ca tối (tin kiểm thử)'))
    expect('được xét lại, không còn lý do từ chối', u['status'] == 'pending' and not u.get('rejectReason'), u['status'])
    t('quản trị viên duyệt lại', 'POST', '/api/admin/posts/%d/approve' % post_id, ad)
    shown = call('GET', '/api/talent-posts/%d' % post_id)
    expect('tin hiện lại với tiêu đề mới', shown[0] == 200 and shown[1]['title'].startswith('Tìm việc phục vụ nhà hàng'))

    t('sinh viên đóng tin', 'POST', path + '/close', st)
    t('tin đã đóng không sửa được', 'PUT', path, st, edit, expect=400)
finally:
    if post_id:
        sql('delete from recruitment.student_posts where id = %d' % post_id)
    if job_id:
        sql('delete from recruitment.jobs where id = %d' % job_id)
    print('    Đã xóa tin tuyển dụng thử và tin tìm việc thử.')

print('\n%s' % ('TẤT CẢ ĐỀU ĐÚNG' if fails == 0 else '%d MỤC SAI' % fails))
sys.exit(1 if fails else 0)
