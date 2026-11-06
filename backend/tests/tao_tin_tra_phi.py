"""Tạo tin mẫu loại "nổi bật" và "tuyển gấp" bằng các tài khoản nhà tuyển dụng đã có, rồi duyệt.

Sau khi duyệt, các tin này ở trạng thái "chờ thanh toán". Đây là dữ liệu mẫu nên không chuyển khoản thật;
dòng cuối script in ra câu SQL đánh dấu đã thanh toán để tin hiển thị (không tạo giao dịch, không tính doanh thu).
"""
import sys

from kiem_thu_doc import call, token

VUA_SU_KIEN, KHO_SHOPPE, ADMIN = 15, 38, 18
HCM, HN, DN = 'TP. Hồ Chí Minh', 'Hà Nội', 'Đà Nẵng'

categories = {c['name']: c['id'] for c in call('GET', '/api/categories')[1]}


def job(tier, company, title, category, city, address, lat, lng, smin, smax, unit, kind, shifts, slots, deadline,
        description, requirements, benefits):
    return company, {
        'title': title, 'categoryId': categories[category], 'city': city, 'address': address,
        'latitude': lat, 'longitude': lng, 'salaryMin': smin, 'salaryMax': smax, 'salaryUnit': unit,
        'employmentType': kind, 'tier': tier, 'shifts': shifts, 'slots': slots, 'deadline': deadline,
        'description': description, 'requirements': '\n'.join(requirements), 'benefits': '\n'.join(benefits),
    }


