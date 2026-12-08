"""Sinh dữ liệu mẫu để demo (27/10/2026): 30 sinh viên, 10 nhà tuyển dụng, tin tuyển dụng, đơn ứng tuyển, đánh giá,
thanh toán, báo xấu, góp ý, tin nhắn. Ngày tháng rải trong khoảng 3 tháng trước hôm nay.

Chạy: python tao_du_lieu_mau.py
Kết quả là hai file SQL cạnh file này:
- mau_1_tai_khoan.sql: tài khoản và hồ sơ (schema identity). Chạy xong phải khởi động lại identity-service để
  nó phát sự kiện, các dịch vụ khác tạo bản sao tài khoản.
- mau_2_du_lieu.sql: tin, đơn ứng tuyển, đánh giá, thanh toán, báo xấu, góp ý, tin nhắn (chạy sau khi đã có bản sao).
Xóa toàn bộ dữ liệu mẫu: xoa_du_lieu_mau.sql.

Mã cố định để dễ xóa: sinh viên 1001–1030, nhà tuyển dụng 1101–1110, tin 1001–1099, đơn ứng tuyển 10001 trở đi.
Email đuôi @viecsv.test (không gửi được thư thật), mật khẩu chung tram0147x.
"""
import os
import random
import re
from datetime import datetime, timedelta, timezone

random.seed(2026)
HERE = os.path.dirname(os.path.abspath(__file__))
VN = timezone(timedelta(hours=7))
NOW = datetime(2026, 10, 27, 9, 0, tzinfo=VN)
PASSWORD = 'tram0147x'
ADMIN = 18
HCM, HN, DN = 'TP. Hồ Chí Minh', 'Hà Nội', 'Đà Nẵng'
CENTER = {HCM: (10.7769, 106.7009), HN: (21.0285, 105.8342), DN: (16.0544, 108.2022)}
STREETS = {
    HCM: ['Nguyễn Thị Minh Khai, Quận 3', 'Lê Văn Sỹ, Phú Nhuận', 'Cách Mạng Tháng Tám, Quận 10', 'Võ Văn Ngân, Thủ Đức',
          'Phan Xích Long, Phú Nhuận', 'Nguyễn Văn Linh, Quận 7', 'Quang Trung, Gò Vấp', 'Lý Tự Trọng, Quận 1'],
    HN: ['Xuân Thủy, Cầu Giấy', 'Chùa Láng, Đống Đa', 'Trần Đại Nghĩa, Hai Bà Trưng', 'Nguyễn Trãi, Thanh Xuân',
         'Hồ Tùng Mậu, Bắc Từ Liêm', 'Kim Mã, Ba Đình'],
    DN: ['Nguyễn Văn Linh, Hải Châu', 'Võ Nguyên Giáp, Sơn Trà', 'Lê Duẩn, Hải Châu', 'Tôn Đức Thắng, Liên Chiểu',
         'Ngũ Hành Sơn, Ngũ Hành Sơn'],
}


def ts(days_ago, hour=None):
    """Thời điểm cách hôm nay days_ago ngày (có thể lẻ), giờ hành chính."""
    t = NOW - timedelta(days=days_ago)
    h = hour if hour is not None else random.randint(8, 21)
    t = t.replace(hour=h, minute=random.randint(0, 59), second=random.randint(0, 59))
    # không để rơi vào tương lai (hôm nay mới 9 giờ sáng)
    return t if t < NOW - timedelta(minutes=30) else NOW - timedelta(hours=random.uniform(0.5, 8))


def q(v):
    """Giá trị SQL."""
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
    return random.choice(['090', '093', '097', '098', '086', '035', '070', '081']) + ''.join(random.choice('0123456789') for _ in range(7))


def place(city):
    lat, lng = CENTER[city]
    return (f'{random.randint(3, 280)} {random.choice(STREETS[city])}',
            round(lat + random.uniform(-0.035, 0.035), 6), round(lng + random.uniform(-0.035, 0.035), 6))


# ---------------------------------------------------------------- sinh viên

SCHOOLS = {
    HCM: ['Đại học Bách khoa TP.HCM', 'Đại học Kinh tế TP.HCM', 'Đại học Khoa học Xã hội và Nhân văn TP.HCM',
          'Đại học Sư phạm TP.HCM', 'Đại học Tôn Đức Thắng', 'Đại học Văn Lang', 'Đại học Công nghệ Thông tin'],
    HN: ['Đại học Bách khoa Hà Nội', 'Đại học Kinh tế Quốc dân', 'Đại học Sư phạm Hà Nội', 'Học viện Báo chí và Tuyên truyền',
         'Đại học Hà Nội', 'Học viện Ngân hàng'],
    DN: ['Đại học Bách khoa Đà Nẵng', 'Đại học Kinh tế Đà Nẵng', 'Đại học Ngoại ngữ Đà Nẵng', 'Đại học Duy Tân'],
}
# ngành học → kỹ năng thường có, câu giới thiệu
MAJORS = {
    'Quản trị kinh doanh': (['Giao tiếp', 'Bán hàng', 'Excel', 'Làm việc nhóm'], 'Thích công việc gặp gỡ khách hàng, muốn học thêm về kinh doanh thực tế.'),
    'Marketing': (['Viết nội dung', 'Canva', 'Quảng cáo Facebook', 'Giao tiếp'], 'Từng quản lý fanpage câu lạc bộ, thích làm nội dung và chạy chương trình khuyến mãi.'),
    'Ngôn ngữ Anh': (['Tiếng Anh', 'Dịch thuật', 'Thuyết trình'], 'IELTS 7.0, từng dạy kèm tiếng Anh cho học sinh cấp 2.'),
    'Công nghệ thông tin': (['Lập trình web', 'Java', 'Python', 'Excel'], 'Biết làm web cơ bản, muốn tìm việc bán thời gian liên quan tới IT hoặc nhập liệu.'),
    'Kế toán': (['Excel', 'Kế toán', 'Cẩn thận'], 'Cẩn thận, tính toán nhanh, phù hợp công việc thu ngân hoặc nhập liệu.'),
    'Sư phạm Toán': (['Dạy kèm', 'Toán', 'Kiên nhẫn'], 'Đã dạy kèm Toán lớp 8–9 được hai năm, học sinh tiến bộ rõ.'),
    'Quản trị khách sạn': (['Phục vụ', 'Pha chế', 'Tiếng Anh', 'Giao tiếp'], 'Từng làm phục vụ nhà hàng, quen làm ca tối và cuối tuần.'),
    'Truyền thông đa phương tiện': (['Chỉnh sửa video', 'Photoshop', 'Chụp ảnh', 'CapCut'], 'Có máy ảnh riêng, thích chụp sự kiện và dựng video ngắn.'),
    'Logistics và chuỗi cung ứng': (['Excel', 'Quản lý kho', 'Làm việc nhóm'], 'Sức khỏe tốt, quen việc kho bãi, làm được ca đêm.'),
    'Thiết kế đồ họa': (['Photoshop', 'Illustrator', 'Figma', 'Canva'], 'Có portfolio thiết kế poster, banner cho các sự kiện ở trường.'),
    'Tài chính ngân hàng': (['Excel', 'Thu ngân', 'Giao tiếp'], 'Nhanh nhẹn, trung thực, từng làm thu ngân cửa hàng tiện lợi.'),
    'Báo chí': (['Viết nội dung', 'Chụp ảnh', 'Phỏng vấn'], 'Viết bài cho bản tin khoa, thích công việc sáng tạo nội dung.'),
}
NAMES = [
    ('Nguyễn Minh Anh', 'female'), ('Trần Quốc Bảo', 'male'), ('Lê Thị Thu Hà', 'female'), ('Phạm Đức Huy', 'male'),
    ('Võ Ngọc Hân', 'female'), ('Đặng Hoàng Long', 'male'), ('Bùi Khánh Linh', 'female'), ('Hoàng Gia Khang', 'male'),
    ('Ngô Thảo Vy', 'female'), ('Đỗ Minh Quân', 'male'), ('Huỳnh Mai Phương', 'female'), ('Trương Thành Đạt', 'male'),
    ('Lý Bảo Ngọc', 'female'), ('Phan Tuấn Kiệt', 'male'), ('Dương Thùy Trang', 'female'), ('Nguyễn Hữu Phúc', 'male'),
    ('Trịnh Lan Chi', 'female'), ('Mai Anh Tuấn', 'male'), ('Đinh Thị Yến', 'female'), ('Lâm Quang Vinh', 'male'),
    ('Tạ Hồng Nhung', 'female'), ('Châu Minh Trí', 'male'), ('Kiều Diễm My', 'female'), ('Vũ Đình Nam', 'male'),
    ('Hồ Ngọc Trâm', 'female'), ('Cao Văn Thắng', 'male'), ('Lưu Phương Thảo', 'female'), ('Tô Hải Đăng', 'male'),
    ('Quách Bích Ngân', 'female'), ('Thái Minh Khôi', 'male'),
]
STUDENT_CITIES = [HCM] * 14 + [HN] * 10 + [DN] * 6
SHIFTS = ['morning', 'afternoon', 'evening', 'night']


