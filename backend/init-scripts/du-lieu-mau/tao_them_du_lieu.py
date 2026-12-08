"""Sinh thêm dữ liệu mẫu (02/12/2026): 90 sinh viên (38 email trường, 25 Đã tốt nghiệp, 27 Tự do) và 67 nhà tuyển dụng đã
xác minh kèm khoảng 100 tin tuyển dụng, để trang Việc làm và Tìm ứng viên có nhiều dữ liệu hơn.

Chạy: python tao_them_du_lieu.py
Kết quả là ba file SQL cạnh file này:
- them_1_tai_khoan.sql: tài khoản và hồ sơ (schema identity). Chạy xong phải khởi động lại identity-service để nó phát
  sự kiện, các dịch vụ khác tạo bản sao tài khoản.
- them_2_tin.sql: tin tuyển dụng, thanh toán, ca muốn làm (chạy sau khi đã có bản sao tài khoản).
- them_xoa.sql: xóa sạch phần dữ liệu này (không đụng dữ liệu cũ và tài khoản thật).

Mã cố định để dễ xóa: sinh viên 2001–2090, nhà tuyển dụng 2101–2167, tin 2001–2299.
Email nhà tuyển dụng đuôi @viecsv.test, email sinh viên dạng trường (.edu.vn) hoặc email cá nhân, đều đã tắt gửi thư
(notification.email_settings). Mật khẩu chung tram0147x. Mọi tên người, tên đơn vị, mã số thuế đều do script tự bịa.
"""
import os
import random
import re
import unicodedata
from datetime import datetime, timedelta, timezone

random.seed(20261202)
HERE = os.path.dirname(os.path.abspath(__file__))
VN = timezone(timedelta(hours=7))
NOW = datetime(2026, 12, 2, 8, 0, tzinfo=VN)
PASSWORD = 'tram0147x'
ADMIN = 18
HCM, HN, DN = 'TP. Hồ Chí Minh', 'Hà Nội', 'Đà Nẵng'
CENTER = {HCM: (10.7769, 106.7009), HN: (21.0285, 105.8342), DN: (16.0544, 108.2022)}
STREETS = {
    HCM: ['Nguyễn Thị Minh Khai, Quận 3', 'Lê Văn Sỹ, Phú Nhuận', 'Cách Mạng Tháng Tám, Quận 10', 'Võ Văn Ngân, Thủ Đức',
          'Phan Xích Long, Phú Nhuận', 'Nguyễn Văn Linh, Quận 7', 'Quang Trung, Gò Vấp', 'Lý Tự Trọng, Quận 1',
          'Lê Quang Định, Bình Thạnh', 'Hoàng Văn Thụ, Tân Bình', 'Nguyễn Oanh, Gò Vấp', 'Tô Ký, Quận 12',
          'Phạm Văn Đồng, Thủ Đức', 'Lê Văn Việt, Thủ Đức', 'Tân Kỳ Tân Quý, Tân Phú', 'Nguyễn Duy Trinh, Quận 2'],
    HN: ['Xuân Thủy, Cầu Giấy', 'Chùa Láng, Đống Đa', 'Trần Đại Nghĩa, Hai Bà Trưng', 'Nguyễn Trãi, Thanh Xuân',
         'Hồ Tùng Mậu, Bắc Từ Liêm', 'Kim Mã, Ba Đình', 'Láng Hạ, Đống Đa', 'Nguyễn Chí Thanh, Đống Đa',
         'Lê Văn Lương, Thanh Xuân', 'Quan Nhân, Thanh Xuân', 'Trương Định, Hoàng Mai'],
    DN: ['Nguyễn Văn Linh, Hải Châu', 'Võ Nguyên Giáp, Sơn Trà', 'Lê Duẩn, Hải Châu', 'Tôn Đức Thắng, Liên Chiểu',
         'Ngũ Hành Sơn, Ngũ Hành Sơn', 'Trần Cao Vân, Thanh Khê', 'Nguyễn Hữu Thọ, Cẩm Lệ', 'Lê Đình Lý, Thanh Khê'],
}
SHIFTS = ['morning', 'afternoon', 'evening', 'night']


def ts(days_ago, hour=None):
    t = NOW - timedelta(days=days_ago)
    h = hour if hour is not None else random.randint(8, 21)
    t = t.replace(hour=h, minute=random.randint(0, 59), second=random.randint(0, 59))
    return t if t < NOW - timedelta(minutes=30) else NOW - timedelta(hours=random.uniform(0.5, 8))


def q(v):
    if v is None:
        return 'NULL'
    if isinstance(v, bool):
        return 'TRUE' if v else 'FALSE'
    if isinstance(v, (int, float)):
        return str(v)
    if isinstance(v, datetime):
        return "'" + v.isoformat() + "'"
    return "'" + str(v).replace("'", "''") + "'"


def row(*vals):
    return '(' + ', '.join(q(v) for v in vals) + ')'


def phone():
    return random.choice(['090', '093', '097', '098', '086', '035', '070', '081', '091', '094', '032', '038']) + ''.join(random.choice('0123456789') for _ in range(7))


def place(city):
    lat, lng = CENTER[city]
    return (f'{random.randint(3, 320)} {random.choice(STREETS[city])}',
            round(lat + random.uniform(-0.035, 0.035), 6), round(lng + random.uniform(-0.035, 0.035), 6))


def ascii_(s):
    s = unicodedata.normalize('NFD', s.lower())
    return ''.join(c for c in s if not unicodedata.combining(c)).replace('đ', 'd')


# ---------------------------------------------------------------- tên người (tự bịa, ghép từ họ, đệm, tên)
HO = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Huỳnh', 'Phan', 'Vũ', 'Võ', 'Đặng', 'Bùi', 'Đỗ', 'Hồ', 'Ngô', 'Dương', 'Lý',
      'Trương', 'Đinh', 'Lâm', 'Mai', 'Tạ', 'Châu', 'Cao', 'Lưu', 'Tô', 'Thái', 'Quách', 'Kiều', 'Diệp', 'La']
DEM_NAM = ['Văn', 'Minh', 'Quốc', 'Đức', 'Hữu', 'Gia', 'Thành', 'Anh', 'Tuấn', 'Hoàng', 'Công', 'Ngọc', 'Quang', 'Thế']
DEM_NU = ['Thị', 'Ngọc', 'Thu', 'Phương', 'Bảo', 'Khánh', 'Mai', 'Thanh', 'Diệu', 'Hồng', 'Kim', 'Tuyết', 'Cẩm', 'Yến']
TEN_NAM = ['An', 'Bảo', 'Cường', 'Dũng', 'Đạt', 'Hải', 'Hiếu', 'Hoàng', 'Huy', 'Khang', 'Khôi', 'Kiệt', 'Long', 'Minh', 'Nam',
           'Nghĩa', 'Phát', 'Phúc', 'Quân', 'Sơn', 'Tài', 'Thắng', 'Thịnh', 'Trí', 'Trung', 'Tú', 'Tuấn', 'Việt', 'Vinh', 'Hậu']
