"""Kiểm thử gợi ý việc làm thông minh qua API Gateway.

Chạy: python kiem_thu_goi_y.py <sinh viên> <nhà tuyển dụng> <quản trị viên>
Sinh viên phải đủ hồ sơ để ứng tuyển và có thành phố, kỹ năng; nhà tuyển dụng phải CÒN lượt đăng tin miễn phí.

Thử: tùy chỉnh gợi ý (ca muốn làm), điểm = hợp ngành 50 + cùng thành phố 30 + đúng ca 20, lý do; phần hợp ngành
so bằng bảng từ khóa khi tin chưa có vector, và bằng AI (Gemini embedding) khi đã có (chờ tối đa 90 giây để
recruitment-service tính vector); độ phù hợp ở trang chi tiết (kể cả tin ở thành phố khác), "Không quan tâm" và
hoàn tác, ghi lượt xem / lượt bấm, tin đã ứng tuyển không còn được gợi ý, số liệu cho quản trị viên, phân quyền.
Chạy xong tự xóa tin thử (hành vi gắn với tin bị xóa theo) và trả tùy chỉnh gợi ý của sinh viên như cũ.
"""
import os
import subprocess
import sys
import time

from datetime import date, timedelta

from db_dich_vu import database_cua
from kiem_thu_doc import call, check, token

# Tin hiển thị tối đa 90 ngày, tin miễn phí tối đa 7 ngày: hạn nộp tính từ hôm nay
HAN_NOP = (date.today() + timedelta(days=5)).isoformat()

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
    print('%s %-62s %s' % ('OK ' if cond else 'SAI', label, str(detail)[:100]))
    if not cond:
        fails += 1


def psql(statement):
    env = dict(os.environ, PGCLIENTENCODING='UTF8')
    for line in open(r'Z:\DoAnTotNghiep\backend\local.properties', encoding='utf-8'):
        if line.startswith('spring.datasource.password='):
            env['PGPASSWORD'] = line.split('=', 1)[1].strip()
    out = subprocess.run([PSQL, '-U', 'postgres', '-d', database_cua(statement), '-At', '-c', statement], env=env,
                         capture_output=True, text=True, encoding='utf-8')
    return out.stdout.strip()


student, employer, admin = (int(x) for x in sys.argv[1:4])
st, em, ad = token(student, 'student'), token(employer, 'employer'), token(admin, 'admin')

before_prefs = call('GET', '/api/student/job-preferences', st)[1]
profile = call('GET', '/api/student/profile', st)[1]
city, skills = profile['city'], [s for s in profile.get('skills', [])]
if not city or not skills:
    sys.exit('Sinh viên %d cần có thành phố và ít nhất một kỹ năng trong hồ sơ.' % student)
skill = skills[0] if isinstance(skills[0], str) else skills[0]['name']
before_metrics = call('GET', '/api/admin/stats/recommendations', ad)[1]
job_id = None


def recs():
    return call('GET', '/api/student/recommendations', st)[1]


def find(result, jid):
    return [r for r in result['items'] if r['job']['id'] == jid]