def ascii_name(name):
    import unicodedata
    s = unicodedata.normalize('NFD', name.lower())
    s = ''.join(c for c in s if not unicodedata.combining(c)).replace('đ', 'd')
    parts = s.split()
    return parts[-1] + '.' + ''.join(p[0] for p in parts[:-1])


students = []
majors = list(MAJORS)
for i, ((name, gender), city) in enumerate(zip(NAMES, STUDENT_CITIES)):
    major = majors[i % len(majors)]
    skills, bio = MAJORS[major]
    skills = random.sample(skills, k=min(len(skills), random.randint(2, 4)))
    students.append(dict(
        id=1001 + i, name=name, gender=gender, city=city, major=major, school=random.choice(SCHOOLS[city]),
        year=random.randint(1, 4), email=f'{ascii_name(name)}{1001 + i}@viecsv.test', phone=phone(),
        dob=f'{random.randint(2002, 2007)}-{random.randint(1, 12):02d}-{random.randint(1, 28):02d}',
        bio=bio, skills=skills, created=ts(random.uniform(20, 88)), avatar=random.randint(1, 54),
        shifts=sorted(random.sample(SHIFTS, k=random.randint(1, 3)), key=SHIFTS.index),
        cv=i % 2 == 0,  # một nửa có CV (tạo bằng chức năng Tạo CV sau khi chạy SQL)
    ))
# vài sinh viên mới đăng ký gần đây, để biểu đồ người dùng mới có số trong tuần này
for s in students[-4:]:
    s['created'] = ts(random.uniform(1, 6))

# ---------------------------------------------------------------- nhà tuyển dụng và tin tuyển dụng