TEN_NU = ['An', 'Anh', 'Châu', 'Chi', 'Dung', 'Giang', 'Hà', 'Hân', 'Hiền', 'Hương', 'Lan', 'Linh', 'Mai', 'My', 'Ngân', 'Nhi',
          'Nhung', 'Oanh', 'Phương', 'Quyên', 'Thảo', 'Thủy', 'Trâm', 'Trang', 'Uyên', 'Vy', 'Yến', 'Trinh', 'Thư', 'Ngọc']
_used_names = set()


def new_name(gender=None):
    while True:
        g = gender or random.choice(['male', 'female'])
        n = f"{random.choice(HO)} {random.choice(DEM_NAM if g == 'male' else DEM_NU)} {random.choice(TEN_NAM if g == 'male' else TEN_NU)}"
        if n not in _used_names:
            _used_names.add(n)
            return n, g


# ---------------------------------------------------------------- sinh viên
SCHOOLS = {  # trường: (miền email, thành phố chính)
    'Đại học Công nghiệp TP.HCM': ('student.iuh.edu.vn', HCM), 'Đại học Bách khoa TP.HCM': ('hcmut.edu.vn', HCM),
    'Đại học Kinh tế TP.HCM': ('st.ueh.edu.vn', HCM), 'Đại học Sư phạm TP.HCM': ('student.hcmue.edu.vn', HCM),
    'Đại học Tôn Đức Thắng': ('student.tdtu.edu.vn', HCM), 'Đại học Văn Lang': ('vlu.edu.vn', HCM),
    'Đại học Công nghệ Thông tin': ('gm.uit.edu.vn', HCM), 'Đại học Sư phạm Kỹ thuật TP.HCM': ('student.hcmute.edu.vn', HCM),
    'Đại học Ngoại thương cơ sở TP.HCM': ('st.ftu.edu.vn', HCM), 'Đại học Mở TP.HCM': ('ou.edu.vn', HCM),
    'Đại học Bách khoa Hà Nội': ('sis.hust.edu.vn', HN), 'Đại học Kinh tế Quốc dân': ('st.neu.edu.vn', HN),
    'Đại học Sư phạm Hà Nội': ('hnue.edu.vn', HN), 'Học viện Báo chí và Tuyên truyền': ('ajc.edu.vn', HN),
    'Đại học Hà Nội': ('hanu.edu.vn', HN), 'Học viện Ngân hàng': ('hub.edu.vn', HN), 'Đại học Thương mại': ('tmu.edu.vn', HN),
    'Đại học Bách khoa Đà Nẵng': ('dut.udn.vn', DN), 'Đại học Kinh tế Đà Nẵng': ('due.udn.vn', DN),
    'Đại học Ngoại ngữ Đà Nẵng': ('ufl.udn.vn', DN), 'Đại học Duy Tân': ('dtu.edu.vn', DN), 'Đại học Sư phạm Đà Nẵng': ('ued.udn.vn', DN),
}
SCH_BY_CITY = {c: [s for s, (_, cc) in SCHOOLS.items() if cc == c] for c in (HCM, HN, DN)}
MAJORS = {
    'Quản trị kinh doanh': (['Giao tiếp', 'Bán hàng', 'Excel', 'Làm việc nhóm'], 'Thích công việc gặp gỡ khách hàng, muốn học thêm về kinh doanh thực tế.'),
    'Marketing': (['Viết nội dung', 'Canva', 'Quảng cáo Facebook', 'Giao tiếp'], 'Từng quản lý fanpage câu lạc bộ, thích làm nội dung và chạy chương trình khuyến mãi.'),
    'Ngôn ngữ Anh': (['Tiếng Anh', 'Dịch thuật', 'Thuyết trình'], 'Giao tiếp tiếng Anh tốt, từng dạy kèm cho học sinh cấp 2.'),
    'Công nghệ thông tin': (['Lập trình web', 'Java', 'Python', 'Excel'], 'Biết làm web cơ bản, muốn tìm việc bán thời gian liên quan tới IT hoặc nhập liệu.'),
    'Kế toán': (['Excel', 'Kế toán', 'Cẩn thận'], 'Cẩn thận, tính toán nhanh, phù hợp công việc thu ngân hoặc nhập liệu.'),
    'Sư phạm Toán': (['Dạy kèm', 'Toán', 'Kiên nhẫn'], 'Đã dạy kèm Toán lớp 8 và 9 được hơn một năm, học sinh tiến bộ rõ.'),
    'Quản trị khách sạn': (['Phục vụ', 'Pha chế', 'Tiếng Anh', 'Giao tiếp'], 'Từng làm phục vụ nhà hàng, quen làm ca tối và cuối tuần.'),
    'Truyền thông đa phương tiện': (['Chỉnh sửa video', 'Photoshop', 'Chụp ảnh', 'CapCut'], 'Có máy ảnh riêng, thích chụp sự kiện và dựng video ngắn.'),
    'Logistics và chuỗi cung ứng': (['Excel', 'Quản lý kho', 'Làm việc nhóm'], 'Sức khỏe tốt, quen việc kho bãi, làm được ca đêm.'),
    'Thiết kế đồ họa': (['Photoshop', 'Illustrator', 'Figma', 'Canva'], 'Có portfolio thiết kế poster và banner cho các sự kiện ở trường.'),
    'Tài chính ngân hàng': (['Excel', 'Thu ngân', 'Giao tiếp'], 'Nhanh nhẹn, trung thực, từng làm thu ngân cửa hàng tiện lợi.'),
    'Báo chí': (['Viết nội dung', 'Chụp ảnh', 'Phỏng vấn'], 'Viết bài cho bản tin khoa, thích công việc sáng tạo nội dung.'),
    'Ngôn ngữ Nhật': (['Tiếng Nhật', 'Dịch thuật', 'Giao tiếp'], 'Có chứng chỉ N3, muốn làm phiên dịch hoặc phục vụ khách Nhật.'),
    'Du lịch và lữ hành': (['Tiếng Anh', 'Giao tiếp', 'Thuyết trình'], 'Thích đi và giới thiệu địa phương, từng làm cộng tác viên cho sự kiện du lịch.'),
    'Kỹ thuật phần mềm': (['Lập trình web', 'Python', 'SQL', 'Kiểm thử phần mềm'], 'Đã làm vài dự án nhỏ ở trường, muốn có thêm kinh nghiệm thực tế.'),
    'Công nghệ thực phẩm': (['Cẩn thận', 'Làm việc nhóm', 'Excel'], 'Quen làm việc trong phòng thí nghiệm, nghiêm túc và đúng giờ.'),
}
MAJOR_LIST = list(MAJORS)
BIO_TAIL = ['Mong tìm công việc ổn định theo ca để cân bằng với lịch học.', 'Có thể làm cuối tuần và các dịp lễ.',
            'Sống gần khu vực trung tâm, đi lại thuận tiện.', 'Làm việc chăm chỉ, học hỏi nhanh.', 'Đã có kinh nghiệm làm thêm ở quán ăn.']
