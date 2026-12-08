"""Tạo CV cho các sinh viên mẫu được đánh dấu "cv" trong mau_tai_khoan.tsv, bằng chính chức năng Tạo CV (qua API Gateway),
rồi gắn CV đó vào các đơn ứng tuyển của họ (như CV gửi kèm lúc nộp). Chạy sau mau_2_du_lieu.sql, khi hệ thống đang chạy.
"""
import os
import random
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', 'backend', 'tests'))
from kiem_thu_doc import call, token  # noqa: E402

random.seed(7)
PSQL = r'Z:\AppLaptop\PostgreSQL\bin\psql.exe'
OBJECTIVES = ['Tìm công việc bán thời gian phù hợp lịch học để tích lũy kinh nghiệm và kỹ năng làm việc thực tế.',
              'Mong muốn được làm việc lâu dài, học hỏi thêm từ môi trường chuyên nghiệp.',
              'Áp dụng kiến thức chuyên ngành vào công việc thực tế, hoàn thành tốt nhiệm vụ được giao.']
EXPERIENCE = [('Nhân viên phục vụ', 'Quán cà phê gần trường', '2025'), ('Cộng tác viên sự kiện', 'Câu lạc bộ sinh viên', '2024 - 2025'),
              ('Gia sư', 'Dạy kèm tại nhà', '2024'), ('Nhân viên bán hàng', 'Cửa hàng thời trang', 'Hè 2025')]
ACTIVITIES = [('Thành viên ban truyền thông', 'Đoàn khoa', '2024 - nay'), ('Tình nguyện viên Mùa hè xanh', 'Đoàn trường', '2025')]


def psql(sql):
    env = dict(os.environ, PGCLIENTENCODING='UTF8')
    for line in open(os.path.join(HERE, '..', '..', 'services', 'local.properties'), encoding='utf-8'):
        if line.startswith('spring.datasource.password='):
            env['PGPASSWORD'] = line.split('=', 1)[1].strip()
    return subprocess.run([PSQL, '-U', 'postgres', '-d', 'viecsv_recruitment', '-At', '-c', sql], env=env, capture_output=True,
                          text=True, encoding='utf-8').stdout.strip()


done = 0
for line in open(os.path.join(HERE, 'mau_tai_khoan.tsv'), encoding='utf-8'):
    role, uid, email, name, city, major, cv = line.rstrip('\n').split('\t')
    if role != 'student' or cv != 'cv':
        continue
    tok = token(int(uid), 'student')
    status, draft = call('GET', '/api/student/cv-builder', tok)
    if status != 200:
        print('Lỗi lấy bản nháp', uid, status, draft)
        continue
    c = draft['content']
    c['template'] = random.choice(['classic', 'modern', 'photo'])
    c['position'] = 'Nhân viên bán thời gian'
    c['objective'] = random.choice(OBJECTIVES)
    c['experience'] = [{'title': t, 'subtitle': s, 'time': y, 'description': None} for t, s, y in random.sample(EXPERIENCE, 2)]
    c['activities'] = [{'title': t, 'subtitle': s, 'time': y, 'description': None} for t, s, y in random.sample(ACTIVITIES, 1)]
    status, p = call('POST', '/api/student/cv-builder/use', tok, c)
    if status != 200:
        print('Lỗi tạo CV', uid, status, p)
        continue
    done += 1
print('Đã tạo CV cho', done, 'sinh viên')

# Gắn CV vào đơn ứng tuyển (bản lúc nộp dùng chung file CV hiện tại của sinh viên mẫu)
print(psql("""
update recruitment.applications a set cv_file_key = p.cv_url, cv_file_name = p.cv_file_name
from recruitment.student_profiles p
where p.user_id = a.student_id and a.student_id between 1001 and 1099 and p.cv_url is not null and a.cv_file_key is null"""))