# (mã, tên, thành phố, lĩnh vực, quy mô, người phụ trách, mô tả, danh sách tin)
# tin: (tiêu đề, ngành nghề, ca, lương min, max, đơn vị, hình thức, số lượng, loại tin, yêu cầu CV, mô tả, yêu cầu, quyền lợi)
COMPANIES = [
    (1101, 'Cà phê Góc Phố', HCM, 'Ăn uống', '10-49', 'Nguyễn Thanh Tâm',
     'Chuỗi 4 quán cà phê sân vườn ở Phú Nhuận, Quận 3, Thủ Đức. Không gian trẻ, nhiều khách là sinh viên và dân văn phòng.', [
         ('Nhân viên pha chế ca sáng', 'Pha chế', ['morning'], 25000, 30000, 'hour', 'part_time', 3, 'featured', False,
          'Pha chế cà phê, trà trái cây, đá xay theo công thức của quán; giữ quầy bar sạch sẽ.',
          ['Rảnh ít nhất 4 buổi sáng mỗi tuần', 'Chưa biết pha chế được đào tạo 1 tuần'], ['Lương thử việc vẫn tính đủ giờ', 'Đồ uống miễn phí trong ca']),
         ('Nhân viên phục vụ ca tối cuối tuần', 'Phục vụ, F&B', ['evening'], 23000, 27000, 'hour', 'part_time', 5, 'standard', False,
          'Order, mang đồ uống, dọn bàn vào các tối thứ Sáu, thứ Bảy, Chủ nhật.',
          ['Nhanh nhẹn, vui vẻ', 'Làm được ít nhất 2 tối cuối tuần'], ['Thưởng lễ, Tết', 'Lịch làm linh hoạt theo lịch học']),
         ('Thu ngân quán cà phê', 'Thu ngân', ['afternoon', 'evening'], 25000, 28000, 'hour', 'part_time', 2, 'standard', True,
          'Tính tiền trên máy POS, nhận order mang đi, đối soát tiền cuối ca.',
          ['Cẩn thận, trung thực', 'Biết dùng máy tính cơ bản'], ['Phụ cấp gửi xe', 'Được đóng bảo hiểm nếu làm trên 6 tháng']),
         ('Nhân viên pha chế ca tối gấp', 'Pha chế', ['evening', 'night'], 28000, 35000, 'hour', 'part_time', 2, 'urgent', False,
          'Quán mới mở chi nhánh Thủ Đức cần gấp pha chế ca tối, làm tới 23 giờ.',
          ['Có thể đi làm ngay trong tuần này', 'Ưu tiên đã từng pha chế'], ['Thưởng nhân viên mới 500.000 đ sau tháng đầu', 'Bao ăn tối']),
         ('Nhân viên phục vụ hè', 'Phục vụ, F&B', ['morning', 'afternoon'], 20000, 24000, 'hour', 'seasonal', 4, 'standard', False,
          'Phục vụ quán đông khách mùa hè.', ['Làm đủ 2 tháng hè'], ['Lương tuần']),
     ]),
    (1102, 'Trung tâm Gia sư Ánh Dương', HCM, 'Giáo dục', '10-49', 'Trần Thị Hồng',
     'Trung tâm gia sư và lớp học nhóm cho học sinh cấp 1 tới cấp 3 tại Quận 10 và Gò Vấp, hơn 8 năm hoạt động.', [
         ('Gia sư Toán lớp 9 ôn thi vào 10', 'Gia sư, trợ giảng', ['evening'], 180000, 220000, 'shift', 'part_time', 4, 'featured', True,
          'Dạy kèm Toán tại nhà học sinh, 3 buổi mỗi tuần, mỗi buổi 2 tiếng, tập trung ôn thi vào lớp 10.',
          ['Sinh viên ngành sư phạm hoặc điểm Toán đại học từ 8', 'Kiên nhẫn, đúng giờ'], ['Trả lương theo buổi, cuối tháng', 'Được trung tâm cung cấp giáo án']),
         ('Trợ giảng lớp tiếng Anh thiếu nhi', 'Gia sư, trợ giảng', ['afternoon'], 100000, 150000, 'shift', 'part_time', 3, 'standard', False,
          'Hỗ trợ giáo viên chính trong lớp tiếng Anh 6–10 tuổi: điểm danh, chấm bài, chơi trò chơi với các bé.',
          ['Phát âm tiếng Anh rõ', 'Yêu trẻ'], ['Được đào tạo phương pháp dạy trẻ', 'Cơ hội lên giáo viên chính']),
         ('Gia sư tiếng Anh giao tiếp', 'Dịch thuật, ngoại ngữ', ['evening'], 200000, 250000, 'shift', 'part_time', 2, 'urgent', True,
          'Dạy tiếng Anh giao tiếp 1 kèm 1 cho người đi làm, học online hoặc tại quán cà phê gần nhà học viên.',
          ['IELTS từ 6.5 hoặc tương đương', 'Gửi kèm CV'], ['Lương cao theo buổi', 'Chọn lịch dạy theo ý mình']),
         ('Nhân viên tư vấn tuyển sinh', 'Chăm sóc khách hàng', ['morning', 'afternoon'], 3500000, 4500000, 'month', 'part_time', 2, 'standard', False,
          'Trực điện thoại, trả lời tin nhắn phụ huynh, xếp lớp cho học sinh mới.',
          ['Giọng nói dễ nghe', 'Làm 4 tiếng mỗi ngày'], ['Thưởng theo số học sinh đăng ký']),
     ]),
    (1103, 'Cửa hàng tiện lợi Xanh Mart', HCM, 'Bán lẻ', '50-199', 'Lê Quốc Thịnh',
     'Chuỗi 20 cửa hàng tiện lợi mở 24/7 tại TP. Hồ Chí Minh.', [
         ('Nhân viên bán hàng ca đêm', 'Bán hàng', ['night'], 30000, 35000, 'hour', 'part_time', 4, 'urgent', False,
          'Tính tiền, sắp xếp hàng lên kệ, kiểm hàng nhập từ 22 giờ tới 6 giờ sáng.',
          ['Đủ 18 tuổi', 'Làm được ca đêm ít nhất 3 đêm mỗi tuần'], ['Phụ cấp ca đêm 30%', 'Có bảo vệ trực cùng']),
         ('Thu ngân cửa hàng tiện lợi', 'Thu ngân', ['morning', 'afternoon'], 24000, 26000, 'hour', 'part_time', 6, 'featured', False,
          'Thu ngân và hỗ trợ khách tìm hàng, xếp hàng lên kệ khi vắng khách.',
          ['Nhanh nhẹn, trung thực'], ['Đồng phục', 'Giảm giá 10% khi mua hàng']),
         ('Nhân viên kho cửa hàng', 'Kho vận', ['morning'], 25000, 27000, 'hour', 'part_time', 2, 'standard', False,
          'Nhận hàng từ xe tải, kiểm số lượng, hạn sử dụng, sắp xếp kho.',
          ['Sức khỏe tốt'], ['Lương theo tuần']),
         ('Nhân viên bán hàng dịp Black Friday', 'Bán hàng', ['afternoon', 'evening'], 28000, 32000, 'hour', 'seasonal', 8, 'standard', False,
          'Tăng cường nhân sự trong đợt khuyến mãi cuối tháng 11.', ['Làm đủ 10 ngày cao điểm'], ['Thưởng doanh số']),
     ]),
    (1104, 'Công ty TNHH Giao nhận Nhanh Việt', HCM, 'Vận tải, giao nhận', '200+', 'Phạm Văn Hậu',
     'Đơn vị giao hàng chặng cuối cho các sàn thương mại điện tử, kho chính tại Tân Bình và Quận 7.', [
         ('Nhân viên giao hàng xe máy nội thành', 'Giao hàng', ['morning', 'afternoon'], 18000, 22000, 'hour', 'part_time', 10, 'urgent', False,
          'Nhận hàng tại bưu cục, giao cho khách trong bán kính 5 km, thu tiền hộ.',
          ['Có xe máy, bằng lái A1', 'Có điện thoại thông minh'], ['Thưởng theo số đơn', 'Hỗ trợ xăng xe']),
         ('Nhân viên phân loại hàng ca đêm', 'Kho vận', ['night'], 30000, 35000, 'hour', 'part_time', 12, 'featured', False,
          'Quét mã, phân loại bưu kiện theo tuyến tại kho Tân Bình.',
          ['Đủ 18 tuổi', 'Đứng lâu được'], ['Phụ cấp ca đêm', 'Bao ăn khuya']),
         ('Nhân viên nhập liệu đơn hàng', 'Nhập liệu', ['afternoon'], 22000, 25000, 'hour', 'part_time', 3, 'standard', True,
          'Nhập thông tin vận đơn bị lỗi, đối soát đơn hoàn trên Excel.',
          ['Gõ phím nhanh', 'Thành thạo Excel cơ bản'], ['Làm trong văn phòng có máy lạnh']),
         ('Nhân viên chăm sóc khách hàng qua điện thoại', 'Chăm sóc khách hàng', ['morning'], 4000000, 5000000, 'month', 'part_time', 4, 'standard', False,
          'Gọi xác nhận đơn, giải quyết khiếu nại giao trễ.', ['Giọng nói rõ ràng'], ['Thưởng KPI']),
     ]),
    (1105, 'Studio ảnh Mây Trắng', HCM, 'Nhiếp ảnh, truyền thông', '1-9', 'Đỗ Thùy Dương',
     'Studio chụp ảnh kỷ yếu, sản phẩm, sự kiện tại Quận 3.', [
         ('Phụ chụp ảnh kỷ yếu', 'Chụp và chỉnh sửa ảnh', ['morning', 'afternoon'], 250000, 350000, 'shift', 'seasonal', 3, 'featured', True,
          'Hỗ trợ thợ chính trong các buổi chụp kỷ yếu: setup đèn, hướng dẫn tạo dáng, quản lý đạo cụ.',
          ['Biết dùng máy ảnh cơ bản', 'Gửi kèm vài ảnh đã chụp'], ['Được học từ thợ chính', 'Trả theo buổi']),
         ('Chỉnh sửa ảnh sản phẩm', 'Chụp và chỉnh sửa ảnh', ['afternoon', 'evening'], 30000, 40000, 'hour', 'part_time', 2, 'standard', True,
          'Tách nền, chỉnh màu ảnh sản phẩm cho các shop online, làm tại studio hoặc tại nhà.',
          ['Thành thạo Photoshop hoặc Lightroom'], ['Làm từ xa được 2 buổi mỗi tuần']),
         ('Dựng video ngắn TikTok', 'Chỉnh sửa video', ['evening'], 150000, 250000, 'shift', 'part_time', 2, 'urgent', True,
          'Dựng 3–5 video ngắn mỗi tuần từ cảnh quay có sẵn, thêm phụ đề, nhạc.',
          ['Biết CapCut hoặc Premiere', 'Bắt trend nhanh'], ['Trả theo video', 'Được ghi tên trong portfolio studio']),
         ('Trợ lý quay sự kiện cuối tuần', 'Chỉnh sửa video', ['morning', 'afternoon'], 200000, 300000, 'shift', 'seasonal', 2, 'standard', False,
          'Cầm máy phụ, quay cảnh toàn tại tiệc cưới và hội nghị.', ['Rảnh cuối tuần'], ['Trả ngay sau sự kiện']),
     ]),
    (1106, 'Nhà hàng Lẩu Nấm Thu Hà', HN, 'Ăn uống', '10-49', 'Hoàng Thu Hà',
     'Nhà hàng lẩu 3 tầng ở Cầu Giấy, phục vụ khoảng 300 khách mỗi tối.', [
         ('Nhân viên phục vụ ca tối', 'Phục vụ, F&B', ['evening'], 25000, 28000, 'hour', 'part_time', 8, 'urgent', False,
          'Đón khách, lên món, dọn bàn từ 17 giờ tới 22 giờ 30.',
          ['Làm ít nhất 4 tối mỗi tuần', 'Nhanh nhẹn'], ['Bao ăn tối', 'Thưởng theo doanh thu cuối tháng']),
         ('Nhân viên rửa bát, phụ bếp', 'Phục vụ, F&B', ['evening'], 25000, 27000, 'hour', 'part_time', 3, 'standard', False,
          'Rửa bát, sơ chế rau nấm, giữ bếp sạch sẽ.', ['Chịu khó'], ['Bao ăn tối']),
         ('Thu ngân nhà hàng', 'Thu ngân', ['evening'], 27000, 30000, 'hour', 'part_time', 1, 'featured', True,
          'Tính tiền, in hóa đơn VAT, báo cáo doanh thu cuối ca.',
          ['Thành thạo Excel', 'Trung thực, cẩn thận'], ['Phụ cấp trách nhiệm']),
         ('Lễ tân đón khách cuối tuần', 'Chăm sóc khách hàng', ['afternoon', 'evening'], 26000, 30000, 'hour', 'part_time', 2, 'standard', False,
          'Nhận đặt bàn qua điện thoại, đón và xếp chỗ cho khách.', ['Ngoại hình ưa nhìn, giọng nói dễ nghe'], ['Đồng phục']),
     ]),
    (1107, 'Công ty Truyền thông Sóng Mới', HN, 'Truyền thông, quảng cáo', '10-49', 'Vũ Minh Hiếu',
     'Agency nhỏ chuyên làm nội dung mạng xã hội và livestream bán hàng cho các thương hiệu thời trang, mỹ phẩm.', [
         ('Cộng tác viên viết nội dung fanpage', 'Marketing, mạng xã hội', ['afternoon', 'evening'], 3000000, 5000000, 'month', 'part_time', 3, 'featured', True,
          'Viết 15–20 bài mỗi tháng cho fanpage thời trang, lên ý tưởng mini game.',
          ['Viết tốt, không sai chính tả', 'Gửi kèm 2 bài viết mẫu'], ['Làm từ xa', 'Thưởng theo tương tác']),
         ('Trợ lý livestream bán hàng', 'Livestream, bán hàng online', ['evening'], 35000, 45000, 'hour', 'part_time', 2, 'urgent', False,
          'Hỗ trợ host trong phiên live: đọc bình luận, chốt đơn, ghim sản phẩm.',
          ['Gõ nhanh, phản xạ tốt', 'Làm được 20–23 giờ'], ['Thưởng doanh số phiên live']),
         ('Thiết kế banner quảng cáo', 'Thiết kế đồ họa', ['morning', 'afternoon'], 150000, 250000, 'shift', 'part_time', 1, 'standard', True,
          'Thiết kế banner, ảnh bìa, ảnh bài đăng theo nhận diện thương hiệu.',
          ['Thành thạo Photoshop, Illustrator hoặc Figma', 'Gửi portfolio'], ['Làm từ xa 3 buổi mỗi tuần']),
         ('Cộng tác viên phát tờ rơi khai trương', 'Tiếp thị, phát tờ rơi', ['morning'], 25000, 30000, 'hour', 'seasonal', 10, 'standard', False,
          'Phát tờ rơi, mời khách ghé cửa hàng thời trang mới khai trương ở Đống Đa.', ['Làm đủ 3 ngày'], ['Trả cuối mỗi ngày']),
     ]),
    (1108, 'Trung tâm Anh ngữ Bình Minh', HN, 'Giáo dục', '50-199', 'Ngô Phương Lan',
     'Trung tâm tiếng Anh cho thiếu nhi và học sinh THCS, 3 cơ sở tại Hà Nội.', [
         ('Trợ giảng tiếng Anh cuối tuần', 'Gia sư, trợ giảng', ['morning', 'afternoon'], 120000, 160000, 'shift', 'part_time', 4, 'featured', True,
          'Hỗ trợ giáo viên nước ngoài trong lớp: dịch hướng dẫn cho học sinh, chấm bài tập.',
          ['IELTS từ 6.0', 'Rảnh thứ Bảy, Chủ nhật'], ['Được đào tạo miễn phí', 'Môi trường giáo viên bản ngữ']),
         ('Biên dịch tài liệu học tập Anh - Việt', 'Dịch thuật, ngoại ngữ', ['afternoon'], 100000, 150000, 'shift', 'part_time', 2, 'standard', True,
          'Dịch giáo trình, bài đọc từ tiếng Anh sang tiếng Việt, làm tại nhà.', ['Ngành ngôn ngữ Anh'], ['Trả theo trang dịch']),
         ('Nhân viên chăm sóc học viên', 'Chăm sóc khách hàng', ['afternoon', 'evening'], 3500000, 4000000, 'month', 'part_time', 2, 'standard', False,
          'Gọi điện nhắc lịch học, báo kết quả cho phụ huynh, xử lý đăng ký học thử.', ['Giao tiếp tốt'], ['Học tiếng Anh miễn phí tại trung tâm']),
     ]),
    (1109, 'Khách sạn Biển Xanh Đà Nẵng', DN, 'Du lịch, khách sạn', '50-199', 'Phan Ngọc Sơn',
     'Khách sạn 4 sao trên đường Võ Nguyên Giáp, 120 phòng, nhiều khách quốc tế.', [
         ('Nhân viên phục vụ nhà hàng buffet sáng', 'Phục vụ, F&B', ['morning'], 25000, 30000, 'hour', 'part_time', 5, 'featured', False,
          'Phục vụ buffet sáng từ 6 giờ tới 10 giờ: bổ sung món, dọn bàn, hỗ trợ khách.',
          ['Biết tiếng Anh giao tiếp cơ bản'], ['Bao ăn sáng', 'Đồng phục']),
         ('Lễ tân bán thời gian', 'Chăm sóc khách hàng', ['afternoon', 'evening'], 30000, 35000, 'hour', 'part_time', 2, 'urgent', True,
          'Làm thủ tục nhận, trả phòng, trả lời câu hỏi của khách bằng tiếng Anh.',
          ['Tiếng Anh giao tiếp tốt', 'Ngành du lịch, khách sạn là lợi thế'], ['Được đào tạo nghiệp vụ lễ tân']),
         ('Nhân viên dọn phòng mùa cao điểm', 'Dọn dẹp, giúp việc theo giờ', ['morning'], 25000, 28000, 'hour', 'seasonal', 6, 'standard', False,
          'Dọn phòng, thay ga gối theo quy trình của khách sạn.', ['Chăm chỉ, cẩn thận'], ['Bao ăn trưa']),
         ('Bảo vệ, trông giữ xe ca đêm', 'Bảo vệ, trông giữ xe', ['night'], 25000, 28000, 'hour', 'part_time', 2, 'standard', False,
          'Trông giữ xe khách, tuần tra sảnh từ 22 giờ tới 6 giờ.', ['Nam, sức khỏe tốt'], ['Phụ cấp ca đêm']),
     ]),
    (1110, 'Công ty Phần mềm Sông Hàn', DN, 'Công nghệ thông tin', '10-49', 'Lê Hoàng Phúc',
     'Công ty làm phần mềm quản lý bán hàng cho các cửa hàng vừa và nhỏ ở miền Trung.', [
         ('Thực tập sinh lập trình web bán thời gian', 'Lập trình, IT', ['afternoon'], 3000000, 5000000, 'month', 'part_time', 2, 'featured', True,
          'Làm cùng đội web: sửa giao diện React, viết API nhỏ bằng Java Spring Boot.',
          ['Sinh viên IT năm 3–4', 'Biết JavaScript hoặc Java'], ['Có người hướng dẫn', 'Cơ hội lên nhân viên chính thức']),
         ('Nhân viên nhập liệu sản phẩm', 'Nhập liệu', ['morning'], 22000, 25000, 'hour', 'part_time', 3, 'standard', False,
          'Nhập danh mục sản phẩm cho khách hàng mới vào phần mềm.', ['Gõ phím nhanh, cẩn thận'], ['Làm trong văn phòng']),
         ('Kiểm thử phần mềm bán thời gian', 'Lập trình, IT', ['afternoon', 'evening'], 30000, 40000, 'hour', 'part_time', 2, 'standard', True,
          'Chạy thử phần mềm theo kịch bản, ghi lỗi lên hệ thống quản lý công việc.', ['Tỉ mỉ, biết tiếng Anh đọc hiểu'], ['Được đào tạo kiểm thử']),
         ('Hỗ trợ khách hàng cài đặt phần mềm', 'Chăm sóc khách hàng', ['morning', 'afternoon'], 3500000, 4500000, 'month', 'part_time', 2, 'urgent', False,
          'Hướng dẫn chủ cửa hàng dùng phần mềm qua điện thoại, Zalo.', ['Kiên nhẫn, giao tiếp tốt'], ['Phụ cấp điện thoại']),
     ]),
]
TAX = iter(random.sample(range(3101000000, 3109999999), 20))