FREE_BIO = ['Đang làm tự do, muốn nhận thêm việc theo ca để tăng thu nhập.', 'Đã nghỉ học, đang tìm việc bán thời gian ổn định.',
            'Làm freelance nội dung và thiết kế, cần thêm việc ca ngắn.', 'Từng làm nhiều công việc dịch vụ, nhanh nhẹn và đúng giờ.',
            'Cần việc linh hoạt theo ca vì còn phụ gia đình buôn bán.', 'Muốn tìm việc phục vụ hoặc bán hàng, có thể bắt đầu ngay.']
FREE_SKILLS = ['Giao tiếp', 'Bán hàng', 'Phục vụ', 'Pha chế', 'Thu ngân', 'Chụp ảnh', 'Canva', 'Chăm chỉ', 'Lái xe máy', 'Nhập liệu', 'Excel']


def rnd_dob(lo, hi):
    return f'{random.randint(lo, hi)}-{random.randint(1, 12):02d}-{random.randint(1, 28):02d}'


students = []
city_pool = [HCM] * 48 + [HN] * 24 + [DN] * 18
random.shuffle(city_pool)
kinds = ['student'] * 38 + ['graduate'] * 25 + ['free'] * 27
random.shuffle(kinds)
used_emails = set()
for i, (kind, city) in enumerate(zip(kinds, city_pool)):
    sid = 2001 + i
    name, gender = new_name()
    given = ascii_(name.split()[-1])
    major = random.choice(MAJOR_LIST)
    skills, bio = MAJORS[major]
    school = None
    study_year = grad_year = None
    if kind == 'student':
        school = random.choice(SCH_BY_CITY[city])
        domain = SCHOOLS[school][0]
        email = f'{random.randint(21, 25)}{random.randint(600000, 699999)}.{given}@{domain}'
        study_year = random.randint(1, 4)
        dob = rnd_dob(2002, 2007)
    elif kind == 'graduate':
        school = random.choice(SCH_BY_CITY[city])
        grad_year = random.choice([2022, 2023, 2024, 2025, 2026])
        dob = rnd_dob(1999, 2004)
    else:
        major = None
        skills = random.sample(FREE_SKILLS, k=random.randint(2, 4))
        bio = random.choice(FREE_BIO)
        dob = rnd_dob(1998, 2006)
    if kind != 'student':
        base = ascii_(name).replace(' ', '')
        dom = random.choices(['gmail.com', 'outlook.com', 'yahoo.com'], weights=[88, 7, 5])[0]
        email = base + (str(random.randint(1, 99)) if random.random() < 0.55 else '') + '@' + dom
    while email in used_emails:
        email = email.replace('@', str(random.randint(0, 9)) + '@', 1)
    used_emails.add(email)
    if kind != 'free':
        skills = random.sample(skills, k=min(len(skills), random.randint(2, 4)))
        bio = bio + ' ' + random.choice(BIO_TAIL)
    students.append(dict(
        id=sid, name=name, gender=gender, city=city, kind=kind, major=major, school=school, year=study_year, grad=grad_year,
        email=email, phone=phone(), dob=dob, bio=bio, skills=skills, created=ts(random.uniform(1, 78)),
        avatar=random.randint(1, 54), shifts=sorted(random.sample(SHIFTS, k=random.randint(1, 3)), key=SHIFTS.index),
        searchable=random.random() < 0.92))

