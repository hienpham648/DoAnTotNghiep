"""
Tạo đánh giá dịch vụ mẫu (mục "Phản hồi dịch vụ" của quản trị viên) bằng các tài khoản mẫu, gọi đúng API như người dùng thật:
  - nhà tuyển dụng mẫu (1101-1110) đánh giá phí đăng tin theo từng giao dịch đã thanh toán, gói mở khóa xem hồ sơ, trợ lý AI
  - sinh viên mẫu (1001-1030) đánh giá gợi ý việc làm và trợ lý AI
Có cả đánh giá thấp kèm lý do. Sau khi gửi, ngày đánh giá được rải trong 30 ngày gần nhất để trang quản trị trông như thật
(đánh giá trợ lý AI, gợi ý việc làm mỗi người mỗi ngày một lần, nên mã ngày đổi theo).

Chạy khi hệ thống đang bật: python tao_danh_gia_dich_vu.py   (chạy lại thì xóa đánh giá của tài khoản mẫu trước rồi tạo lại)
"""
import os
import random
import re
import subprocess
import sys
from datetime import date, timedelta
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1] / 'tests'))
from kiem_thu_doc import call, token  # noqa: E402

BACKEND = HERE.parents[1]
PSQL = os.environ.get('PSQL', r'Z:\AppLaptop\PostgreSQL\bin\psql.exe')
random.seed(20261115)


def password():
    for line in (BACKEND / 'local.properties').read_text(encoding='utf-8').splitlines():
        if line.startswith('spring.datasource.password='):
            return line.split('=', 1)[1].strip()
    return ''


def sql(q):
    env = dict(os.environ, PGPASSWORD=password(), PGCLIENTENCODING='UTF8')
    database = 'viecsv_' + re.search(r'\b(moderation|payment)\.', q).group(1)
    out = subprocess.run([PSQL, '-U', 'postgres', '-d', database, '-t', '-A', '-F', '|', '-v', 'ON_ERROR_STOP=1', '-c', q],
                         env=env, capture_output=True, text=True, encoding='utf-8', check=True)
    return [line.split('|') for line in out.stdout.strip().splitlines() if line]


COMMENTS = {
    'job_fee': {
        5: ['Giá theo ngày hợp lý, tin hiển thị ngay sau khi chuyển khoản.', 'Thanh toán bằng mã QR nhanh, không phải nhập tay.', None],
        4: ['Phí ổn, mong có thêm gói đăng nhiều tin giảm giá.', 'Duyệt tin hơi lâu một chút nhưng thanh toán nhanh.', None],
        3: ['Tạm được, tin nổi bật chưa thấy khác tin thường nhiều.'],
        2: ['Tin tuyển gấp nhưng vẫn ít người ứng tuyển, thấy chưa đáng tiền.'],
        1: ['Chờ duyệt gần một ngày mới được thanh toán, lỡ mất đợt tuyển gấp.'],
    },
    'candidate_pass': {
        5: ['Mở khóa xong xem được nhiều hồ sơ, tìm được người nhanh.', None],
        4: ['Gói 24 giờ hợp lý, nên có thêm gói 7 ngày.'],
        2: ['Mua gói nhưng ứng viên phù hợp ở thành phố mình còn ít.'],
    },
    'assistant': {
        5: ['Trợ lý trả lời đúng, tìm việc gần trường rất nhanh.', 'Hỏi cách đăng tin, trợ lý hướng dẫn rõ ràng.', None],
        4: ['Trả lời đúng nhưng hơi chậm, chờ khoảng 10 giây.', None],
        3: ['Có câu trả lời chung chung, chưa đưa đúng tin mình cần.'],
        2: ['Trả lời chậm quá, có lần báo đang có nhiều người hỏi.', 'Hỏi lương theo ca thì trợ lý trả lời chưa đúng ý.'],
        1: ['Trợ lý không hiểu câu hỏi, trả lời lan man không liên quan.'],
    },
    'recommendation': {
        5: ['Gợi ý đúng ngành mình học, có việc gần nhà luôn.', 'Nhiều việc phù hợp ca tối, rất tiện cho lịch học.', None],
        4: ['Khá hợp, nhưng còn vài việc khác ngành lẫn vào.', None],
        3: ['Gợi ý ổn nhưng ít việc mới mỗi ngày.'],
        2: ['Gợi ý nhiều việc không đúng ngành học của mình.'],
    },
}
WEIGHTS = {5: 5, 4: 4, 3: 2, 2: 2, 1: 1}


def pick(service):
    options = [s for s in COMMENTS[service] for _ in range(WEIGHTS[s])]
    stars = random.choice(options)
    return stars, random.choice(COMMENTS[service][stars])


def rate(user_id, role, service, ref_key=None):
    stars, comment = pick(service)
    body = {'service': service, 'rating': stars, 'comment': comment}
    if ref_key:
        body['refKey'] = ref_key
    status, res = call('POST', f'/api/{role}/service-ratings', token(user_id, role), body)
    if status not in (200, 201):
        print('  lỗi', user_id, service, status, res)
    return status in (200, 201)


def main():
    employers = [int(r[0]) for r in sql("select user_id from moderation.companies where user_id between 1101 and 1110 order by user_id")]
    students = [int(r[0]) for r in sql("select user_id from moderation.students where user_id between 1001 and 1030 order by user_id")]
    sample = ','.join(map(str, employers + students))
    sql(f"delete from moderation.service_ratings where user_id in ({sample})")

    made = 0
    for e in employers:
        paid = sql(f"select id, kind from payment.payments where company_id = {e} and status = 'paid' order by id")
        for pid, kind in paid[:3]:
            made += rate(e, 'employer', 'candidate_pass' if kind == 'candidate_pass' else 'job_fee', pid)
        if random.random() < 0.7:
            made += rate(e, 'employer', 'assistant')
    for s in students:
        if random.random() < 0.8:
            made += rate(s, 'student', 'recommendation')
        if random.random() < 0.5:
            made += rate(s, 'student', 'assistant')

    # Rải ngày đánh giá trong 30 ngày gần nhất; dịch vụ hằng ngày thì mã tham chiếu là ngày đánh giá
    rows = sql(f"select id, service from moderation.service_ratings where user_id in ({sample})")
    for rid, service in rows:
        d = date.today() - timedelta(days=random.randint(0, 29))
        ref = f", ref_key = '{d.isoformat()}'" if service in ('assistant', 'recommendation') else ''
        sql(f"update moderation.service_ratings set created_at = '{d.isoformat()} {random.randint(8, 22):02d}:{random.randint(0, 59):02d}:00+07'{ref} where id = {rid}")
    print(f'đã tạo {made} đánh giá dịch vụ')


if __name__ == '__main__':
    main()