companies, jobs = [], []
job_id = 1001
for cid, name, city, industry, size, contact, desc, specs in COMPANIES:
    addr, lat, lng = place(city)
    companies.append(dict(id=cid, name=name, city=city, industry=industry, size=size, contact=contact, desc=desc,
                          email=f'tuyendung.{cid}@viecsv.test', phone=phone(), tax=str(next(TAX)), address=addr,
                          created=ts(random.uniform(80, 89)), avatar=random.randint(1, 5)))
    for n, (title, cat, shifts, smin, smax, unit, kind, slots, tier, cv, d, req, ben) in enumerate(specs):
        jaddr, jlat, jlng = place(city)
        jobs.append(dict(id=job_id, company=cid, city=city, title=title, cat=cat, shifts=shifts, smin=smin, smax=smax,
                         unit=unit, kind=kind, slots=slots, tier=tier, cv=cv, desc=d, req='\n'.join(req),
                         ben='\n'.join(ben), address=jaddr, lat=jlat, lng=jlng, first=n == 0))
        job_id += 1

# Trạng thái và thời gian của tin: phần lớn đang tuyển; vài tin cũ đã đóng / hết hạn (có đơn được nhận, đánh giá),
# vài tin chờ duyệt, một tin bị từ chối, một tin chờ thanh toán
OLD = {'Nhân viên phục vụ hè', 'Trợ lý quay sự kiện cuối tuần', 'Cộng tác viên phát tờ rơi khai trương',
       'Nhân viên dọn phòng mùa cao điểm', 'Nhân viên bán hàng dịp Black Friday'}