# ---------------------------------------------------------------- nhà tuyển dụng và tin
# mỗi ngành: kiểu tên, từ ghép tên, quy mô, mô tả ngắn, danh sách mẫu tin
# mẫu tin: (tiêu đề, ngành nghề, ca, lương min, lương max, đơn vị, số lượng, yêu cầu CV, mô tả, yêu cầu, quyền lợi)
IND = {
    'Cà phê và trà': dict(
        pat=['Cà phê {x}', 'Tiệm trà {x}', 'Quán {x} Coffee', 'Trà sữa {x}'],
        words=['Hạt Nâu', 'Nắng Sớm', 'Ban Mai', 'Lá Xanh', 'Mây Trắng', 'Gió Chiều', 'Phố Cũ', 'Góc Nhỏ', 'Hoa Giấy', 'Ngõ Nhỏ', 'Sương Mai', 'Cây Bàng', 'Thềm Xưa', 'Bến Xe', 'Sân Thượng', 'Hạ Vàng', 'Mưa Bay', 'Đồi Gió', 'Tách Đầy', 'Bốn Mùa'],
        size=['10-49', '1-9'], desc='{n} là quán nước phục vụ chủ yếu khách trẻ, sinh viên và dân văn phòng quanh khu vực, không gian thoáng và nhạc nhẹ.',
        jobs=[
            ('Nhân viên pha chế ca sáng', 'Pha chế', ['morning'], 25000, 30000, 'hour', 3, False, 'Pha chế cà phê, trà trái cây theo công thức của quán và giữ quầy bar sạch sẽ.', ['Rảnh ít nhất 4 buổi sáng mỗi tuần', 'Chưa biết pha chế được đào tạo 1 tuần'], ['Đồ uống miễn phí trong ca', 'Lương thử việc vẫn tính đủ giờ']),
            ('Nhân viên phục vụ ca tối', 'Phục vụ, F&B', ['evening'], 23000, 27000, 'hour', 4, False, 'Nhận order, mang đồ uống, dọn bàn và hỗ trợ khách vào các buổi tối.', ['Nhanh nhẹn, vui vẻ', 'Làm được ít nhất 3 tối mỗi tuần'], ['Thưởng lễ, Tết', 'Lịch làm linh hoạt theo lịch học']),
            ('Thu ngân quán nước', 'Thu ngân', ['afternoon', 'evening'], 24000, 28000, 'hour', 2, True, 'Tính tiền trên máy, nhận đơn mang đi và đối soát tiền cuối ca.', ['Trung thực, cẩn thận', 'Biết dùng điện thoại và máy tính cơ bản'], ['Được đào tạo sử dụng máy POS', 'Hỗ trợ tiền gửi xe']),
        ]),
    'Nhà hàng, quán ăn': dict(
        pat=['Nhà hàng {x}', 'Quán ăn {x}', 'Bếp {x}', 'Lẩu nướng {x}'],
        words=['Hương Quê', 'Sen Việt', 'Đồng Quê', 'Bếp Nhà', 'Hải Sản Biển Đông', 'Ngon Phố', 'Vị Xưa', 'Bốn Phương', 'Cơm Nhà', 'Bếp Lửa Hồng', 'Mâm Cơm Việt', 'Gánh Quà', 'Tre Xanh', 'Rừng Cọ', 'Đất Phương Nam', 'Khói Bếp'],
        size=['10-49', '50-199'], desc='{n} phục vụ bữa trưa và bữa tối, đông khách vào cuối tuần, cần thêm nhân viên theo ca cho giờ cao điểm.',
        jobs=[
            ('Nhân viên phục vụ bàn', 'Phục vụ, F&B', ['evening'], 24000, 30000, 'hour', 6, False, 'Đón khách, nhận món, bưng bê và dọn bàn trong giờ cao điểm.', ['Nhanh nhẹn, lịch sự', 'Làm được ca tối và cuối tuần'], ['Được ăn ca miễn phí', 'Có tiền tip chia theo ca']),
            ('Phụ bếp, rửa chén ca chiều', 'Phục vụ, F&B', ['afternoon', 'evening'], 22000, 26000, 'hour', 3, False, 'Sơ chế nguyên liệu, rửa chén bát và giữ bếp gọn gàng.', ['Sức khỏe tốt', 'Không ngại việc nặng'], ['Ăn ca miễn phí', 'Thưởng chuyên cần']),
            ('Nhân viên chạy bàn cuối tuần', 'Phục vụ, F&B', ['morning', 'afternoon'], 26000, 32000, 'hour', 4, False, 'Hỗ trợ phục vụ khách đông vào thứ Bảy và Chủ nhật.', ['Làm được cả hai ngày cuối tuần'], ['Lương cuối tuần cao hơn ngày thường']),
        ]),
    'Bán lẻ, thời trang': dict(
        pat=['Shop {x}', 'Cửa hàng {x}', 'Thời trang {x}', 'Tiệm quà {x}'],
        words=['Mộc Mạc', 'Lụa Hồng', 'Hạ Chí', 'Nhà Cỏ', 'Dâu Tây', 'Bông Gòn', 'Cánh Diều', 'Sao Mai', 'Ngũ Sắc', 'Vỏ Sò', 'Trà My', 'Lá Bạc Hà', 'Kẹo Ngọt', 'Mây Hồng', 'Thỏ Con'],
        size=['1-9', '10-49'], desc='{n} bán lẻ trực tiếp tại cửa hàng và trên mạng xã hội, cần thêm người trực cửa hàng và chốt đơn theo ca.',
        jobs=[
            ('Nhân viên bán hàng bán thời gian', 'Bán hàng', ['afternoon', 'evening'], 24000, 30000, 'hour', 3, False, 'Tư vấn khách, sắp xếp hàng và tính tiền tại cửa hàng.', ['Giao tiếp tốt', 'Ăn mặc gọn gàng'], ['Hoa hồng theo doanh số', 'Giảm giá khi mua hàng']),
            ('Nhân viên trực page và đóng gói', 'Chăm sóc khách hàng', ['morning', 'afternoon'], 22000, 27000, 'hour', 2, False, 'Trả lời tin nhắn khách, chốt đơn và đóng gói hàng gửi đi.', ['Gõ phím nhanh', 'Biết dùng Facebook và Zalo'], ['Làm tại cửa hàng gần trường']),
        ]),
    'Giáo dục, gia sư': dict(
        pat=['Trung tâm Anh ngữ {x}', 'Trung tâm dạy kèm {x}', 'Trung tâm gia sư {x}', 'Lớp học {x}'],
        words=['Ánh Dương', 'Khai Trí', 'Hoa Sen', 'Tương Lai', 'Chắp Cánh', 'Mầm Xanh', 'Nhịp Cầu', 'Sáng Tạo', 'Viên Ngọc', 'Bình Minh', 'Thành Công', 'Tri Thức', 'Vươn Tới'],
        size=['10-49', '50-199'], desc='{n} dạy kèm và luyện thi cho học sinh phổ thông, cần thêm trợ giảng và gia sư theo lịch buổi tối.',
        jobs=[
            ('Trợ giảng tiếng Anh thiếu nhi', 'Gia sư, trợ giảng', ['evening'], 60000, 90000, 'hour', 3, True, 'Hỗ trợ giáo viên chính, chấm bài và giữ trật tự lớp học.', ['Tiếng Anh tốt', 'Kiên nhẫn với trẻ nhỏ'], ['Được dự giờ và đào tạo', 'Thưởng khi học viên đạt kết quả tốt']),
            ('Gia sư Toán, Lý cấp 2', 'Gia sư, trợ giảng', ['evening'], 100000, 150000, 'hour', 4, True, 'Dạy kèm nhóm nhỏ 4 đến 6 học sinh theo giáo trình của trung tâm.', ['Sinh viên năm 2 trở lên', 'Nắm chắc kiến thức cấp 2'], ['Lịch dạy thỏa thuận', 'Có giáo án sẵn']),
            ('Nhân viên tư vấn ghi danh', 'Chăm sóc khách hàng', ['afternoon'], 24000, 30000, 'hour', 2, False, 'Nghe điện thoại, tư vấn phụ huynh và ghi danh học viên mới.', ['Giọng nói rõ, giao tiếp tốt'], ['Hoa hồng theo học viên ghi danh']),
        ]),
    'Công nghệ, phần mềm': dict(
        pat=['Công ty TNHH Giải pháp {x}', 'Công ty CP Phần mềm {x}', 'Công ty Công nghệ {x}', 'Studio Web {x}'],
        words=['Nova', 'Vạn Hoa', 'Đại Việt', 'Minh Phát', 'Thái Dương', 'An Khang', 'Hòa Bình', 'Tín Nghĩa', 'Kim Long', 'Phương Đông', 'Lạc Hồng', 'Việt Tiến', 'Thiên Phú'],
        size=['10-49', '50-199'], desc='{n} làm phần mềm quản lý cho cửa hàng nhỏ và doanh nghiệp vừa, cần sinh viên hỗ trợ kiểm thử và nhập liệu.',
        jobs=[
            ('Kiểm thử phần mềm bán thời gian', 'Lập trình, IT', ['afternoon', 'evening'], 30000, 40000, 'hour', 2, True, 'Chạy thử phần mềm theo kịch bản và ghi lỗi lên hệ thống quản lý công việc.', ['Tỉ mỉ, đọc hiểu tiếng Anh', 'Biết SQL cơ bản là lợi thế'], ['Được đào tạo kiểm thử', 'Làm việc cùng đội ngũ kỹ sư']),
            ('Nhân viên nhập liệu', 'Nhập liệu', ['morning'], 22000, 26000, 'hour', 3, False, 'Nhập danh mục sản phẩm và thông tin khách hàng vào phần mềm.', ['Gõ phím nhanh, cẩn thận'], ['Làm trong văn phòng có máy lạnh']),
            ('Hỗ trợ khách hàng qua Zalo', 'Chăm sóc khách hàng', ['morning', 'afternoon'], 3500000, 4500000, 'month', 2, False, 'Hướng dẫn chủ cửa hàng dùng phần mềm qua điện thoại và Zalo.', ['Kiên nhẫn, giao tiếp tốt'], ['Phụ cấp điện thoại']),
        ]),
    'Kho vận, giao hàng': dict(
        pat=['Công ty TNHH Vận chuyển {x}', 'Kho vận {x}', 'Công ty Giao nhận {x}'],
        words=['Tốc Hành', 'Nhất Tín', 'Đông Nam', 'Bắc Nam', 'Hưng Thịnh', 'Trường Phát', 'Gia Hưng', 'Đại Lợi', 'Vạn Lộc', 'Thịnh Vượng'],
        size=['50-199', '10-49'], desc='{n} nhận và giao hàng cho các shop online, cần thêm người theo ca vào giờ cao điểm.',
        jobs=[
            ('Nhân viên đóng gói và soạn hàng', 'Kho vận', ['afternoon', 'evening'], 24000, 28000, 'hour', 8, False, 'Soạn hàng theo đơn, dán nhãn và đóng gói để giao đi trong ngày.', ['Sức khỏe tốt', 'Làm được ca chiều tối'], ['Hỗ trợ cơm ca', 'Thưởng đơn vượt chỉ tiêu']),
            ('Nhân viên giao hàng nội thành', 'Giao hàng', ['morning', 'afternoon'], 28000, 35000, 'hour', 5, False, 'Giao hàng trong bán kính 8 km bằng xe máy của bạn.', ['Có xe máy và bằng lái', 'Rành đường trong thành phố'], ['Hỗ trợ xăng xe', 'Thưởng giao đúng giờ']),
            ('Nhân viên kiểm kho cuối tuần', 'Kho vận', ['morning'], 26000, 30000, 'hour', 3, False, 'Kiểm đếm hàng tồn và nhập số liệu vào bảng tính.', ['Cẩn thận, biết Excel cơ bản'], ['Làm cố định cuối tuần']),
        ]),
    'Sự kiện, tiếp thị': dict(
        pat=['Công ty Sự kiện {x}', 'Agency {x}', 'Công ty TNHH Truyền thông {x}'],
        words=['Rực Rỡ', 'Hào Quang', 'Khởi Sắc', 'Đỉnh Cao', 'Vòng Quay', 'Sắc Màu', 'Dấu Ấn', 'Lan Tỏa', 'Bứt Phá', 'Đồng Hành'],
        size=['10-49', '1-9'], desc='{n} tổ chức sự kiện khai trương, hội chợ và chương trình dùng thử sản phẩm, thường cần nhiều bạn trẻ làm theo buổi.',
        jobs=[
            ('Cộng tác viên sự kiện cuối tuần', 'Sự kiện', ['morning', 'afternoon'], 200000, 300000, 'shift', 10, False, 'Đón khách, phát quà và hướng dẫn tại gian hàng sự kiện.', ['Ngoại hình gọn gàng', 'Năng động, giao tiếp tốt'], ['Cơm trưa miễn phí', 'Thù lao nhận trong ngày']),
            ('Nhân viên phát tờ rơi khai trương', 'Tiếp thị, phát tờ rơi', ['morning', 'afternoon'], 25000, 30000, 'hour', 6, False, 'Phát tờ rơi và mời khách ghé cửa hàng khai trương.', ['Chịu khó, đi bộ nhiều'], ['Nước uống và nón miễn phí']),
            ('Trợ lý chụp ảnh sự kiện', 'Chụp và chỉnh sửa ảnh', ['afternoon', 'evening'], 40000, 60000, 'hour', 2, True, 'Phụ chụp ảnh, sao lưu thẻ nhớ và chỉnh màu ảnh cơ bản.', ['Biết dùng máy ảnh hoặc Lightroom'], ['Được học hỏi từ nhiếp ảnh gia chính']),
        ]),
    'Khách sạn, du lịch': dict(
        pat=['Khách sạn {x}', 'Homestay {x}', 'Resort {x}'],
        words=['Biển Xanh', 'Hải Âu', 'Phố Núi', 'Thiên Lam', 'An Bình', 'Sông Hàn', 'Ngọc Trai', 'Hoàng Hôn', 'Đảo Ngọc', 'Cát Vàng', 'Vịnh Xanh'],
        size=['10-49', '50-199'], desc='{n} đón khách trong nước và quốc tế quanh năm, cần thêm nhân viên ca ngắn vào mùa cao điểm.',
        jobs=[
            ('Lễ tân bán thời gian', 'Phục vụ, F&B', ['afternoon', 'evening'], 30000, 35000, 'hour', 2, True, 'Đón khách, làm thủ tục nhận và trả phòng, trả lời điện thoại.', ['Tiếng Anh giao tiếp', 'Ngoại hình gọn gàng'], ['Hỗ trợ ăn ca', 'Môi trường chuyên nghiệp']),
            ('Nhân viên dọn phòng theo ca', 'Dọn dẹp, giúp việc theo giờ', ['morning'], 25000, 30000, 'hour', 5, False, 'Dọn và chuẩn bị phòng theo quy trình của khách sạn.', ['Chăm chỉ, sạch sẽ'], ['Thưởng mùa cao điểm']),
        ]),
    'Y tế, sức khỏe': dict(
        pat=['Phòng khám {x}', 'Nhà thuốc {x}', 'Trung tâm Chăm sóc sức khỏe {x}'],
        words=['Tâm An', 'Nhân Ái', 'Phúc Lộc', 'Hòa Hợp', 'Sức Sống', 'Thiện Tâm', 'Bình An', 'Vạn Xuân', 'Trường Sinh'],
        size=['10-49', '1-9'], desc='{n} khám và tư vấn sức khỏe ban đầu, cần sinh viên hỗ trợ tiếp đón và nhập hồ sơ bệnh nhân.',
        jobs=[
            ('Hỗ trợ tiếp đón bệnh nhân', 'Chăm sóc khách hàng', ['morning', 'afternoon'], 25000, 30000, 'hour', 2, False, 'Hướng dẫn bệnh nhân, phát số thứ tự và nhập thông tin vào máy.', ['Nhẹ nhàng, kiên nhẫn'], ['Làm trong môi trường sạch sẽ']),
            ('Nhân viên bán hàng nhà thuốc ca tối', 'Bán hàng', ['evening'], 26000, 32000, 'hour', 2, True, 'Hỗ trợ dược sĩ bán hàng, sắp xếp thuốc và tính tiền.', ['Sinh viên ngành y dược là lợi thế', 'Cẩn thận'], ['Được hướng dẫn nghiệp vụ']),
        ]),
    'Studio, truyền thông': dict(
        pat=['Studio {x}', 'Công ty Truyền thông {x}', 'Nhà sản xuất nội dung {x}'],
        words=['Khung Hình', 'Ánh Sáng', 'Mắt Kính', 'Góc Máy', 'Hình Ảnh Việt', 'Phim Ngắn', 'Tia Nắng', 'Phút Giây', 'Nét Vẽ', 'Chuyển Động'],
        size=['1-9', '10-49'], desc='{n} làm ảnh sản phẩm, video quảng cáo và nội dung mạng xã hội cho các cửa hàng nhỏ.',
        jobs=[
            ('Biên tập video ngắn', 'Chỉnh sửa video', ['afternoon', 'evening'], 40000, 60000, 'hour', 2, True, 'Dựng video ngắn cho TikTok và Reels theo kịch bản có sẵn.', ['Biết CapCut hoặc Premiere', 'Có gu thẩm mỹ'], ['Có portfolio thực tế sau dự án']),
            ('Thiết kế banner và poster', 'Thiết kế đồ họa', ['afternoon'], 35000, 55000, 'hour', 2, True, 'Thiết kế banner, poster cho khách hàng theo yêu cầu.', ['Dùng được Photoshop hoặc Canva'], ['Giờ làm linh hoạt']),
            ('Cộng tác viên viết nội dung', 'Biên tập, viết nội dung', ['morning', 'afternoon'], 25000, 40000, 'hour', 3, True, 'Viết bài giới thiệu sản phẩm và chú thích cho bài đăng mạng xã hội.', ['Viết tốt, ít lỗi chính tả'], ['Làm từ xa được']),
        ]),
    'Dịch vụ văn phòng': dict(
        pat=['Công ty TNHH Dịch vụ {x}', 'Công ty TNHH Thương mại {x}', 'Văn phòng {x}'],
        words=['Tân Phát', 'Hoàng Gia', 'Đức Minh', 'Ngọc Lan', 'Thành Đạt', 'Thanh Bình', 'Quốc Thịnh', 'Mỹ Linh', 'Phú Quý', 'Kim Ngân'],
        size=['10-49', '1-9'], desc='{n} cung cấp dịch vụ kế toán, hành chính cho doanh nghiệp nhỏ, cần sinh viên hỗ trợ giấy tờ theo ca.',
        jobs=[
            ('Nhân viên hỗ trợ kế toán', 'Kế toán, tài chính', ['morning', 'afternoon'], 28000, 35000, 'hour', 2, True, 'Phân loại chứng từ, nhập số liệu và đối chiếu bảng kê.', ['Sinh viên kế toán, tài chính', 'Biết Excel'], ['Được hướng dẫn nghiệp vụ thực tế']),
            ('Nhân viên hành chính văn phòng', 'Văn phòng, nội dung', ['morning'], 24000, 28000, 'hour', 2, False, 'Scan tài liệu, sắp xếp hồ sơ và trả lời điện thoại.', ['Cẩn thận, ngăn nắp'], ['Hỗ trợ trà nước']),
            ('Nhân viên khảo sát thị trường', 'Khảo sát, nghiên cứu thị trường', ['morning', 'afternoon'], 200000, 280000, 'shift', 6, False, 'Hỏi khảo sát ngắn tại cửa hàng và khu dân cư theo danh sách.', ['Giao tiếp tốt, chịu đi lại'], ['Thù lao trả theo ngày']),
        ]),
    'Livestream, bán hàng online': dict(
        pat=['Shop Online {x}', 'Thương hiệu {x}', 'Live Studio {x}'],
        words=['Mây Xinh', 'Bí Ngô', 'Kẹo Dẻo', 'Thơm Lừng', 'Hoa Tươi', 'Trái Cây Việt', 'Bánh Nhà Làm', 'Mứt Tết', 'Đồ Handmade', 'Quà Quê'],
        size=['1-9', '10-49'], desc='{n} bán hàng trên TikTok Shop và Facebook, cần thêm người lên hình và hỗ trợ chốt đơn trong các buổi live buổi tối.',
        jobs=[
            ('Host livestream bán hàng buổi tối', 'Livestream, bán hàng online', ['evening'], 35000, 60000, 'hour', 3, False, 'Giới thiệu sản phẩm, trả lời bình luận và chốt đơn trong buổi live.', ['Tự tin trước camera', 'Giọng nói rõ ràng'], ['Hoa hồng theo đơn', 'Được đào tạo kỹ năng live']),
            ('Nhân viên đóng gói đơn online', 'Kho vận', ['afternoon'], 22000, 27000, 'hour', 4, False, 'Đóng gói, dán nhãn và bàn giao đơn cho đơn vị vận chuyển.', ['Cẩn thận, chịu khó'], ['Làm gần trường']),
        ]),
}
IND_LIST = list(IND)
IND_WEIGHT = {'Cà phê và trà': 9, 'Nhà hàng, quán ăn': 7, 'Bán lẻ, thời trang': 7, 'Giáo dục, gia sư': 7, 'Công nghệ, phần mềm': 5,
              'Kho vận, giao hàng': 5, 'Sự kiện, tiếp thị': 6, 'Khách sạn, du lịch': 5, 'Y tế, sức khỏe': 4,
              'Studio, truyền thông': 5, 'Dịch vụ văn phòng': 5, 'Livestream, bán hàng online': 3}
