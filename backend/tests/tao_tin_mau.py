"""Tạo một số tin tuyển dụng bằng các tài khoản nhà tuyển dụng đã có, rồi duyệt bằng tài khoản quản trị viên."""
import sys

from kiem_thu_doc import call, token

VUA_SU_KIEN, KHO_SHOPPE, ADMIN = 15, 38, 18
HCM, HN, DN = 'TP. Hồ Chí Minh', 'Hà Nội', 'Đà Nẵng'

categories = {c['name']: c['id'] for c in call('GET', '/api/categories')[1]}


def job(company, title, category, city, address, lat, lng, smin, smax, unit, kind, shifts, slots, deadline,
        description, requirements, benefits):
    return company, {
        'title': title, 'categoryId': categories[category], 'city': city, 'address': address,
        'latitude': lat, 'longitude': lng, 'salaryMin': smin, 'salaryMax': smax, 'salaryUnit': unit,
        'employmentType': kind, 'shifts': shifts, 'slots': slots, 'deadline': deadline,
        'description': description, 'requirements': '\n'.join(requirements), 'benefits': '\n'.join(benefits),
    }


JOBS = [
    job(VUA_SU_KIEN, 'Nhân viên phục vụ tiệc cưới cuối tuần', 'Phục vụ, F&B', HCM,
        '12 Hoàng Văn Thụ, Phường 9, Phú Nhuận', 10.7996, 106.6748, 150000, 200000, 'shift', 'part_time',
        ['afternoon', 'evening'], 8, '2026-11-15',
        'Phục vụ bàn tiệc cưới tại trung tâm hội nghị: dọn bàn, lên món, tiếp nước, thu dọn sau tiệc. Mỗi ca khoảng 5 tiếng.',
        ['Rảnh ít nhất 2 buổi cuối tuần', 'Nhanh nhẹn, lịch sự với khách', 'Không cần kinh nghiệm, được hướng dẫn trước ca đầu'],
        ['Nhận lương ngay sau mỗi ca', 'Bao một bữa ăn', 'Có đồng phục']),
    job(VUA_SU_KIEN, 'Cộng tác viên hỗ trợ hội chợ ẩm thực', 'Sự kiện', HCM,
        '2 Lê Duẩn, Bến Nghé, Quận 1', 10.7870, 106.7050, 25000, 30000, 'hour', 'seasonal',
        ['morning', 'afternoon', 'evening'], 15, '2026-10-25',
        'Hỗ trợ ban tổ chức hội chợ ẩm thực kéo dài 4 ngày (29/10 đến 01/11): hướng dẫn khách, kiểm vé, sắp xếp gian hàng.',
        ['Làm được ít nhất 2 trong 4 ngày hội chợ', 'Giao tiếp tốt, chịu được đông người', 'Ưu tiên bạn từng tham gia câu lạc bộ, đội nhóm'],
        ['Trả lương theo giờ, thanh toán khi kết thúc hội chợ', 'Phiếu ăn mỗi ngày', 'Giấy chứng nhận cộng tác viên']),
    job(VUA_SU_KIEN, 'PG / PB giới thiệu sản phẩm tại siêu thị', 'Bán hàng', HCM,
        '968 Ba Tháng Hai, Phường 15, Quận 11', 10.7620, 106.6560, 30000, 40000, 'hour', 'part_time',
        ['afternoon', 'evening'], 6, '2026-11-10',
        'Đứng quầy giới thiệu, mời khách dùng thử sản phẩm nước giải khát tại siêu thị. Ghi lại số lượng bán mỗi ca.',
        ['Rảnh ít nhất 3 buổi chiều hoặc tối mỗi tuần', 'Ngoại hình sáng, nói chuyện tự tin', 'Đúng giờ'],
        ['Thưởng theo doanh số', 'Được đào tạo kỹ năng bán hàng', 'Lịch làm linh hoạt theo lịch học']),
    job(VUA_SU_KIEN, 'Cộng tác viên viết bài và chụp ảnh sự kiện', 'Văn phòng, nội dung', HCM,
        '206 Võ Văn Ngân, Bình Thọ, Thủ Đức', 10.8506, 106.7600, 150000, 250000, 'shift', 'part_time',
        ['morning', 'evening'], 2, '2026-11-20',
        'Chụp ảnh, quay clip ngắn và viết bài tường thuật các sự kiện công ty tổ chức, đăng lên fanpage.',
        ['Viết tốt, có máy ảnh hoặc điện thoại chụp đẹp', 'Biết chỉnh ảnh cơ bản', 'Gửi kèm 2 bài viết hoặc album ảnh đã làm'],
        ['Trả theo từng sự kiện', 'Được đứng tên tác giả', 'Làm việc cùng đội truyền thông']),
    job(VUA_SU_KIEN, 'Nhân viên dựng và tháo dỡ sân khấu', 'Sự kiện', DN,
        '38 Bạch Đằng, Hải Châu', 16.0718, 108.2240, 28000, 35000, 'hour', 'seasonal',
        ['evening', 'night'], 10, '2026-11-05',
        'Dựng sân khấu, lắp ghế, treo băng rôn cho lễ hội âm nhạc cuối tuần và tháo dỡ sau chương trình.',
        ['Sức khỏe tốt, mang vác được', 'Làm được ca đêm', 'Tuân thủ quy định an toàn'],
        ['Phụ cấp ca đêm', 'Bao ăn nhẹ và nước uống', 'Xe đưa về sau ca đêm']),
    job(VUA_SU_KIEN, 'Lễ tân sự kiện hội nghị khách hàng', 'Sự kiện', HN,
        '57 Trần Duy Hưng, Trung Hòa, Cầu Giấy', 21.0090, 105.7990, 200000, 300000, 'shift', 'seasonal',
        ['morning', 'afternoon'], 5, '2026-10-30',
        'Đón khách, phát thẻ, hướng dẫn chỗ ngồi tại hội nghị khách hàng diễn ra trong 2 ngày đầu tháng 11.',
        ['Giao tiếp lịch sự, phát âm rõ', 'Có áo dài hoặc trang phục công sở', 'Ưu tiên biết tiếng Anh giao tiếp'],
        ['Thanh toán ngay sau sự kiện', 'Bao ăn trưa', 'Cơ hội được gọi lại cho các sự kiện sau']),
    job(KHO_SHOPPE, 'Nhân viên đóng gói hàng ca tối', 'Kho vận', HCM,
        '45 Dương Quảng Hàm, Phường 5, Gò Vấp', 10.8290, 106.6880, 24000, 28000, 'hour', 'part_time',
        ['evening'], 12, '2026-11-30',
        'Nhận đơn từ hệ thống, lấy hàng trên kệ, kiểm tra và đóng gói theo quy cách. Ca tối từ 18 giờ đến 22 giờ.',
        ['Rảnh ít nhất 4 buổi tối mỗi tuần', 'Cẩn thận, làm đúng quy trình', 'Không cần kinh nghiệm'],
        ['Thưởng năng suất theo số đơn', 'Tăng lương sau 2 tháng', 'Có chỗ gửi xe miễn phí']),
    job(KHO_SHOPPE, 'Nhân viên phân loại hàng mùa sale 11.11', 'Kho vận', HCM,
        '45 Dương Quảng Hàm, Phường 5, Gò Vấp', 10.8290, 106.6880, 26000, 32000, 'hour', 'seasonal',
        ['morning', 'afternoon', 'night'], 30, '2026-11-08',
        'Phân loại kiện hàng theo tuyến giao trong đợt cao điểm 11.11 (từ 09/11 đến 16/11). Có ca sáng, ca chiều và ca đêm.',
        ['Làm được ít nhất 5 ca trong đợt cao điểm', 'Đứng làm việc được nhiều giờ', 'Đi làm đúng giờ'],
        ['Phụ cấp ca đêm 20%', 'Thưởng chuyên cần cuối đợt', 'Bao một bữa ăn mỗi ca']),
    job(KHO_SHOPPE, 'Nhân viên chăm sóc khách hàng qua chat', 'Văn phòng, nội dung', HCM,
        '45 Dương Quảng Hàm, Phường 5, Gò Vấp', 10.8290, 106.6880, 3500000, 4500000, 'month', 'part_time',
        ['morning', 'afternoon'], 3, '2026-11-25',
        'Trả lời tin nhắn khách hỏi về đơn hàng, đổi trả, phí vận chuyển. Ghi nhận khiếu nại và chuyển cho bộ phận xử lý.',
        ['Rảnh ít nhất 5 buổi sáng hoặc chiều mỗi tuần', 'Gõ phím nhanh, viết đúng chính tả', 'Kiên nhẫn, lịch sự'],
        ['Lương cố định theo tháng', 'Làm trong văn phòng máy lạnh', 'Được đào tạo nghiệp vụ']),
    job(KHO_SHOPPE, 'Trợ lý livestream bán hàng', 'Bán hàng', HCM,
        '45 Dương Quảng Hàm, Phường 5, Gò Vấp', 10.8290, 106.6880, 35000, 45000, 'hour', 'part_time',
        ['evening', 'night'], 4, '2026-11-18',
        'Hỗ trợ người dẫn livestream: chuẩn bị sản phẩm, ghim giỏ hàng, trả lời bình luận, chốt đơn trong buổi phát.',
        ['Rảnh ít nhất 3 buổi tối mỗi tuần', 'Quen dùng mạng xã hội, phản ứng nhanh', 'Ưu tiên sinh viên ngành marketing, thương mại điện tử'],
        ['Thưởng theo doanh thu buổi livestream', 'Học kỹ năng bán hàng trực tuyến', 'Môi trường trẻ']),
    job(KHO_SHOPPE, 'Nhân viên kiểm kho cuối tháng', 'Kho vận', HN,
        '120 Nguyễn Văn Cừ, Bồ Đề, Long Biên', 21.0440, 105.8720, 180000, 220000, 'shift', 'seasonal',
        ['morning', 'afternoon'], 8, '2026-10-28',
        'Đếm và đối chiếu số lượng hàng tồn với sổ sách trong 3 ngày kiểm kê cuối tháng tại kho Long Biên.',
        ['Làm đủ cả 3 ngày kiểm kê', 'Cẩn thận với con số', 'Biết dùng Excel cơ bản là lợi thế'],
        ['Thanh toán ngay sau đợt kiểm kê', 'Bao ăn trưa', 'Ưu tiên gọi lại các tháng sau']),
    job(KHO_SHOPPE, 'Nhân viên bán hàng tại điểm nhận hàng', 'Bán hàng', DN,
        '254 Nguyễn Văn Linh, Thạc Gián, Thanh Khê', 16.0600, 108.2100, 22000, 27000, 'hour', 'part_time',
        ['morning', 'afternoon', 'evening'], 4, '2026-11-22',
        'Giao hàng cho khách tới nhận tại điểm, thu tiền, tư vấn sản phẩm đi kèm và sắp xếp kệ hàng.',
        ['Rảnh ít nhất 3 buổi mỗi tuần', 'Trung thực, tính tiền chính xác', 'Thân thiện với khách'],
        ['Lịch làm xếp theo thời khóa biểu', 'Giảm giá khi mua hàng', 'Thưởng lễ, Tết']),
]

admin = token(ADMIN, 'admin')
created = 0
for company, body in JOBS:
    status, v = call('POST', '/api/employer/jobs', token(company, 'employer'), body)
    if status != 201:
        print('LỖI đăng tin "%s": %s %s' % (body['title'], status, v))
        continue
    status2, v2 = call('POST', '/api/admin/jobs/%d/approve' % v['id'], admin)
    print('%s #%d %-48s | %s | %s' % ('OK ' if status2 == 200 else 'CHƯA DUYỆT', v['id'], body['title'][:48],
                                      v['companyName'], body['city']))
    created += status2 == 200

print('\nĐã đăng và duyệt %d / %d tin. Tổng số tin đang tuyển: %d' % (created, len(JOBS), len(call('GET', '/api/jobs?limit=100')[1])))
sys.exit(0 if created == len(JOBS) else 1)