PENDING = {'Nhân viên chăm sóc khách hàng qua điện thoại', 'Lễ tân đón khách cuối tuần', 'Bảo vệ, trông giữ xe ca đêm'}
REJECTED = {'Nhân viên tư vấn tuyển sinh'}
AWAITING = {'Kiểm thử phần mềm bán thời gian'}
for j in jobs:
    if j['title'] in OLD:
        j['created'] = ts(random.uniform(62, 86))
        j['deadline'] = (j['created'] + timedelta(days=random.randint(20, 30))).date()
        j['status'] = 'closed' if j['title'] != 'Nhân viên bán hàng dịp Black Friday' else 'approved'
        if j['title'] == 'Nhân viên bán hàng dịp Black Friday':  # tin còn hạn, đăng sớm
            j['created'] = ts(40)
            j['deadline'] = datetime(2026, 11, 20).date()
    elif j['title'] in PENDING:
        j['created'] = ts(random.uniform(0.2, 2))
        j['deadline'] = (NOW + timedelta(days=random.randint(20, 40))).date()
        j['status'] = 'pending'
    elif j['title'] in REJECTED:
        j['created'] = ts(9)
        j['deadline'] = (NOW + timedelta(days=25)).date()
        j['status'] = 'rejected'
    elif j['title'] in AWAITING:
        j['created'] = ts(1.5)
        j['deadline'] = (NOW + timedelta(days=30)).date()
        j['status'] = 'awaiting_payment'
    else:
        j['created'] = ts(random.uniform(3, 58))
        j['deadline'] = (NOW + timedelta(days=random.randint(6, 50))).date()
        j['status'] = 'approved'
    j['reviewed'] = j['created'] + timedelta(hours=random.uniform(1, 20)) if j['status'] != 'pending' else None
    j['views'] = 0 if j['status'] in ('pending', 'rejected', 'awaiting_payment') else int(
        (NOW - j['created']).days * random.uniform(3, 9) + random.randint(5, 40))
    j['free'] = j['first'] and j['tier'] == 'standard' and j['status'] in ('approved', 'closed')
    j['paid'] = j['reviewed'] + timedelta(minutes=random.randint(5, 180)) if (
        j['status'] in ('approved', 'closed') and not j['free']) else None

# ---------------------------------------------------------------- đơn ứng tuyển

PRICE = {'standard': 10000, 'featured': 15000, 'urgent': 20000}
MESSAGES = ['Em rảnh các buổi tối trong tuần và cả cuối tuần, mong được làm việc cùng anh chị.',
            'Em đã từng làm công việc tương tự hơn 6 tháng.', 'Em ở gần chỗ làm, có thể đi làm ngay.',
            'Em là sinh viên năm hai, muốn tìm việc ổn định lâu dài.', None, None]
REJECT_NOTES = ['Cảm ơn bạn, lịch rảnh của bạn chưa phù hợp với ca chúng tôi cần.', 'Vị trí đã đủ người, hẹn bạn dịp khác.', None]
ACCEPT_NOTES = ['Chào mừng bạn, hẹn bạn đi làm buổi đầu vào thứ Hai.', 'Bạn qua cửa hàng nhận đồng phục nhé.', None]

applications = []
app_id = 10001
open_jobs = [j for j in jobs if j['status'] in ('approved', 'closed')]
for s in students:
    same_city = [j for j in open_jobs if j['city'] == s['city'] and j['created'] < NOW - timedelta(days=0.5)]
    picks = random.sample(same_city, k=min(len(same_city), random.randint(2, 6)))
    for j in picks:
        start = max(j['created'], s['created']) + timedelta(hours=random.uniform(2, 72))
        if start > NOW - timedelta(hours=3):
            continue
        a = dict(id=app_id, job=j, student=s, created=start, message=random.choice(MESSAGES), status='pending',
                 feedback=None, reviewed=None, viewed=None, stage=None, stage_at=None, invited=None, done=None)
        age = (NOW - start).days
        old_job = j['status'] == 'closed' or (NOW - j['created']).days > 30
        r = random.random()
        if old_job and r < 0.55:
            a['status'] = 'accepted'
        elif old_job and r < 0.85 or (not old_job and r < 0.15 and age > 3):
            a['status'] = 'rejected'
        elif j['status'] == 'closed':
            a['status'] = 'rejected'
        elif random.random() < 0.12:
            a['status'] = 'cancelled'
        if a['status'] in ('accepted', 'rejected'):
            a['viewed'] = start + timedelta(hours=random.uniform(1, 30))
            a['reviewed'] = a['viewed'] + timedelta(hours=random.uniform(2, 70))
            a['feedback'] = random.choice(ACCEPT_NOTES if a['status'] == 'accepted' else REJECT_NOTES)
            if a['status'] == 'accepted' and random.random() < 0.6:
                a['stage'], a['stage_at'] = 'interviewed', a['viewed'] + timedelta(hours=random.uniform(1, 20))
                a['invited'] = a['viewed'] + timedelta(hours=0.5)
        elif a['status'] == 'pending':
            r = random.random()
            if r < 0.7:
                a['viewed'] = start + timedelta(hours=random.uniform(1, 30))
                if a['viewed'] > NOW:
                    a['viewed'] = None
            if a['viewed'] and r < 0.5:
                a['stage'] = 'reviewed' if r < 0.3 else 'interviewed'
                a['stage_at'] = min(NOW - timedelta(hours=1), a['viewed'] + timedelta(hours=random.uniform(1, 24)))
                if a['stage'] == 'interviewed':
                    a['invited'] = a['viewed'] + timedelta(minutes=30)
        applications.append(a)
        app_id += 1