try:
    print('== Phân quyền')
    t('nhà tuyển dụng không gọi được', 'GET', '/api/student/recommendations', em, expect=403)
    t('khách không gọi được', 'GET', '/api/student/recommendations', None, expect=401)
    t('khách không xem được độ phù hợp', 'GET', '/api/student/recommendations/jobs/1', None, expect=401)

    print('== Tùy chỉnh gợi ý')
    t('ca không hợp lệ', 'PUT', '/api/student/job-preferences', st, {'shifts': ['sunday'], 'minHourly': None}, expect=400)
    p = t('chọn ca tối', 'PUT', '/api/student/job-preferences', st, {'shifts': ['evening']})
    expect('đã lưu', p['shifts'] == ['evening'], p)
    expect('đọc lại đúng', call('GET', '/api/student/job-preferences', st)[1] == p)

    print('== Tin hợp hồ sơ được gợi ý với điểm cao và lý do')
    categories = call('GET', '/api/categories')[1]
    category = [c for c in categories if c['name'] == 'Bán hàng'] or categories[:1]
    job = t('đăng tin thử (cùng thành phố, ca tối, cần kỹ năng)', 'POST', '/api/employer/jobs', em, {
        'title': 'Tin thu goi y %s' % skill, 'categoryId': category[0]['id'], 'city': city, 'address': 'Số 1 đường thử',
        'latitude': None, 'longitude': None, 'salaryMin': 25000, 'salaryMax': 30000, 'salaryUnit': 'hour', 'hoursPerShift': 4, 'daysMin': 3, 'daysMax': 5,
        'employmentType': 'part_time', 'tier': 'standard', 'cvRequired': False, 'shifts': ['evening'], 'slots': 1,
        'deadline': HAN_NOP, 'description': 'Tin thử, sẽ bị xóa. Cần kỹ năng %s.' % skill, 'requirements': '',
        'benefits': ''}, expect=201)
    job_id = job['id']
    approved = t('duyệt tin', 'POST', '/api/admin/jobs/%d/approve' % job_id, ad)
    if approved['status'] != 'approved':
        sys.exit('Tài khoản %d hết lượt miễn phí nên tin thử đang chờ thanh toán; không thử tiếp được.' % employer)
    r = recs()
    mine = find(r, job_id)
    expect('tin chưa có vector vẫn được gợi ý (so bằng bảng từ khóa)', bool(mine), [x['job']['id'] for x in r['items']][:10])
    if mine:
        m = mine[0]
        expect('đủ 3 tiêu chí: 100%', m['score'] == 100, m)
        # Sinh viên có ngành học thì lý do ghi theo ngành, không có thì ghi theo kỹ năng
        expect('lý do có ngành học hoặc kỹ năng, và ca tối (tối đa 3 lý do)', any('kỹ năng' in x or 'ngành học' in x for x in m['reasons'])
               and any('ca tối' in x for x in m['reasons']) and len(m['reasons']) <= 3, m['reasons'])
    expect('không còn báo thiếu ca', 'shifts' not in r['missing'], r['missing'])
    expect('điểm giảm dần', all(a['score'] >= b['score'] for a, b in zip(r['items'], r['items'][1:])), [x['score'] for x in r['items']])
    expect('không gợi ý việc ở thành phố khác', all(x['job']['city'] == city for x in r['items']))

    print('== AI: recruitment-service tính vector Gemini cho tin mới (mỗi phút), rồi so theo nghĩa')
    start = time.time()
    while time.time() - start < 90 and psql('select count(*) from recruitment.job_embeddings where job_id = %d' % job_id) != '1':
        time.sleep(3)
    has_vector = psql('select count(*) from recruitment.job_embeddings where job_id = %d' % job_id) == '1'
    expect('tin thử đã có vector', has_vector, 'sau %.0f giây' % (time.time() - start))
    expect('vector của sinh viên đã lưu', psql('select count(*) from recruitment.student_embeddings where student_id = %d' % student) == '1')
    r = recs()
    expect('gợi ý đang dùng AI', r['ai'] is True, r['ai'])
    mine = find(r, job_id)
    expect('tin thử vẫn được gợi ý, lý do có AI', mine and any(x.startswith('AI:') for x in mine[0]['reasons']), mine[0]['reasons'] if mine else None)

    print('== Độ phù hợp ở trang chi tiết tin')
    mt = t('độ phù hợp với tin thử', 'GET', '/api/student/recommendations/jobs/%d' % job_id, st)
    expect('khớp điểm trong danh sách', not mine or mt['score'] == mine[0]['score'], (mt['score'], mine[0]['score'] if mine else None))
    t('tin không tồn tại', 'GET', '/api/student/recommendations/jobs/999999', st, expect=404)
    far = [j for j in call('GET', '/api/jobs?limit=100')[1] if j['city'] != city]
    if far:
        mf = t('tin ở thành phố khác', 'GET', '/api/student/recommendations/jobs/%d' % far[0]['id'], st)
        expect('ghi rõ khác thành phố, điểm thấp hơn', any('khác thành phố' in g for g in mf['gaps']) and mf['score'] < mt['score'], mf)
    t('đổi sang ca sáng', 'PUT', '/api/student/job-preferences', st, {'shifts': ['morning']})
    mt2 = call('GET', '/api/student/recommendations/jobs/%d' % job_id, st)[1]
    # Phần ngành nghề do AI chấm ra số lẻ nên sau khi làm tròn có thể chênh 19–21 điểm
    expect('không có ca muốn làm: mất khoảng 20 điểm, báo thiếu', 19 <= mt['score'] - mt2['score'] <= 21 and any('ca' in g for g in mt2['gaps']), (mt['score'], mt2['score'], mt2['gaps']))
    t('trả lại ca tối', 'PUT', '/api/student/job-preferences', st, {'shifts': ['evening']})

    print('== Hành vi: xem tin, bấm từ gợi ý, không quan tâm')
    t('sinh viên mở trang chi tiết tin', 'GET', '/api/jobs/%d' % job_id, st)
    expect('ghi một lượt xem', psql("select times from recruitment.job_interactions where student_id = %d and job_id = %d and kind = 'view'"
                                    % (student, job_id)) == '1')
    expect('ghi tin đã được gợi ý', psql("select count(*) from recruitment.job_interactions where student_id = %d and job_id = %d and kind = 'rec_shown'"
                                         % (student, job_id)) == '1')
    t('bấm vào tin từ gợi ý', 'POST', '/api/student/recommendations/%d/click' % job_id, st, expect=204)
    t('bấm tin không tồn tại', 'POST', '/api/student/recommendations/999999/click', st, expect=404)
    t('không quan tâm', 'POST', '/api/student/recommendations/%d/dismiss' % job_id, st, expect=204)
    expect('tin không còn được gợi ý', not find(recs(), job_id))
    t('hoàn tác', 'DELETE', '/api/student/recommendations/%d/dismiss' % job_id, st, expect=204)
    expect('tin được gợi ý lại', bool(find(recs(), job_id)))

    print('== Ứng tuyển: tin không còn được gợi ý, số liệu tính lượt ứng tuyển từ gợi ý')
    t('ứng tuyển', 'POST', '/api/student/applications', st, {'jobId': job_id, 'message': None}, expect=201)
    expect('tin đã ứng tuyển không còn trong gợi ý', not find(recs(), job_id))
    after = t('số liệu gợi ý (quản trị viên)', 'GET', '/api/admin/stats/recommendations', ad)
    expect('tăng một lượt bấm và một lượt ứng tuyển từ gợi ý',
           after['clicked'] == before_metrics['clicked'] + 1 and after['applied'] == before_metrics['applied'] + 1,
           (before_metrics, after))
    t('sinh viên không xem được số liệu', 'GET', '/api/admin/stats/recommendations', st, expect=403)
finally:
    if job_id:
        psql('delete from recruitment.jobs where id = %d' % job_id)
    call('PUT', '/api/student/job-preferences', st, before_prefs)
    if not before_prefs['shifts']:
        psql('delete from recruitment.job_preferences where student_id = %d' % student)
    print('    Đã xóa tin thử và trả tùy chỉnh gợi ý như cũ.')

print('\n%s' % ('TẤT CẢ ĐỀU ĐÚNG' if fails == 0 else '%d MỤC SAI' % fails))
sys.exit(1 if fails else 0)