bag = []
for k, w in IND_WEIGHT.items():
    bag += [k] * w
random.shuffle(bag)
INDS = [bag[i % len(bag)] for i in range(67)]
TAX = iter(random.sample(range(3110000000, 3119999999), 67))
CITY_POOL = [HCM] * 36 + [HN] * 18 + [DN] * 13
random.shuffle(CITY_POOL)

companies, jobs = [], []
used_company = set()
job_id = 2001
for i in range(67):
    cid = 2101 + i
    ind = INDS[i]
    spec = IND[ind]
    while True:
        nm = random.choice(spec['pat']).format(x=random.choice(spec['words']))
        if nm not in used_company:
            used_company.add(nm)
            break
    city = CITY_POOL[i]
    addr, lat, lng = place(city)
    contact, _ = new_name()
    companies.append(dict(id=cid, name=nm, city=city, industry=ind, size=random.choice(spec['size']), contact=contact,
                          desc=spec['desc'].format(n=nm), email=f'tuyendung.{cid}@viecsv.test', phone=phone(), tax=str(next(TAX)),
                          address=addr, created=ts(random.uniform(8, 80)), avatar=random.randint(1, 5)))
    n_jobs = random.choices([1, 2, 3], weights=[45, 45, 10])[0]
    chosen = random.sample(spec['jobs'], k=min(n_jobs, len(spec['jobs'])))
    for n, (title, cat, shifts, smin, smax, unit, slots, cv, d, req, ben) in enumerate(chosen):
        jaddr, jlat, jlng = place(city) if random.random() < 0.5 else (addr, lat, lng)
        r = random.random()
        status = 'approved' if r < 0.86 else 'pending' if r < 0.93 else 'closed' if r < 0.97 else 'awaiting_payment' if r < 0.99 else 'rejected'
        kind = 'part_time'
        tier = random.choices(['standard', 'featured', 'urgent'], weights=[70, 18, 12])[0]
        jobs.append(dict(id=job_id, company=cid, city=city, title=title, cat=cat, shifts=shifts, smin=smin, smax=smax, unit=unit,
                         kind=kind, slots=slots, tier=tier, cv=cv, desc=d, req='\n'.join(req), ben='\n'.join(ben),
                         address=jaddr, lat=jlat, lng=jlng, first=n == 0, status=status))
        job_id += 1