# không nhận quá số lượng cần tuyển
for j in jobs:
    acc = [a for a in applications if a['job'] is j and a['status'] == 'accepted']
    for a in acc[j['slots']:]:
        a['status'], a['feedback'] = 'rejected', 'Vị trí đã đủ người, hẹn bạn dịp khác.'

# ---------------------------------------------------------------- lần làm việc và đánh giá

GOOD_TO_STUDENT = ['Bạn làm việc chăm chỉ, đúng giờ, khách khen nhiều.', 'Nhanh nhẹn, học việc nhanh, sẽ mời bạn làm tiếp.',
                   'Thái độ tốt, hòa đồng với mọi người trong ca.', 'Làm đúng quy trình, cẩn thận với hàng hóa.']
OK_TO_STUDENT = ['Làm được việc nhưng đôi lúc còn đi trễ vài phút.', 'Cần chủ động hơn khi quán đông khách.']
GOOD_TO_EMPLOYER = ['Quản lý thân thiện, trả lương đúng hẹn, công việc đúng như mô tả.', 'Môi trường vui vẻ, được hướng dẫn kỹ.',
                    'Ca làm linh hoạt theo lịch học, rất phù hợp cho sinh viên.', 'Lương trả đủ và đúng ngày, sẽ quay lại làm tiếp.']
OK_TO_EMPLOYER = ['Công việc ổn nhưng ca cuối tuần hơi đông, cần thêm người.', 'Lương ổn, nhưng thường phải về trễ hơn giờ hẹn.']
BAD_TO_STUDENT = 'Bạn nghỉ 2 buổi không báo trước làm cửa hàng thiếu người, cần nghiêm túc hơn với công việc.'
REPLIES_EMPLOYER = ['Cảm ơn bạn đã đồng hành cùng quán, hẹn gặp lại bạn mùa sau!', 'Cảm ơn góp ý, quán sẽ bổ sung thêm người vào cuối tuần.']

works, reviews = [], []
work_id, review_id = 1001, 1001
accepted = sorted([a for a in applications if a['status'] == 'accepted'], key=lambda a: a['reviewed'])
for n, a in enumerate(accepted):
    since = a['reviewed']
    age = (NOW - since).days
    w = dict(id=work_id, app=a, since=since, employer_done=None, student_done=None, disputed=None, note=None)
    work_id += 1
    works.append(w)
    if age < 12:
        continue  # mới nhận, chưa làm xong
    w['employer_done'] = since + timedelta(days=random.uniform(5, min(age - 1, 25)))
    if n == 3:  # một đánh giá thấp của nhà tuyển dụng (chức năng tranh chấp đã bỏ, chỉ còn đánh giá)
        reviews.append(dict(id=review_id, dir='to_student', w=w, rating=2, c1=2, c2=2, comment=BAD_TO_STUDENT,
                            created=w['employer_done'] + timedelta(hours=2), report=None, reply=None))
        review_id += 1
        continue
    done = w['employer_done']
    # nhà tuyển dụng đánh giá sinh viên (đa số). Đánh giá một chiều: không tạo đánh giá của sinh viên về
    # nhà tuyển dụng, nhưng vẫn rút số ngẫu nhiên như trước để các dữ liệu khác không đổi
    if random.random() < 0.85:
        r = random.choices([5, 4, 3], weights=[55, 35, 10])[0]
        reviews.append(dict(id=review_id, dir='to_student', w=w, rating=r, c1=min(5, r + random.choice([0, 0, -1])),
                            c2=r, comment=random.choice(GOOD_TO_STUDENT if r >= 4 else OK_TO_STUDENT),
                            created=done + timedelta(hours=random.uniform(1, 48)), report=None, reply=None))
        review_id += 1
    if random.random() < 0.8:
        r = random.choices([5, 4, 3, 2], weights=[45, 35, 15, 5])[0]
        random.choice([0, 1])
        if r > 2:
            random.choice(GOOD_TO_EMPLOYER if r >= 4 else OK_TO_EMPLOYER)
        random.uniform(0.5, 6)
        if r >= 4:
            random.random() < 0.4 and random.choice(REPLIES_EMPLOYER)
        review_id += 1
# một đánh giá về sinh viên bị báo cáo (chờ quản trị viên)
target = next((r for r in reviews if r['dir'] == 'to_student' and r['rating'] == 3), None)
if target:
    target['rating'], target['c1'], target['c2'] = 1, 1, 2
    target['comment'] = 'Thái độ không tốt với khách, cãi lại quản lý trước mặt khách hàng, không nên tuyển.'
    target['report'] = 'Đánh giá không đúng sự thật: em không hề cãi quản lý, buổi đó quản lý tự ý đổi ca của em mà không báo trước.'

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


# ---------------------------------------------------------------- xuất SQL phần 1: tài khoản

out = ['-- Dữ liệu mẫu phần 1: tài khoản và hồ sơ (sinh bởi tao_du_lieu_mau.py). Chạy xong khởi động lại identity-service.',
       '\\connect viecsv_identity', "SET client_encoding TO 'UTF8';", 'BEGIN;', 'CREATE EXTENSION IF NOT EXISTS pgcrypto;',
       f"CREATE TEMP TABLE mau_mk AS SELECT crypt({q(PASSWORD)}, gen_salt('bf', 10)) AS h;"]
for s in students:
    out.append('INSERT INTO identity.users (id, email, password_hash, role, status, email_verified_at, created_at, updated_at, default_avatar) '
               f"SELECT {s['id']}, {q(s['email'])}, h, 'student', 'active', {q(s['created'])}, {q(s['created'])}, {q(s['created'])}, {s['avatar']} FROM mau_mk;")
    out.append('INSERT INTO identity.student_profiles (user_id, full_name, phone, date_of_birth, gender, school, major, study_year, city, bio, created_at, updated_at, searchable) VALUES '
               + row(s['id'], s['name'], s['phone'], s['dob'], s['gender'], s['school'], s['major'], s['year'], s['city'], s['bio'],
                     s['created'], s['created'], True) + ';')
    for sk in s['skills']:
        out.append(f"INSERT INTO identity.skills (name) SELECT {q(sk)} WHERE NOT EXISTS (SELECT 1 FROM identity.skills WHERE lower(name) = lower({q(sk)}));")
        out.append(f"INSERT INTO identity.student_skills (student_id, skill_id) SELECT {s['id']}, id FROM identity.skills WHERE lower(name) = lower({q(sk)}) LIMIT 1;")