JOBS = [
    # ---------------- tin nổi bật
    job('featured', VUA_SU_KIEN, 'Nhân viên pha chế quầy nước sự kiện', 'Phục vụ, F&B', HCM,
        '135 Nam Kỳ Khởi Nghĩa, Bến Thành, Quận 1', 10.7772, 106.6953, 28000, 35000, 'hour', 'part_time',
        ['afternoon', 'evening'], 4, '2026-11-28',
        'Pha các món nước cơ bản (trà trái cây, cà phê, soda) tại quầy nước lưu động của các sự kiện công ty tổ chức.',
        ['Rảnh ít nhất 3 buổi chiều hoặc tối mỗi tuần', 'Sạch sẽ, gọn gàng', 'Chưa biết pha chế sẽ được dạy công thức'],
        ['Học pha chế miễn phí', 'Thưởng thêm khi sự kiện đông khách', 'Bao nước uống trong ca']),
    job('featured', VUA_SU_KIEN, 'Trợ giảng lớp kỹ năng mềm cuối tuần', 'Gia sư, trợ giảng', HCM,
        '280 An Dương Vương, Phường 4, Quận 5', 10.7612, 106.6822, 180000, 220000, 'shift', 'part_time',
        ['morning', 'afternoon'], 3, '2026-12-05',
        'Hỗ trợ giảng viên trong lớp kỹ năng thuyết trình cho học sinh cấp 3: điểm danh, chia nhóm, hướng dẫn hoạt động.',
        ['Rảnh sáng hoặc chiều thứ Bảy, Chủ nhật', 'Nói rõ ràng, hòa đồng với học sinh', 'Ưu tiên sinh viên sư phạm, truyền thông'],
        ['Được dự lớp kỹ năng miễn phí', 'Giấy xác nhận trợ giảng', 'Lương trả theo từng buổi']),
    job('featured', VUA_SU_KIEN, 'Nhân viên bán vé và soát vé đêm nhạc', 'Sự kiện', HN,
        '1 Tràng Tiền, Hoàn Kiếm', 21.0245, 105.8573, 30000, 38000, 'hour', 'seasonal',
        ['evening', 'night'], 12, '2026-11-18',
        'Bán vé tại quầy, soát vé ở cổng và hướng dẫn khán giả vào đúng khu vực trong 3 đêm nhạc cuối tháng 11.',
        ['Làm đủ ít nhất 2 trong 3 đêm', 'Tính tiền chính xác', 'Bình tĩnh khi đông khách'],
        ['Phụ cấp làm sau 22 giờ', 'Được xem chương trình khi hết ca', 'Bao ăn tối']),
    job('featured', KHO_SHOPPE, 'Nhân viên chụp ảnh sản phẩm cho gian hàng', 'Văn phòng, nội dung', HCM,
        '45 Dương Quảng Hàm, Phường 5, Gò Vấp', 10.8290, 106.6880, 32000, 40000, 'hour', 'part_time',
        ['morning', 'afternoon'], 2, '2026-12-10',
        'Chụp ảnh sản phẩm trên nền trắng theo mẫu có sẵn, chỉnh sáng, cắt ảnh và đặt tên file đúng mã hàng.',
        ['Rảnh ít nhất 3 buổi mỗi tuần', 'Biết dùng máy ảnh hoặc điện thoại chụp sắc nét', 'Biết Lightroom hoặc Photoshop cơ bản'],
        ['Có phòng chụp và thiết bị sẵn', 'Lịch làm tự chọn theo tuần', 'Thưởng theo số sản phẩm hoàn thành']),
    job('featured', KHO_SHOPPE, 'Nhân viên kiểm hàng đổi trả', 'Kho vận', HN,
        '89 Nguyễn Văn Cừ, Ngọc Lâm, Long Biên', 21.0440, 105.8730, 25000, 30000, 'hour', 'part_time',
        ['afternoon', 'evening'], 5, '2026-12-01',
        'Mở kiện hàng khách trả lại, kiểm tra tình trạng, chụp ảnh ghi nhận và phân loại hàng còn bán được.',
        ['Rảnh ít nhất 4 buổi chiều hoặc tối mỗi tuần', 'Cẩn thận, trung thực', 'Không cần kinh nghiệm'],
        ['Tăng lương sau 2 tháng', 'Thưởng chuyên cần hằng tháng', 'Có chỗ gửi xe miễn phí']),
    # ---------------- tin tuyển gấp
    job('urgent', VUA_SU_KIEN, 'Cần gấp 20 bạn phát quà khai trương', 'Sự kiện', HCM,
        '72 Lê Thánh Tôn, Bến Nghé, Quận 1', 10.7786, 106.7018, 32000, 40000, 'hour', 'seasonal',
        ['morning', 'afternoon'], 20, '2026-10-20',
        'Phát quà, tờ rơi và mời khách vào tham quan trong 3 ngày khai trương trung tâm thương mại (23/10 đến 25/10).',
        ['Làm đủ ít nhất 2 trong 3 ngày', 'Vui vẻ, chủ động bắt chuyện', 'Đứng làm việc được nhiều giờ'],
        ['Thanh toán ngay cuối mỗi ngày', 'Bao ăn trưa', 'Có áo đồng phục tặng lại']),
    job('urgent', VUA_SU_KIEN, 'Nhân viên phục vụ tiệc tất niên công ty', 'Phục vụ, F&B', HN,
        '8 Đỗ Đức Dục, Mễ Trì, Nam Từ Liêm', 21.0073, 105.7836, 170000, 220000, 'shift', 'seasonal',
        ['evening'], 15, '2026-10-22',
        'Phục vụ bàn tiệc cho các buổi tiệc công ty tại khách sạn: sắp bàn, lên món, tiếp nước, thu dọn.',
        ['Làm được ca tối từ 17 giờ đến 22 giờ', 'Nhanh nhẹn, lịch sự', 'Được hướng dẫn 1 buổi trước khi nhận ca'],
        ['Nhận lương sau mỗi ca', 'Bao bữa tối', 'Có xe đưa về sau 22 giờ']),
    job('urgent', VUA_SU_KIEN, 'Hoạt náo viên khu vui chơi trẻ em', 'Sự kiện', DN,
        '910A Ngô Quyền, An Hải Bắc, Sơn Trà', 16.0722, 108.2325, 30000, 36000, 'hour', 'part_time',
        ['afternoon', 'evening'], 6, '2026-10-24',
        'Tổ chức trò chơi, hướng dẫn và trông chừng các bé tại khu vui chơi trong trung tâm thương mại.',
        ['Rảnh ít nhất 3 buổi mỗi tuần, có cuối tuần', 'Yêu trẻ, kiên nhẫn', 'Ưu tiên bạn biết hát, kể chuyện'],
        ['Thưởng cuối tuần và ngày lễ', 'Được tập huấn kỹ năng chăm sóc trẻ', 'Lịch làm xếp theo thời khóa biểu']),
    job('urgent', KHO_SHOPPE, 'Tuyển gấp nhân viên bốc xếp ca đêm', 'Kho vận', HCM,
        '45 Dương Quảng Hàm, Phường 5, Gò Vấp', 10.8290, 106.6880, 35000, 42000, 'hour', 'part_time',
        ['night'], 10, '2026-10-21',
        'Bốc dỡ kiện hàng từ xe tải vào kho và xếp lên kệ theo khu vực. Ca đêm từ 22 giờ đến 2 giờ sáng.',
        ['Sức khỏe tốt, mang vác được 20 kg', 'Làm được ít nhất 3 đêm mỗi tuần', 'Tuân thủ quy định an toàn kho'],
        ['Phụ cấp ca đêm 30%', 'Bao ăn khuya', 'Nhận việc ngay trong tuần']),
    job('urgent', KHO_SHOPPE, 'Nhân viên giao hàng nội thành bằng xe máy', 'Kho vận', DN,
        '254 Nguyễn Văn Linh, Thạc Gián, Thanh Khê', 16.0600, 108.2100, 4000000, 6000000, 'month', 'part_time',
        ['morning', 'afternoon'], 8, '2026-10-26',
        'Nhận hàng tại điểm giao nhận và giao cho khách trong các quận nội thành, thu hộ tiền hàng và nộp lại cuối ca.',
        ['Có xe máy và bằng lái A1', 'Rảnh ít nhất 4 buổi mỗi tuần', 'Thuộc đường hoặc dùng tốt bản đồ trên điện thoại'],
        ['Hỗ trợ tiền xăng', 'Thưởng theo số đơn giao thành công', 'Được cấp áo mưa, thùng hàng']),
]

admin = token(ADMIN, 'admin')
ids = []
for company, body in JOBS:
    status, v = call('POST', '/api/employer/jobs', token(company, 'employer'), body)
    if status != 201:
        print('LỖI đăng tin "%s": %s %s' % (body['title'], status, v))
        continue
    status2, v2 = call('POST', '/api/admin/jobs/%d/approve' % v['id'], admin)
    ok = status2 == 200 and v2['status'] == 'awaiting_payment'
    print('%s #%d %-9s %-46s | %s | %s' % ('OK ' if ok else 'SAI', v['id'], body['tier'], body['title'][:46],
                                           v['companyName'], body['city']))
    if ok:
        ids.append(v['id'])

print('\nĐã đăng và duyệt %d / %d tin, đang chờ thanh toán. Đánh dấu đã thanh toán (dữ liệu mẫu):' % (len(ids), len(JOBS)))
print("update recruitment.jobs set status='approved', paid_at=now() where status='awaiting_payment' and id in (%s);"
      % ','.join(str(i) for i in ids))
sys.exit(0 if len(ids) == len(JOBS) else 1)