for j in jobs:
    comp_created = next(c['created'] for c in companies if c['id'] == j['company'])
    if j['status'] == 'closed':
        j['created'] = ts(random.uniform(55, 78))
        j['deadline'] = (j['created'] + timedelta(days=random.randint(20, 30))).date()
    elif j['status'] == 'pending':
        j['created'] = ts(random.uniform(0.2, 1.8))
        j['deadline'] = (NOW + timedelta(days=random.randint(20, 40))).date()
    elif j['status'] in ('awaiting_payment', 'rejected'):
        j['created'] = ts(random.uniform(1, 6))
        j['deadline'] = (NOW + timedelta(days=random.randint(20, 35))).date()
    else:
        j['created'] = ts(random.uniform(1, 40))
        j['deadline'] = (NOW + timedelta(days=random.randint(7, 50))).date()
    if j['created'] < comp_created:
        j['created'] = comp_created + timedelta(hours=random.uniform(3, 40))
        if j['created'] > NOW - timedelta(hours=1):
            j['created'] = NOW - timedelta(hours=random.uniform(2, 9))
    j['reviewed'] = j['created'] + timedelta(hours=random.uniform(1, 20)) if j['status'] != 'pending' else None
    j['views'] = 0 if j['status'] in ('pending', 'rejected', 'awaiting_payment') else int(
        max(1, (NOW - j['created']).days) * random.uniform(3, 9) + random.randint(5, 40))
    j['free'] = j['first'] and j['tier'] == 'standard' and j['status'] in ('approved', 'closed')
    j['paid'] = j['reviewed'] + timedelta(minutes=random.randint(5, 180)) if (
        j['status'] in ('approved', 'closed') and not j['free']) else None
    if j['paid'] and j['paid'] > NOW:
        j['paid'] = NOW - timedelta(minutes=30)
    if j['reviewed'] and j['reviewed'] > NOW:
        j['reviewed'] = NOW - timedelta(minutes=45)
    j['hours'] = 3 + (j['id'] % 4) if j['unit'] == 'hour' else None
    j['dmin'] = 2 + (j['id'] % 3)
    j['dmax'] = 4 + (j['id'] % 3)