for c in companies:
    out.append('INSERT INTO identity.users (id, email, password_hash, role, status, email_verified_at, created_at, updated_at, default_avatar) '
               f"SELECT {c['id']}, {q(c['email'])}, h, 'employer', 'active', {q(c['created'])}, {q(c['created'])}, {q(c['created'])}, {c['avatar']} FROM mau_mk;")
    verified = c['created'] + timedelta(hours=random.uniform(2, 30))
    out.append('INSERT INTO identity.companies (user_id, company_name, tax_code, industry, company_size, contact_name, phone, address, city, description, verification_status, verified_at, verified_by, created_at, updated_at, contact_email) VALUES '
               + row(c['id'], c['name'], c['tax'], c['industry'], c['size'], c['contact'], c['phone'], c['address'], c['city'], c['desc'],
                     'verified', verified, ADMIN, c['created'], verified, c['email']) + ';')
out.append("SELECT setval(pg_get_serial_sequence('identity.users', 'id'), (SELECT max(id) FROM identity.users));")
out.append('COMMIT;')
open(os.path.join(HERE, 'mau_1_tai_khoan.sql'), 'w', encoding='utf-8', newline='\n').write('\n'.join(out) + '\n')

# ---------------------------------------------------------------- xuất SQL phần 2: dữ liệu nghiệp vụ

dau = ['-- Dữ liệu mẫu phần 2: tin, đơn ứng tuyển, đánh giá, thanh toán, báo xấu, góp ý, tin nhắn (sinh bởi tao_du_lieu_mau.py).',
       '-- Chạy sau khi các dịch vụ đã có bản sao tài khoản mẫu (khởi động lại identity-service sau phần 1).']
# Ngày đăng ký của bản sao (thống kê người dùng mới đọc bảng này)
out = [dat_ngay_tao('student_profiles', students), dat_ngay_tao('companies', companies)]
cat_id = lambda name: f"(SELECT id FROM recruitment.categories WHERE name = {q(name)})"
for j in jobs:
    out.append('INSERT INTO recruitment.jobs (id, company_id, category_id, title, description, requirements, benefits, city, address, '
               'salary_min, salary_max, salary_unit, slots, deadline, status, reject_reason, reviewed_by, reviewed_at, created_at, updated_at, '
               'latitude, longitude, employment_type, tier, free_post, paid_at, cv_required, view_count) VALUES ('
               + ', '.join([str(j['id']), str(j['company']), cat_id(j['cat']), q(j['title']), q(j['desc']), q(j['req']), q(j['ben']),
                            q(j['city']), q(j['address']), str(j['smin']), str(j['smax']), q(j['unit']) + '::recruitment.salary_unit',
                            str(j['slots']), q(str(j['deadline'])), q(j['status']) + '::recruitment.job_status',
                            q('Tin chưa ghi rõ mức lương thử việc và địa điểm làm việc cụ thể, vui lòng bổ sung.') if j['status'] == 'rejected' else 'NULL',
                            str(ADMIN) if j['reviewed'] else 'NULL', q(j['reviewed']), q(j['created']), q(j['reviewed'] or j['created']),
                            str(j['lat']), str(j['lng']), q(j['kind']) + '::recruitment.employment_type', q(j['tier']) + '::recruitment.job_tier',
                            q(j['free']), q(j['paid']), q(j['cv']), str(j['views'])]) + ');')
    for sh in j['shifts']:
        out.append(f"INSERT INTO recruitment.job_shifts (job_id, shift) VALUES ({j['id']}, '{sh}');")
out.append("SELECT setval(pg_get_serial_sequence('recruitment.jobs', 'id'), (SELECT max(id) FROM recruitment.jobs));")

# thanh toán phí đăng tin (đã thanh toán)
order = 9026100000
for j in jobs:
    if j['paid']:
        c = next(c for c in companies if c['id'] == j['company'])
        out.append('INSERT INTO payment.payments (job_id, company_id, tier, amount, order_code, status, description, expires_at, paid_at, created_at, job_title, company_name) VALUES '
                   + row(j['id'], j['company'], j['tier'], PRICE[j['tier']], order, 'paid', f'VSV{order}', j['reviewed'] + timedelta(minutes=15),
                         j['paid'], j['reviewed'] + timedelta(minutes=2), j['title'], c['name']) + ';')
        order += 1

for a in applications:
    out.append('INSERT INTO recruitment.applications (id, job_id, student_id, message, status, feedback, reviewed_at, created_at, updated_at, '
               'viewed_at, stage, stage_at, interview_invited_at) VALUES ('
               + ', '.join([str(a['id']), str(a['job']['id']), str(a['student']['id']), q(a['message']),
                            q(a['status']) + '::recruitment.application_status', q(a['feedback']), q(a['reviewed']), q(a['created']),
                            q(a['reviewed'] or a['stage_at'] or a['created']), q(a['viewed']), q(a['stage']), q(a['stage_at']),
                            q(a['invited'])]) + ');')
out.append("SELECT setval(pg_get_serial_sequence('recruitment.applications', 'id'), (SELECT max(id) FROM recruitment.applications));")

for w in works:
    a = w['app']
    out.append('INSERT INTO review.works (id, kind, source_id, company_id, student_id, context, since, employer_done_at, created_at, '
               'student_done_at, disputed_at, dispute_note) VALUES '
               + row(w['id'], 'application', a['id'], a['job']['company'], a['student']['id'], a['job']['title'], w['since'],
                     w['employer_done'], w['since'], w['student_done'], w['disputed'], w['note']) + ';')
    if w['employer_done']:
        out.append(f"UPDATE recruitment.applications SET employer_done_at = {q(w['employer_done'])} WHERE id = {a['id']};")
out.append("SELECT setval(pg_get_serial_sequence('review.works', 'id'), (SELECT max(id) FROM review.works));")
for r in reviews:
    a = r['w']['app']
    out.append('INSERT INTO review.reviews (id, direction, company_id, student_id, application_id, rating, comment, created_at, '
               'report_reason, reported_at, work_id, criterion1, criterion2, reply, replied_at) VALUES '
               + row(r['id'], r['dir'], a['job']['company'], a['student']['id'], a['id'], r['rating'], r['comment'], r['created'],
                     r['report'], r['created'] + timedelta(days=2) if r['report'] else None, r['w']['id'], r['c1'], r['c2'],
                     r['reply'], r['created'] + timedelta(days=1) if r['reply'] else None) + ';')
out.append("SELECT setval(pg_get_serial_sequence('review.reviews', 'id'), (SELECT max(id) FROM review.reviews));")

# hành vi của sinh viên: xem tin, lưu tin, ca muốn làm (dùng cho gợi ý việc làm)
for s in students:
    seen = [j for j in open_jobs if j['city'] == s['city'] and j['status'] == 'approved']
    for j in random.sample(seen, k=min(len(seen), random.randint(3, 8))):
        first = max(j['created'], s['created']) + timedelta(hours=random.uniform(1, 200))
        if first < NOW:
            out.append('INSERT INTO recruitment.job_interactions (student_id, job_id, kind, times, first_at, last_at) VALUES '
                       + row(s['id'], j['id'], 'view', random.randint(1, 4), first, min(NOW, first + timedelta(days=random.uniform(0, 5)))) + ';')
    for j in random.sample(seen, k=min(len(seen), random.randint(0, 3))):
        out.append('INSERT INTO recruitment.saved_jobs (student_id, job_id, created_at) VALUES '
                   + row(s['id'], j['id'], max(j['created'], s['created']) + timedelta(hours=random.uniform(1, 100))) + ' ON CONFLICT DO NOTHING;')
    out.append('INSERT INTO recruitment.job_preferences (student_id, shifts, updated_at) VALUES '
               + row(s['id'], ','.join(s['shifts']), s['created']) + ' ON CONFLICT (student_id) DO UPDATE SET shifts = excluded.shifts;')

# nhà tuyển dụng xem hồ sơ và mời ứng tuyển qua mục Tìm ứng viên
for cid, sid, job_title, days in [(1101, 1003, 'Nhân viên pha chế ca sáng', 4), (1107, 1002, 'Cộng tác viên viết nội dung fanpage', 3),
                                  (1109, 1025, 'Lễ tân bán thời gian', 2), (1103, 1007, None, 1), (1110, 1004, None, 5)]:
    t = ts(days)
    out.append('INSERT INTO recruitment.candidate_views (company_id, student_id, first_at, viewed_at) VALUES ' + row(cid, sid, t, t) + ' ON CONFLICT DO NOTHING;')
    if job_title:
        jid = next(j['id'] for j in jobs if j['title'] == job_title)
        out.append('INSERT INTO recruitment.candidate_invites (company_id, student_id, job_id, created_at) VALUES '
                   + row(cid, sid, jid, t + timedelta(minutes=10)) + ' ON CONFLICT DO NOTHING;')

# báo xấu tin, góp ý của nhà tuyển dụng
report_job = next(j for j in jobs if j['title'] == 'Nhân viên giao hàng xe máy nội thành')
for sid, reason, status in [(1002, 'Khi gọi điện, người tuyển dụng yêu cầu đặt cọc 500.000 đ tiền đồng phục trước khi đi làm.', 'pending'),
                            (1006, 'Mức lương thực tế thấp hơn trong tin, chỉ 15.000 đ một giờ.', 'pending')]:
    out.append('INSERT INTO moderation.job_reports (job_id, reporter_id, reason, status, created_at) VALUES '
               + row(report_job['id'], sid, reason, status, ts(random.uniform(1, 4))) + ';')
dismiss_job = next(j for j in jobs if j['title'] == 'Nhân viên pha chế ca sáng')
out.append('INSERT INTO moderation.job_reports (job_id, reporter_id, reason, status, admin_note, handled_by, handled_at, created_at) VALUES '
           + row(dismiss_job['id'], 1010, 'Tin đăng trùng với một tin khác của quán.', 'dismissed',
                 'Hai tin tuyển hai vị trí ở hai chi nhánh khác nhau, không vi phạm.', ADMIN, ts(6), ts(8)) + ';')
for cid, kind, name, content, status, note in [
    (1102, 'category', 'Trông trẻ, giữ trẻ theo giờ', 'Nhiều phụ huynh ở trung tâm hỏi tìm sinh viên trông trẻ buổi tối, nên có ngành nghề riêng.', 'pending', None),
    (1109, 'city', 'Hội An', 'Khách sạn có chi nhánh ở Hội An, muốn đăng tin tuyển ở đó.', 'pending', None),
    (1104, 'other', None, 'Mong hệ thống cho phép đăng một tin tuyển nhiều địa điểm cùng lúc.', 'declined', 'Cảm ơn góp ý, hiện mỗi tin một địa điểm để sinh viên tìm việc gần chính xác hơn.'),
]:
    out.append('INSERT INTO moderation.feedbacks (company_id, kind, suggested_name, content, status, admin_note, handled_by, handled_at, created_at) VALUES '
               + row(cid, kind, name, content, status, note, ADMIN if note else None, ts(2) if note else None, ts(random.uniform(3, 10))) + ';')

# tin nhắn: một số đơn ứng tuyển có trao đổi
CHATS = [
    ['Chào anh chị, em vừa nộp hồ sơ, không biết quán còn tuyển ca tối không ạ?', 'Chào bạn, quán vẫn tuyển nhé. Bạn rảnh tối thứ mấy?',
     'Dạ em rảnh tối thứ Ba, Năm, Bảy ạ.', 'Ok bạn, mình sẽ xếp lịch và báo lại bạn trong hôm nay.'],
    ['Chào bạn, mình đã xem hồ sơ. Bạn qua phỏng vấn lúc 9 giờ sáng thứ Tư được không?', 'Dạ được ạ, em cảm ơn anh chị.',
     'Nhớ mang theo CCCD nhé.'],
    ['Dạ cho em hỏi lương được trả theo tuần hay theo tháng ạ?', 'Lương trả theo tuần vào mỗi thứ Hai bạn nhé.', 'Dạ em cảm ơn ạ.'],
]
conv_apps = [a for a in applications if a['status'] in ('accepted', 'pending') and a['viewed']][:12]
seen_pairs = set()
for n, a in enumerate(conv_apps):
    pair = (a['student']['id'], a['job']['company'])
    if pair in seen_pairs:
        continue
    seen_pairs.add(pair)
    lines = CHATS[n % len(CHATS)]
    t0 = a['viewed'] + timedelta(minutes=20)
    out.append('INSERT INTO chat.conversations (student_id, company_id, topic, student_last_read_id, company_last_read_id, last_message_at, created_at) VALUES '
               + row(pair[0], pair[1], 'Ứng tuyển: ' + a['job']['title'], 0, 0, None, t0) + ';')
    conv = f"(SELECT id FROM chat.conversations WHERE student_id = {pair[0]} AND company_id = {pair[1]})"
    student_first = lines[0].startswith('Chào anh chị') or lines[0].startswith('Dạ')
    for k, text in enumerate(lines):
        sender = pair[0] if (k % 2 == 0) == student_first else pair[1]
        out.append(f"INSERT INTO chat.messages (conversation_id, sender_id, content, created_at) VALUES ({conv}, {sender}, {q(text)}, {q(t0 + timedelta(minutes=7 * k))});")
    out.append(f"UPDATE chat.conversations SET last_message_at = (SELECT max(created_at) FROM chat.messages WHERE conversation_id = {conv}), "
               f"student_last_read_id = (SELECT max(id) FROM chat.messages WHERE conversation_id = {conv}), "
               f"company_last_read_id = (SELECT max(id) FROM chat.messages WHERE conversation_id = {conv}) WHERE id = {conv};")

# tài khoản mẫu không nhận email (địa chỉ @viecsv.test không có thật)
for uid in [s['id'] for s in students] + [c['id'] for c in companies]:
    out.append(f'INSERT INTO notification.email_settings (user_id, enabled, updated_at) VALUES ({uid}, FALSE, now()) '
               'ON CONFLICT (user_id) DO UPDATE SET enabled = FALSE;')
open(os.path.join(HERE, 'mau_2_du_lieu.sql'), 'w', encoding='utf-8', newline='\n').write('\n'.join(dau + theo_database(out)) + '\n')

# danh sách tài khoản (để in ra cho người dùng) và sinh viên cần tạo CV
with open(os.path.join(HERE, 'mau_tai_khoan.tsv'), 'w', encoding='utf-8', newline='\n') as f:
    for s in students:
        f.write('\t'.join(['student', str(s['id']), s['email'], s['name'], s['city'], s['major'], 'cv' if s['cv'] else '']) + '\n')
    for c in companies:
        f.write('\t'.join(['employer', str(c['id']), c['email'], c['name'], c['city'], c['industry'], '']) + '\n')

print('sinh viên', len(students), '· nhà tuyển dụng', len(companies), '· tin', len(jobs), '· đơn', len(applications),
      '· được nhận', sum(a['status'] == 'accepted' for a in applications), '· lần làm việc', len(works), '· đánh giá', len(reviews))