PRICE = {'standard': 10000, 'featured': 15000, 'urgent': 20000}

def theo_database(lenh):
    """Mỗi dịch vụ một database: gom câu lệnh theo dịch vụ, mỗi database một giao dịch riêng (chạy bằng psql)."""
    nhom = {}
    for cau in lenh:
        dich_vu = re.search(r'\b(identity|recruitment|chat|notification|payment|review|moderation)\.', cau).group(1)
        nhom.setdefault(dich_vu, []).append(cau)
    ra = []
    for dich_vu, ds in nhom.items():
        ra += [f'\\connect viecsv_{dich_vu}', "SET client_encoding TO 'UTF8';", 'BEGIN;', *ds, 'COMMIT;']
    return ra


def dat_ngay_tao(bang, ds):
    """Bản sao tài khoản bên recruitment lấy ngày tạo là lúc được chép sang: đặt lại theo ngày đăng ký."""
    return (f'UPDATE recruitment.{bang} r SET created_at = v.created_at::timestamptz FROM (VALUES '
            + ', '.join(f"({x['id']}, {q(x['created'])})" for x in ds)
            + ') v(id, created_at) WHERE v.id = r.user_id;')


# ---------------------------------------------------------------- SQL phần 1: tài khoản
out = ['-- Dữ liệu thêm phần 1: tài khoản và hồ sơ (sinh bởi tao_them_du_lieu.py). Chạy xong khởi động lại identity-service.',
       '\\connect viecsv_identity', "SET client_encoding TO 'UTF8';", 'BEGIN;', 'CREATE EXTENSION IF NOT EXISTS pgcrypto;',
       f"CREATE TEMP TABLE mau_mk AS SELECT crypt({q(PASSWORD)}, gen_salt('bf', 10)) AS h;"]
for s in students:
    out.append('INSERT INTO identity.users (id, email, password_hash, role, status, email_verified_at, created_at, updated_at, default_avatar) '
               f"SELECT {s['id']}, {q(s['email'])}, h, 'student', 'active', {q(s['created'])}, {q(s['created'])}, {q(s['created'])}, {s['avatar']} FROM mau_mk;")
    out.append('INSERT INTO identity.student_profiles (user_id, full_name, phone, date_of_birth, gender, school, major, study_year, city, bio, '
               'created_at, updated_at, searchable, profile_kind, graduation_year) VALUES '
               + row(s['id'], s['name'], s['phone'], s['dob'], s['gender'], s['school'], s['major'], s['year'], s['city'], s['bio'],
                     s['created'], s['created'], s['searchable'], None if s['kind'] == 'student' else s['kind'], s['grad']) + ';')
    for sk in s['skills']:
        out.append(f"INSERT INTO identity.skills (name) SELECT {q(sk)} WHERE NOT EXISTS (SELECT 1 FROM identity.skills WHERE lower(name) = lower({q(sk)}));")
        out.append(f"INSERT INTO identity.student_skills (student_id, skill_id) SELECT {s['id']}, id FROM identity.skills WHERE lower(name) = lower({q(sk)}) LIMIT 1;")
for c in companies:
    out.append('INSERT INTO identity.users (id, email, password_hash, role, status, email_verified_at, created_at, updated_at, default_avatar) '
               f"SELECT {c['id']}, {q(c['email'])}, h, 'employer', 'active', {q(c['created'])}, {q(c['created'])}, {q(c['created'])}, {c['avatar']} FROM mau_mk;")
    verified = c['created'] + timedelta(hours=random.uniform(2, 30))
    out.append('INSERT INTO identity.companies (user_id, company_name, tax_code, industry, company_size, contact_name, phone, address, city, description, '
               'verification_status, verified_at, verified_by, created_at, updated_at, contact_email) VALUES '
               + row(c['id'], c['name'], c['tax'], c['industry'], c['size'], c['contact'], c['phone'], c['address'], c['city'], c['desc'],
                     'verified', verified, ADMIN, c['created'], verified, c['email']) + ';')
out.append("SELECT setval(pg_get_serial_sequence('identity.users', 'id'), (SELECT max(id) FROM identity.users));")
out.append('COMMIT;')
open(os.path.join(HERE, 'them_1_tai_khoan.sql'), 'w', encoding='utf-8', newline='\n').write('\n'.join(out) + '\n')

# ---------------------------------------------------------------- SQL phần 2: tin, thanh toán, ca muốn làm
dau = ['-- Dữ liệu thêm phần 2: tin tuyển dụng, thanh toán, ca muốn làm (sinh bởi tao_them_du_lieu.py).',
       '-- Chạy sau khi các dịch vụ đã có bản sao tài khoản (khởi động lại identity-service sau phần 1).']
out = [dat_ngay_tao('student_profiles', students), dat_ngay_tao('companies', companies)]
cat_id = lambda name: f"(SELECT id FROM recruitment.categories WHERE name = {q(name)})"
for j in jobs:
    out.append('INSERT INTO recruitment.jobs (id, company_id, category_id, title, description, requirements, benefits, city, address, '
               'salary_min, salary_max, salary_unit, slots, deadline, status, reject_reason, reviewed_by, reviewed_at, created_at, updated_at, '
               'latitude, longitude, employment_type, tier, free_post, paid_at, cv_required, view_count, hours_per_shift, days_min, days_max) VALUES ('
               + ', '.join([str(j['id']), str(j['company']), cat_id(j['cat']), q(j['title']), q(j['desc']), q(j['req']), q(j['ben']),
                            q(j['city']), q(j['address']), str(j['smin']), str(j['smax']), q(j['unit']) + '::recruitment.salary_unit',
                            str(j['slots']), q(str(j['deadline'])), q(j['status']) + '::recruitment.job_status',
                            q('Tin chưa ghi rõ mức lương thử việc và địa điểm làm việc cụ thể, vui lòng bổ sung.') if j['status'] == 'rejected' else 'NULL',
                            str(ADMIN) if j['reviewed'] else 'NULL', q(j['reviewed']), q(j['created']), q(j['reviewed'] or j['created']),
                            str(j['lat']), str(j['lng']), q(j['kind']) + '::recruitment.employment_type', q(j['tier']) + '::recruitment.job_tier',
                            q(j['free']), q(j['paid']), q(j['cv']), str(j['views']),
                            str(j['hours']) if j['hours'] else 'NULL', str(j['dmin']), str(j['dmax'])]) + ');')
    for sh in j['shifts']:
        out.append(f"INSERT INTO recruitment.job_shifts (job_id, shift) VALUES ({j['id']}, '{sh}');")
out.append("SELECT setval(pg_get_serial_sequence('recruitment.jobs', 'id'), (SELECT max(id) FROM recruitment.jobs));")
order = 9026200000
for j in jobs:
    if j['paid']:
        c = next(c for c in companies if c['id'] == j['company'])
        out.append('INSERT INTO payment.payments (job_id, company_id, tier, amount, order_code, status, description, expires_at, paid_at, created_at, job_title, company_name) VALUES '
                   + row(j['id'], j['company'], j['tier'], PRICE[j['tier']], order, 'paid', f'VSV{order}', j['reviewed'] + timedelta(minutes=15),
                         j['paid'], j['reviewed'] + timedelta(minutes=2), j['title'], c['name']) + ';')
        order += 1
for s in students:
    out.append('INSERT INTO recruitment.job_preferences (student_id, shifts, updated_at) VALUES '
               + row(s['id'], ','.join(s['shifts']), s['created']) + ' ON CONFLICT (student_id) DO UPDATE SET shifts = excluded.shifts;')
for uid in [s['id'] for s in students] + [c['id'] for c in companies]:
    out.append(f'INSERT INTO notification.email_settings (user_id, enabled, updated_at) VALUES ({uid}, FALSE, now()) '
               'ON CONFLICT (user_id) DO UPDATE SET enabled = FALSE;')
open(os.path.join(HERE, 'them_2_tin.sql'), 'w', encoding='utf-8', newline='\n').write('\n'.join(dau + theo_database(out)) + '\n')

# ---------------------------------------------------------------- SQL xóa
dau = ['-- Xóa phần dữ liệu thêm do tao_them_du_lieu.py tạo (tài khoản mã 2001-2167, tin 2001-2299). Không đụng dữ liệu cũ và tài khoản thật.']
xoa = [
       'DELETE FROM payment.payments WHERE company_id BETWEEN 2001 AND 2167;',
       'DELETE FROM moderation.students WHERE user_id BETWEEN 2001 AND 2167;',
       'DELETE FROM moderation.companies WHERE user_id BETWEEN 2001 AND 2167;',
       'DELETE FROM review.students WHERE user_id BETWEEN 2001 AND 2167;',
       'DELETE FROM review.companies WHERE user_id BETWEEN 2001 AND 2167;',
       'DELETE FROM chat.student_profiles WHERE user_id BETWEEN 2001 AND 2167;',
       'DELETE FROM chat.companies WHERE user_id BETWEEN 2001 AND 2167;',
       'DELETE FROM chat.users WHERE id BETWEEN 2001 AND 2167;',
       'DELETE FROM notification.notifications WHERE user_id BETWEEN 2001 AND 2167;',
       'DELETE FROM notification.email_settings WHERE user_id BETWEEN 2001 AND 2167;',
       'DELETE FROM notification.users WHERE id BETWEEN 2001 AND 2167;',
       'DELETE FROM recruitment.jobs WHERE company_id BETWEEN 2001 AND 2167;',
       'DELETE FROM recruitment.student_profiles WHERE user_id BETWEEN 2001 AND 2167;',
       'DELETE FROM recruitment.companies WHERE user_id BETWEEN 2001 AND 2167;',
       'DELETE FROM identity.account_deletion_requests WHERE user_id BETWEEN 2001 AND 2167;',
       'DELETE FROM identity.users WHERE id BETWEEN 2001 AND 2167;']
open(os.path.join(HERE, 'them_xoa.sql'), 'w', encoding='utf-8', newline='\n').write('\n'.join(dau + theo_database(xoa)) + '\n')

with open(os.path.join(HERE, 'them_tai_khoan.tsv'), 'w', encoding='utf-8', newline='\n') as f:
    for s in students:
        f.write('\t'.join(['student', str(s['id']), s['email'], s['name'], s['city'], s['kind'], s['school'] or '']) + '\n')
    for c in companies:
        f.write('\t'.join(['employer', str(c['id']), c['email'], c['name'], c['city'], c['industry'], c['tax']]) + '\n')

from collections import Counter
print('sinh viên', len(students), Counter(s['kind'] for s in students), '· nhà tuyển dụng', len(companies), '· tin', len(jobs),
      Counter(j['status'] for j in jobs), '· thanh toán', sum(1 for j in jobs if j['paid']))
