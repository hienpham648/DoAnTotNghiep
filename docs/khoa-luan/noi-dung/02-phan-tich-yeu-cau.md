# CHƯƠNG 2: PHÂN TÍCH YÊU CẦU

## Nghiệp vụ hệ thống

Hệ thống ViệcSV kết nối sinh viên cần việc làm bán thời gian hoặc thời vụ với doanh nghiệp, cửa hàng cần tuyển nhân sự. Hệ thống có ba tác nhân là Sinh viên, Nhà tuyển dụng và Quản trị viên. Mục này mô tả các quy trình nghiệp vụ chính và các quy tắc nghiệp vụ mà hệ thống áp dụng. Mỗi quy tắc đều được kiểm tra trong mã nguồn.

### Quy trình nghiệp vụ

#### Quy trình dành cho mọi người dùng

##### Quy trình đăng ký tài khoản

Đăng ký tài khoản (UC001). Cho phép sinh viên hoặc nhà tuyển dụng tạo tài khoản bằng email và mật khẩu, sau đó xác thực email bằng mã OTP gửi qua Brevo (UC002) để kích hoạt tài khoản.

1. Người dùng chọn loại tài khoản (sinh viên hoặc nhà tuyển dụng), nhập họ tên hoặc tên doanh nghiệp, email, số điện thoại, mật khẩu, đồng ý với Điều khoản sử dụng và Chính sách bảo mật rồi nhấn 'Đăng ký'
2. Hệ thống kiểm tra dữ liệu hợp lệ, email chưa được đăng ký, và email hoặc số điện thoại không thuộc một tài khoản đã xóa trong 90 ngày gần đây
3. Hệ thống tạo tài khoản ở trạng thái chưa xác thực, băm mật khẩu bằng BCrypt, sinh mã OTP 6 chữ số, lưu mã và thời hạn
4. Hệ thống phát sự kiện yêu cầu gửi email lên Kafka. Notification-service gửi mã OTP qua Brevo
5. Người dùng nhập mã OTP nhận được và nhấn 'Xác thực'
6. Hệ thống đối chiếu mã, kiểm tra thời hạn và số lần nhập sai, đánh dấu mã đã dùng và chuyển tài khoản sang trạng thái hoạt động
7. Hệ thống tạo hồ sơ (sinh viên hoặc doanh nghiệp) kèm hình đại diện ngẫu nhiên và phát sự kiện để các dịch vụ khác cập nhật bản sao hồ sơ. Email có đuôi .edu.vn hoặc .udn.vn được nhận là email trường nên tài khoản sinh viên có huy hiệu Sinh viên
8. Người dùng đăng nhập bằng email và mật khẩu vừa tạo

##### Quy trình đăng nhập và khôi phục mật khẩu

Đăng nhập, đăng xuất (UC003) và Quên mật khẩu (UC004). Hệ thống cấp access token và refresh token. Khi quên mật khẩu, người dùng nhận mã OTP qua email và đặt lại mật khẩu.

1. Người dùng nhập email, mật khẩu và nhấn 'Đăng nhập'
2. API Gateway giới hạn số lần gọi theo địa chỉ IP rồi chuyển yêu cầu cho identity-service
3. Hệ thống tìm tài khoản, so khớp mật khẩu với mã băm BCrypt và kiểm tra tài khoản đã xác thực email
4. Hệ thống cấp access token (hiệu lực 15 phút) và refresh token (hiệu lực 7 ngày)
5. Khi access token hết hạn, giao diện gọi làm mới phiên. Hệ thống cấp cặp token mới và thu hồi refresh token cũ (xoay vòng)
6. Khi người dùng quên mật khẩu, họ nhập email. Hệ thống gửi mã OTP nếu email tồn tại nhưng luôn trả thông báo chung để không lộ email nào đã đăng ký
7. Người dùng nhập mã OTP. Hệ thống đổi lấy vé đặt lại mật khẩu có hiệu lực 10 phút, dùng một lần
8. Người dùng nhập mật khẩu mới. Hệ thống lưu mật khẩu mới và đăng xuất người dùng khỏi mọi thiết bị

##### Quy trình thông báo và nhắn tin

Xem thông báo (UC027) và Nhắn tin trao đổi (UC028). Các dịch vụ phát sự kiện yêu cầu thông báo lên Kafka. Notification-service ghi thông báo ở cái chuông và gửi thêm email cho các loại quan trọng.

1. Một dịch vụ nghiệp vụ (ví dụ recruitment-service khi có hồ sơ ứng tuyển mới) phát sự kiện yêu cầu thông báo sau khi ghi dữ liệu thành công
2. notification-service nhận sự kiện, lưu thông báo cho người nhận
3. Với loại thông báo quan trọng và người dùng chưa tắt email, hệ thống gửi thêm email qua Brevo. Sự kiện cũ được phát lại quá 10 phút thì không gửi email
4. Thông báo và số thông báo chưa xem được máy chủ đẩy tới trình duyệt tức thì qua kênh WebSocket. Người dùng mở cái chuông để xem và bấm vào thông báo để mở đúng trang liên quan
5. Khi sinh viên đã nộp hồ sơ vào tin của nhà tuyển dụng, hoặc nhà tuyển dụng đã nhận hồ sơ, hai bên mở cuộc trò chuyện từ đơn ứng tuyển và nhắn tin cho nhau
6. chat-service kiểm tra đơn có thật và bên nhắn có quyền nhắn, lưu tin nhắn rồi đẩy tin tới bên nhận tức thì qua WebSocket. Nếu tài khoản bên kia đã bị khóa hoặc đã xóa thì không gửi tiếp được, tin cũ vẫn đọc được

##### Quy trình đánh giá dịch vụ

Mọi dịch vụ người dùng sử dụng đều có chỗ đánh giá (chấm sao và nhận xét) để quản trị viên cải thiện hệ thống. Chức năng này không vẽ thành use case riêng.

1. Sau khi thanh toán phí đăng tin hoặc gói mở khóa xem hồ sơ, hộp thoại thanh toán thành công mời nhà tuyển dụng chấm sao. Trang Lịch sử thanh toán cho đánh giá lại theo từng giao dịch
2. Trợ lý AI và gợi ý việc làm có nút đánh giá, mỗi người đánh giá một lần mỗi ngày cho mỗi dịch vụ
3. Chấm 1 hoặc 2 sao thì phải nêu lý do từ 10 ký tự
4. Quản trị viên mở mục Phản hồi dịch vụ, xem điểm trung bình, số đánh giá thấp của từng dịch vụ và đọc nhận xét

##### Quy trình xóa tài khoản

Sinh viên và nhà tuyển dụng tự xóa tài khoản, không cần quản trị viên duyệt. Chức năng này không vẽ thành use case riêng.

1. Người dùng mở mục Xóa tài khoản. Hệ thống kiểm tra việc dang dở và nếu còn thì liệt kê lý do chưa xóa được: sinh viên còn công việc đang làm, nhà tuyển dụng còn tin đang hiển thị, chờ duyệt hoặc chờ thanh toán hoặc còn sinh viên đang làm việc, hoặc tài khoản đang bị khóa
2. Khi không còn vướng gì, người dùng nhập lý do và nhấn 'Gửi mã xác nhận'. Hệ thống gửi mã OTP 6 chữ số về email
3. Người dùng nhập mã. Hệ thống kiểm tra lại các điều kiện, ghi dấu băm một chiều của email và số điện thoại để chặn đăng ký lại 90 ngày, lưu lý do rồi ẩn danh tài khoản
4. Hồ sơ, CV, ảnh đại diện, số điện thoại và thông tin doanh nghiệp bị xóa, tên đổi thành 'Người dùng đã xóa' hoặc 'Doanh nghiệp đã xóa', đơn ứng tuyển đang chờ tự rút
5. Đánh giá đã viết, tin nhắn và giao dịch đã thanh toán được giữ lại nhưng không còn chỉ ra là ai. Các dịch vụ khác nhận sự kiện để cập nhật bản sao hồ sơ
6. Quản trị viên nhận thông báo kèm lý do và xem danh sách tài khoản đã xóa ở mục Tài khoản đã xóa

#### Quy trình dành cho sinh viên

##### Quy trình hoàn thiện hồ sơ và CV

Quản lý hồ sơ cá nhân (UC006), Đăng tải CV (UC007) và Tạo CV trực tuyến (UC008).

1. Sinh viên mở trang Hồ sơ và điền đủ mọi mục: họ tên, số điện thoại, ngày sinh, thành phố đang ở, giới thiệu bản thân và ít nhất một kỹ năng. Tài khoản email trường điền thêm trường, ngành học, năm học. Tài khoản email khác chọn Đã tốt nghiệp (điền trường, ngành đã học, năm tốt nghiệp) hoặc Tự do (không có các mục này)
2. Hệ thống lưu hồ sơ và phát sự kiện để recruitment-service và các dịch vụ khác cập nhật bản sao
3. Sinh viên tải lên CV dạng PDF. Hệ thống kiểm tra kích thước và nhận dạng đúng là PDF rồi lưu vào kho file
4. Hoặc sinh viên mở trang Tạo CV, chọn một trong ba mẫu, bổ sung học vấn, kinh nghiệm, hoạt động, chứng chỉ. Nội dung được điền sẵn từ hồ sơ
5. Hệ thống dựng bản xem trước và khi sinh viên chọn 'Dùng làm CV của tôi' thì tạo file PDF và thay CV hiện tại
6. Khi hồ sơ đủ các mục bắt buộc và sinh viên bật cho phép nhà tuyển dụng tìm thấy hồ sơ, hồ sơ xuất hiện trong mục Tìm ứng viên của nhà tuyển dụng. Lần đầu hồ sơ đủ thông tin, trang hiện hộp thoại báo rõ nhà tuyển dụng sẽ xem được hồ sơ, CV, số điện thoại, email để sinh viên đồng ý hoặc tắt hiển thị

##### Quy trình tìm việc, ứng tuyển và theo dõi hồ sơ

Tìm kiếm việc làm (UC009), Tìm việc gần tôi (UC010), Xem gợi ý việc làm thông minh (UC011), Xem tin tuyển dụng (UC012), Ứng tuyển việc làm (UC015), Theo dõi hồ sơ ứng tuyển (UC016) và Hủy ứng tuyển (UC017).

1. Sinh viên tìm việc theo từ khóa, ngành nghề, thành phố, mức lương, hình thức làm việc, ca làm việc, yêu cầu CV. Hoặc chọn 'Việc gần tôi' để tìm theo bán kính quanh vị trí trên bản đồ. Hoặc xem trang 'Việc làm phù hợp' do hệ thống chấm điểm
2. Sinh viên mở một tin, xem thông tin và có thể lưu việc làm hoặc báo xấu tin
3. Sinh viên xem mức lương, số giờ mỗi ca, số buổi mỗi tuần và dòng ước tính thu nhập mỗi tuần, rồi nhấn 'Ứng tuyển' và nhập lời nhắn
4. Hệ thống kiểm tra hồ sơ sinh viên đã đủ mục bắt buộc, tin còn hạn và chưa đủ người, sinh viên chưa ứng tuyển tin này, và nếu tin yêu cầu CV thì sinh viên đã có CV
5. Hệ thống lưu đơn ứng tuyển kèm bản chụp CV tại thời điểm nộp và thông báo cho nhà tuyển dụng
6. Sinh viên theo dõi trạng thái trong mục Việc đã ứng tuyển: Đã ứng tuyển, Nhà tuyển dụng đã xem, Đã được xem xét, Đã phỏng vấn, Được nhận hoặc Chưa phù hợp
7. Khi hồ sơ chưa có kết quả, sinh viên có thể rút hồ sơ: chọn lý do, hệ thống chuyển đơn sang trạng thái đã rút, xóa bản chụp CV và báo cho nhà tuyển dụng

#### Quy trình dành cho nhà tuyển dụng

##### Quy trình tuyển dụng từ đăng tin đến đánh giá

Quy trình xuyên suốt gồm Quản lý hồ sơ doanh nghiệp (UC018), Đăng tin tuyển dụng (UC019), Thanh toán phí đăng tin (UC020), Kiểm duyệt tin tuyển dụng (UC036), Duyệt hồ sơ ứng tuyển (UC024), Mời phỏng vấn qua email (UC025), Xác nhận hoàn thành công việc (UC030) và Đánh giá sau khi làm việc (UC031).

1. Nhà tuyển dụng hoàn thiện hồ sơ doanh nghiệp (mã số thuế hoặc CCCD, địa chỉ, thành phố, người phụ trách, số điện thoại) và chờ quản trị viên xác minh (UC035)
2. Sau khi được xác minh, nhà tuyển dụng đăng tin: nhập vị trí, mô tả, mức lương, ca làm việc, số giờ mỗi ca, số buổi mỗi tuần, số lượng cần tuyển, hạn nộp, vị trí bản đồ, ngành học phù hợp, tối đa 5 ảnh và chọn loại tin (thường, nổi bật hoặc tuyển gấp). Form tự hiện ước tính thu nhập mỗi tuần và phí đăng tin theo hạn nộp, loại tin, dung lượng ảnh
3. Tin ở trạng thái chờ duyệt. Quản trị viên xem nội dung rồi duyệt hoặc từ chối kèm lý do
4. Nếu là tin thường đầu tiên của tài khoản, hiển thị tối đa 7 ngày và không đăng ảnh thì tin được đăng miễn phí và hiển thị ngay. Ngược lại tin chuyển sang trạng thái chờ thanh toán, phí bằng đơn giá mỗi ngày nhân số ngày hiển thị cộng phí ảnh (mỗi ảnh 1.000 đồng cho mỗi MB, làm tròn lên)
5. Nhà tuyển dụng quét mã QR do payOS tạo để chuyển khoản. Khi tiền về, payment-service phát sự kiện đã thanh toán và recruitment-service cho tin hiển thị công khai
6. Sinh viên ứng tuyển. Nhà tuyển dụng mở danh sách ứng viên của tin, xem đủ hồ sơ và CV
7. Nhà tuyển dụng gắn trạng thái Đã xem xét, Đã phỏng vấn. Có thể gửi email mời phỏng vấn qua Brevo kèm thông tin liên hệ để hai bên tự hẹn cách phỏng vấn
8. Nhà tuyển dụng chọn Tuyển dụng hoặc Từ chối. Khi tuyển dụng, hệ thống khóa dòng tin, kiểm tra chưa đủ số lượng rồi ghi nhận. Sinh viên được báo kết quả
9. recruitment-service phát sự kiện đã nhận hồ sơ. Review-service ghi nhận một lần làm việc
10. Khi sinh viên làm xong hoặc nghỉ việc (làm bao lâu cũng được), một trong hai bên bấm 'Đã làm xong'. Bên kia nhận thông báo và có 7 ngày để bấm theo, quá hạn thì hệ thống tự coi như đã xác nhận
11. Sau khi hai bên đã xác nhận, mỗi bên có 7 ngày để đánh giá bên kia (số sao, hai tiêu chí, nhận xét). Nhà tuyển dụng chấm sinh viên đúng giờ và thái độ, sinh viên chấm nhà tuyển dụng trả lương đúng hẹn và công việc đúng mô tả. Chấm 1 hoặc 2 sao phải có nhận xét từ 30 ký tự và 1 đến 3 ảnh minh chứng
12. Đánh giá được ẩn cho tới khi cả hai bên cùng đánh giá xong. Hết 7 ngày mà mới có một bên viết thì đánh giá của bên đó vẫn hiện, bên chưa viết thì thôi
13. Người bị đánh giá có thể viết phản hồi dưới đánh giá hoặc báo cáo đánh giá sai (từ 3 sao trở xuống) kèm ảnh minh chứng. Quản trị viên xem xét và quyết định gỡ hoặc giữ lại (UC032, UC039)

##### Quy trình sửa và đóng tin tuyển dụng

Quản lý tin tuyển dụng (UC021), Sửa tin tuyển dụng (UC022) và Đóng tin tuyển dụng (UC023).

1. Nhà tuyển dụng mở danh sách tin, lọc theo trạng thái và chọn 'Sửa' hoặc 'Đóng tin'
2. Chỉ sửa được tin đang chờ duyệt, bị từ chối hoặc chờ thanh toán. Tin đã thanh toán hoặc đã dùng lượt miễn phí thì không sửa được nữa (mã JOB_FEE_LOCKED), muốn đổi nội dung thì đóng tin và đăng tin mới. Khi sửa, hệ thống kiểm tra nội dung như lúc đăng và chặn giảm số lượng thấp hơn số người đã nhận
3. Sau khi sửa, tin quay về trạng thái chờ duyệt. Quản trị viên thấy các mục đã thay đổi so với bản đã xem. Tin đang chờ thanh toán được sửa thì phí tính lại theo nội dung mới
4. Khi đóng tin đang chờ thanh toán, hệ thống hủy mã thanh toán đang chờ ở payOS để không ai trả tiền cho tin đã đóng
5. Phí đã thanh toán không được hoàn lại khi nhà tuyển dụng tự đóng tin hoặc khi tin bị quản trị viên đóng do vi phạm

##### Quy trình tìm ứng viên có giới hạn và mở khóa trả phí

Chức năng Tìm ứng viên không vẽ thành use case riêng trên sơ đồ use case, mô tả như luồng mở rộng của quản lý tuyển dụng.

1. Nhà tuyển dụng đã xác minh mở mục Tìm ứng viên. Hệ thống chỉ liệt kê sinh viên có hồ sơ đủ mục bắt buộc, đang bật cho phép tìm thấy và tài khoản không bị khóa
2. Nhà tuyển dụng có thể chọn một tin đang tuyển để hệ thống xếp ứng viên theo độ phù hợp
3. Nhà tuyển dụng mở hồ sơ chi tiết của một ứng viên. Hệ thống đếm số hồ sơ mới đã mở trong ngày (mở lại hồ sơ đã mở không tính thêm) và ghi lượt xem để sinh viên biết
4. Khi đã mở đủ 10 hồ sơ trong ngày, hệ thống từ chối và đề nghị mở khóa
5. Nhà tuyển dụng chọn 'Mở khóa 24 giờ', thanh toán 10.000 đ qua payOS bằng mã QR
6. Khi tiền về, hệ thống ghi gói mở khóa có hạn 24 giờ kể từ lúc thanh toán. Trong thời gian đó nhà tuyển dụng xem không giới hạn. Hết hạn thì quay về giới hạn 10 hồ sơ mỗi ngày
7. Nhà tuyển dụng chọn một tin đang tuyển để gửi lời mời ứng tuyển. Sinh viên nhận thông báo và email có liên kết tới tin

#### Quy trình dành cho quản trị viên

##### Quy trình kiểm duyệt tin và xử lý tin bị báo xấu

Kiểm duyệt tin tuyển dụng (UC036), Gỡ tin vi phạm (UC037), Báo cáo tin vi phạm (UC014) và Xử lý tin bị báo cáo (UC038).

1. Sinh viên mở tin thấy nghi ngờ vi phạm và nhấn 'Báo xấu', nhập lý do. Mỗi sinh viên chỉ báo một tin một lần
2. moderation-service lưu báo xấu và thông báo cho quản trị viên. Nhà tuyển dụng không biết ai báo
3. Quản trị viên mở mục Báo xấu, xem các lượt báo của từng tin
4. Quản trị viên chọn 'Gỡ tin' và nhập lý do, hoặc chọn 'Bỏ qua'
5. Khi gỡ tin, moderation-service gọi recruitment-service đóng hẳn tin. Tin không sửa và không gửi duyệt lại được, phí đã thanh toán không được hoàn lại. Mọi báo xấu đang chờ của tin được đóng. Nhà tuyển dụng nhận lý do. Sinh viên đã báo được báo kết quả
6. Quản trị viên cũng có thể gỡ thẳng tin đang hiển thị ở trang Kiểm duyệt tin mà không cần có người báo xấu

##### Quy trình quản lý người dùng và xác minh nhà tuyển dụng

Quản lý người dùng (UC033), Khóa, mở khóa tài khoản (UC034) và Xác minh nhà tuyển dụng (UC035).

1. Nhà tuyển dụng đủ thông tin hồ sơ doanh nghiệp xuất hiện trong danh sách chờ xác minh
2. Quản trị viên đối chiếu mã số thuế hoặc CCCD rồi xác minh hoặc từ chối kèm lý do. Nhà tuyển dụng nhận thông báo
3. Khi phát hiện vi phạm, quản trị viên khóa tài khoản và bắt buộc nhập lý do. Trạng thái khóa được ghi vào Redis nên có hiệu lực ngay ở mọi dịch vụ
4. Người bị khóa vẫn đăng nhập được nhưng chỉ vào trang 'Tài khoản bị khóa' để nhắn tin giải trình với quản trị viên
5. Quản trị viên xem giải trình và mở khóa nếu hợp lý. Người dùng nhận thông báo và email

##### Quy trình thống kê, báo cáo

Xem thống kê, báo cáo (UC041).

1. Quản trị viên chọn khoảng thời gian (7 ngày, 30 ngày, 90 ngày, 12 tháng hoặc từ ngày đến ngày)
2. recruitment-service gộp số liệu theo ngày hoặc theo tháng (tính theo giờ Việt Nam) và hỏi payment-service số doanh thu
3. Giao diện hiển thị số liệu chính kèm mức tăng giảm so với kỳ liền trước, biểu đồ cột, phân bố theo ngành nghề, địa điểm, trạng thái tin và bảng số liệu
4. Quản trị viên xuất file CSV hoặc in sang PDF

### Quy tắc nghiệp vụ (Business Rule)

#### Quy tắc về tài khoản và xác thực

##### Quy tắc đăng ký, OTP và mật khẩu

| Mã | Quy tắc | Mô tả |
|---|---|---|
| BR01 | Loại tài khoản | Chỉ có hai loại đăng ký là sinh viên và nhà tuyển dụng. Tài khoản quản trị viên không đăng ký công khai |
| BR02 | Email duy nhất | Email chưa xác thực hoặc đã đăng ký không được đăng ký lại. Hệ thống báo 'Email này đã được đăng ký' |
| BR03 | Thông tin đăng ký | Họ tên hoặc tên doanh nghiệp tối đa 100 ký tự. Số điện thoại bắt buộc: số Việt Nam gồm 10 số đầu 03, 05, 07, 08, 09 (số cố định 11 số đầu 02), số nước ngoài ghi dạng +mã nước với 8 đến 15 chữ số. Được dùng khoảng trắng, dấu chấm, gạch ngang, ngoặc để dễ đọc. Quy tắc áp dụng cho cả hồ sơ sinh viên và hồ sơ doanh nghiệp. Mật khẩu từ 8 đến 72 ký tự (BCrypt chỉ dùng 72 byte đầu) |
| BR04 | Mã OTP | Mã gồm 6 chữ số, hết hạn sau 5 phút, dùng một lần |
| BR05 | Giới hạn nhập OTP | Nhập sai quá 5 lần thì mã bị hủy. Người dùng phải bấm 'Gửi lại mã' để nhận mã mới |
| BR06 | Giãn cách gửi lại OTP | Gửi lại mã phải cách lần trước ít nhất 60 giây. Nếu sớm hơn hệ thống trả mã 429 kèm số giây phải chờ |
| BR07 | Không lộ email | Khi quên mật khẩu, nếu email không tồn tại hệ thống vẫn trả thông báo chung, không cho biết email đã đăng ký hay chưa |
| BR08 | Vé đặt lại mật khẩu | Sau khi nhập đúng OTP quên mật khẩu, người dùng nhận vé có hiệu lực 10 phút, dùng một lần để đặt mật khẩu mới |
| BR09 | Đổi mật khẩu | Mật khẩu mới phải khác mật khẩu hiện tại. Đổi mật khẩu hoặc đặt lại mật khẩu thì các phiên ở thiết bị khác bị đăng xuất |
| BR10 | Chống dò mật khẩu | API đăng nhập, đăng ký, gửi và xác thực OTP, quên mật khẩu bị giới hạn theo địa chỉ IP: cấp lại 1 yêu cầu mỗi giây, tối đa 10 yêu cầu dồn dập. Vượt thì trả mã 429 |

<!-- NGUON: backend/identity-service/src/main/resources/application.yml (otp, jwt); identity-service/.../auth/AuthDtos.java; AuthService.java (dòng 89-95, 187-198, 233-234, 293); PasswordResetTokens.java (TTL); SessionService.java (dòng 135-138); backend/api-gateway/src/main/resources/application.yml (route auth-sensitive) -->

##### Quy tắc phiên đăng nhập và phân quyền

| Mã | Quy tắc | Mô tả |
|---|---|---|
| BR11 | Thời hạn token | Access token hiệu lực 15 phút, refresh token hiệu lực 7 ngày. Refresh token xoay vòng mỗi lần làm mới phiên |
| BR12 | Phân quyền theo vai trò | Gateway chỉ cho vai trò student vào /api/student/**, employer vào /api/employer/**, admin vào /api/admin/**. /api/chat/**, /api/support/** và /api/assistant/** chỉ dành cho sinh viên và nhà tuyển dụng |
| BR13 | Dữ liệu công khai | Chỉ danh sách tin, chi tiết tin, trang công ty, danh mục ngành nghề, địa điểm, ảnh đại diện và webhook payOS được truy cập không cần đăng nhập |
| BR14 | Tài khoản bị khóa | Quản trị viên khóa tài khoản phải nhập lý do từ 5 ký tự (mã LOCK_REASON_REQUIRED). Người bị khóa chỉ được dùng trang giải trình, mọi API khác bị chặn ngay ở mỗi yêu cầu |
| BR15 | Kênh giải trình | Chỉ tài khoản đang bị khóa mới được nhắn tin cho quản trị viên. Tài khoản bình thường gọi API này nhận lỗi 403 (mã SUPPORT_CLOSED) |
| BR16 | Kích thước file | CV tối đa 5 MB và phải đúng định dạng PDF. Ảnh đại diện nhận JPG, PNG, WebP tối đa 2 MB. Kiểu file được kiểm tra bằng các byte đầu của file |

<!-- NGUON: backend/identity-service/src/main/resources/application.yml (jwt); backend/api-gateway/.../SecurityConfig.java (dòng 44-66); identity-service/.../admin/AdminUserService.java (MIN_LOCK_REASON); chat-service/.../support/SupportService.java (SUPPORT_CLOSED); identity-service/.../profile/CvService.java, AvatarService.java (MAX_BYTES) -->

#### Quy tắc về hồ sơ và xác minh

| Mã | Quy tắc | Mô tả |
|---|---|---|
| BR17 | Hồ sơ sinh viên đủ để ứng tuyển | Sinh viên phải điền đủ mọi mục: họ tên, số điện thoại, ngày sinh, thành phố đang ở, giới thiệu bản thân và ít nhất một kỹ năng, cùng các mục theo loại tài khoản (BR73) mới ứng tuyển được. CV không bắt buộc trừ tin yêu cầu CV. Thiếu thì hệ thống trả mã PROFILE_INCOMPLETE kèm danh sách mục còn thiếu |
| BR18 | Hồ sơ doanh nghiệp đủ để xác minh | Doanh nghiệp phải có mã số thuế hoặc CCCD, địa chỉ, thành phố, người phụ trách, số điện thoại mới được quản trị viên xem xét xác minh |
| BR19 | Định dạng mã số thuế | Mã số thuế gồm 10 chữ số (có thể kèm dấu - và 3 chữ số chi nhánh) hoặc số CCCD gồm 12 chữ số. Mã số thuế không được trùng với doanh nghiệp khác |
| BR20 | Xác minh lại | Doanh nghiệp đã xác minh mà đổi tên hoặc mã số thuế thì quay về trạng thái chờ duyệt |
| BR21 | Chỉ doanh nghiệp đã xác minh mới đăng tin | Doanh nghiệp chưa xác minh đăng tin bị chặn với mã COMPANY_NOT_VERIFIED |
| BR22 | Cho phép tìm thấy hồ sơ | Hồ sơ sinh viên mặc định cho phép nhà tuyển dụng tìm thấy. Sinh viên tắt được bất cứ lúc nào. Hồ sơ chưa đủ mục bắt buộc hoặc tài khoản bị khóa thì không hiện |
| BR73 | Loại tài khoản sinh viên | Email có đuôi .edu.vn hoặc .udn.vn là Sinh viên (huy hiệu xanh lá), bắt buộc trường, ngành học, năm học từ 1 đến 7. Email khác chọn Đã tốt nghiệp (huy hiệu xanh dương, bắt buộc trường, ngành đã học, năm tốt nghiệp từ 1980 đến 2100) hoặc Tự do (huy hiệu xám, không có trường, ngành, năm). Chưa chọn thì còn thiếu 'loại tài khoản'. Đuôi email được suy ra từ email đã xác thực OTP nên không lưu thêm cột |
| BR74 | Ưu tiên sinh viên | Mục Tìm ứng viên và danh sách ứng viên của từng tin luôn xếp Sinh viên trước, rồi Đã tốt nghiệp, rồi Tự do. Trong cùng loại mới xếp theo mức phù hợp với tin. Hai loại Đã tốt nghiệp và Tự do do người dùng tự chọn nên không được kiểm chứng |
| BR75 | Gợi ý cho tài khoản không có ngành học | Tài khoản Tự do không có ngành học nên phần so khớp dùng kỹ năng và giới thiệu bản thân thay thế, với hai mốc quy đổi độ gần riêng |
| BR23 | Tạo CV trực tuyến | Có 3 mẫu CV. Mỗi mục nhiều dòng (học vấn, kinh nghiệm, hoạt động, chứng chỉ) tối đa 12 dòng, tối đa 30 kỹ năng. Chữ người dùng nhập được thoát ký tự HTML trước khi dựng PDF |

<!-- NGUON: backend/identity-service/.../user/StudentProfile.java (missingForApplying); user/Company.java (missingForVerification, updateProfile); profile/ProfileDtos.java (dòng 77, regex mã số thuế); profile/CompanyProfileService.java (dòng 44-45); recruitment-service/.../employer/EmployerService.java (dòng 160-165); identity-service/.../cvbuilder/CvContent.java -->

#### Quy tắc về tin tuyển dụng và thanh toán

##### Quy tắc đăng và duyệt tin

| Mã | Quy tắc | Mô tả |
|---|---|---|
| BR24 | Nội dung tin | Vị trí tối đa 200 ký tự. Địa chỉ tối đa 255 ký tự. Mô tả bắt buộc, tối đa 5000 ký tự. Yêu cầu và quyền lợi tối đa 3000 ký tự mỗi mục |
| BR25 | Lương | Lương tối thiểu từ 1.000 đ, lương tối đa không quá 100.000.000 đ và không nhỏ hơn lương tối thiểu. Đơn vị tính theo giờ, theo ca hoặc theo tháng |
| BR26 | Số lượng và ca | Số lượng cần tuyển từ 1 đến 500. Ca làm việc chọn trong bốn ca sáng, chiều, tối, đêm. Hình thức làm việc là bán thời gian hoặc thời vụ |
| BR27 | Hạn nộp | Hạn nộp hồ sơ phải sau ngày hôm nay |
| BR28 | Vị trí bản đồ | Nếu nhập tọa độ thì phải có đủ vĩ độ và kinh độ hợp lệ |
| BR29 | Kiểm duyệt trước khi hiển thị | Tin mới đăng ở trạng thái chờ duyệt. Chỉ tin đã duyệt và đã thanh toán (hoặc dùng lượt miễn phí) mới hiển thị công khai |
| BR30 | Tin hiển thị | Tin hiển thị khi đã duyệt, còn hạn nộp và chưa nhận đủ số người. Tin đã tuyển đủ vẫn mở được trang chi tiết để người đã ứng tuyển xem lại |
| BR31 | Sửa tin | Chỉ sửa được tin chờ duyệt, bị từ chối hoặc chờ thanh toán, sửa xong luôn quay về chờ duyệt. Tin đã tính phí (đã thanh toán hoặc dùng lượt miễn phí) không sửa được nữa (mã JOB_FEE_LOCKED). Số lượng cần tuyển không giảm xuống dưới số người đã nhận. Tin đã đóng không sửa được |
| BR32 | Đóng tin | Chỉ đóng được tin đang tuyển hoặc đang chờ thanh toán |
| BR76 | Thời gian làm và ước tính thu nhập | Số buổi làm mỗi tuần từ 1 đến 7, ghi dạng từ đến và số đầu không lớn hơn số sau. Số giờ mỗi ca từ 0,5 đến 12 và bắt buộc khi trả lương theo giờ. Thu nhập ước tính mỗi tuần: theo giờ bằng lương nhân số giờ mỗi ca nhân số buổi, theo ca bằng lương nhân số buổi, theo tháng thì không tính. Mức thấp lấy lương thấp nhất nhân số buổi ít nhất, mức cao lấy lương cao nhất nhân số buổi nhiều nhất, làm tròn tới nghìn đồng |
| BR77 | Ảnh của tin | Mỗi tin đính kèm tối đa 5 ảnh JPG, PNG hoặc WebP, mỗi ảnh tối đa 5 MB. Web tự thu nhỏ ảnh trước khi tải lên. Thêm hoặc bỏ ảnh chỉ làm được khi tin đang chờ duyệt |
| BR33 | Lượt xem tin | Một người xem lại cùng tin trong 30 phút chỉ tính một lượt. Chủ tin và quản trị viên xem không tính |

<!-- NGUON: backend/recruitment-service/.../employer/EmployerDtos.java (dòng 54-93); EmployerService.java (dòng 160-232, 258-261, 366-375); job/JobEnums.java; job/JobViews.java (WINDOW) -->

##### Quy tắc phí đăng tin và thanh toán

| Mã | Quy tắc | Mô tả |
|---|---|---|
| BR34 | Công thức phí đăng tin | Phí bằng đơn giá mỗi ngày theo loại tin nhân số ngày hiển thị, cộng phí ảnh. Đơn giá: tin thường 1.000 đ, tin nổi bật 1.500 đ, tin tuyển gấp 2.000 đ mỗi ngày. Số ngày hiển thị tính từ lúc thanh toán tới hết hạn nộp, cả hai đầu, tối đa 90 ngày. Phí ảnh: mỗi ảnh 1.000 đồng cho mỗi MB, làm tròn lên theo từng ảnh (ảnh dưới 1 MB tính 1 MB), không đăng ảnh thì không tính. Phí thấp nhất 2.000 đ |
| BR35 | Tin thường miễn phí đầu tiên | Mỗi tài khoản được đăng miễn phí một tin thường, là tin thường đầu tiên được quản trị viên duyệt, nếu tin hiển thị tối đa 7 ngày và không đăng ảnh. Tin bị từ chối không mất lượt miễn phí |
| BR36 | Duyệt trước, thu phí sau | Tin được duyệt nội dung rồi mới chuyển sang chờ thanh toán. Thanh toán xong tin mới hiển thị nên không phải hoàn tiền cho tin bị từ chối |
| BR37 | Hiệu lực mã thanh toán | Mã thanh toán payOS có hiệu lực 15 phút. Giao dịch đang chờ mà mã đã quá hạn được hỏi lại payOS để chốt là đã trả hay hết hạn |
| BR38 | Không trả tiền cho tin đã đóng | Đóng hoặc đổi loại tin đang chờ thanh toán thì mã thanh toán đang chờ bị hủy ở payOS |
| BR78 | Không hoàn phí, không hóa đơn | Mọi khoản phí đã thanh toán (phí đăng tin, gói mở khóa xem hồ sơ) không được hoàn lại trong mọi trường hợp: tin bị đóng do vi phạm, nhà tuyển dụng tự đóng tin, tài khoản bị khóa, gói chưa dùng hết, chuyển khoản sai. Tin bị từ chối khi kiểm duyệt thì không mất phí vì chỉ thu sau khi duyệt. Hệ thống không xuất hóa đơn. Quy định này ghi trong Điều khoản sử dụng và nhắc ngay trong hộp thoại thanh toán |
| BR39 | Thứ tự hiển thị | Kết quả tìm việc xếp tin tuyển gấp, rồi tin nổi bật, rồi tin thường. Việc xếp theo loại tin không phụ thuộc số ngày hiển thị |

<!-- NGUON: backend/recruitment-service/.../job/JobEnums.java (JobTier); admin/AdminService.java (approveJob, dòng 118-143); payment-service/.../payment/PaymentService.java (LINK_TTL, dòng 250); employer/EmployerService.java (dòng 195-233) -->

#### Quy tắc về ứng tuyển và xử lý hồ sơ

| Mã | Quy tắc | Mô tả |
|---|---|---|
| BR40 | Điều kiện ứng tuyển | Tin phải còn hạn, đang hiển thị và chưa nhận đủ người. Vi phạm thì hệ thống báo 'Tin này đã hết hạn hoặc ngừng tuyển' hoặc 'Tin này đã tuyển đủ người' |
| BR41 | Một sinh viên một đơn | Một sinh viên không ứng tuyển một tin hai lần khi đơn trước chưa rút (lỗi 409 'Bạn đã ứng tuyển tin này rồi') |
| BR42 | Tin yêu cầu CV | Tin có cờ yêu cầu CV thì sinh viên phải có file CV trong hồ sơ, nếu không bị chặn với mã CV_REQUIRED |
| BR43 | Bản chụp CV | Khi nộp đơn, hệ thống sao chép CV thành bản riêng của đơn nên đổi hoặc xóa CV sau đó không ảnh hưởng hồ sơ đã nộp |
| BR44 | Trạng thái hồ sơ | Nhà tuyển dụng gắn trạng thái Đã xem xét hoặc Đã phỏng vấn cho hồ sơ đang chờ. Hồ sơ đã được nhận hoặc từ chối thì không đổi nữa |
| BR45 | Nhận hồ sơ có giới hạn | Khi tuyển dụng, hệ thống khóa dòng tin (SELECT FOR UPDATE) rồi đếm số người đã nhận. Đủ số lượng thì báo 'Tin đã nhận đủ N người, không nhận thêm được' (409) |
| BR46 | Email mời phỏng vấn | Tiêu đề thư từ 5 đến 150 ký tự, nội dung từ 20 đến 3000 ký tự. Mỗi hồ sơ gửi lại cách nhau ít nhất 10 phút (mã 429). Hệ thống không giữ lịch hẹn |
| BR47 | Rút hồ sơ | Chỉ rút hồ sơ chưa có kết quả và phải nêu lý do. Mỗi tin chỉ rút một lần, nộp lại thì không rút nữa (mã WITHDRAW_LIMIT). Rút xong nhà tuyển dụng được báo kèm lý do |
| BR48 | Nhắn tin theo đơn | Sinh viên nhắn được sau khi nộp hồ sơ. Nhà tuyển dụng nhắn được sau khi nhận hồ sơ. Đơn đã rút thì sinh viên không nhắn được nữa. Một tin nhắn tối đa 2000 ký tự |

<!-- NGUON: backend/recruitment-service/.../student/StudentService.java (apply, cancel, dòng 61-130); employer/EmployerService.java (review, dòng 310-330); employer/ApplicationStageService.java (STAGES, INVITE_GAP, dòng 88-102); chat-service/.../chat/ChatService.java (dòng 81-91); chat/ChatDtos.java -->

#### Quy tắc về tìm ứng viên

| Mã | Quy tắc | Mô tả |
|---|---|---|
| BR49 | Giới hạn mở hồ sơ | Mỗi nhà tuyển dụng mở tối đa 10 hồ sơ ứng viên mới mỗi ngày (theo ngày giờ Việt Nam, đếm bằng Redis). Mở lại hồ sơ đã mở trong ngày không tính. Vượt thì báo mã CANDIDATE_VIEW_LIMIT (429) |
| BR50 | Gói mở khóa 24 giờ | Thanh toán 10.000 đ để xem không giới hạn trong 24 giờ kể từ lúc tiền về. Đang còn gói thì không mua chồng (mã PASS_ACTIVE) |
| BR51 | Thanh toán gói mở khóa | Gói mở khóa dùng chung cổng payOS với phí đăng tin. Mỗi giao dịch tạo đúng một gói nên nhận trùng sự kiện không tạo hai gói |
| BR52 | Lời mời ứng tuyển | Mỗi sinh viên được mời vào một tin một lần (ALREADY_INVITED). Không mời vào tin sinh viên đã ứng tuyển (ALREADY_APPLIED) hoặc tin không còn nhận. Tối đa 30 lời mời mỗi ngày (INVITE_LIMIT) |
| BR53 | Điều kiện của nhà tuyển dụng | Chỉ nhà tuyển dụng đã xác minh mới dùng mục Tìm ứng viên. CV của ứng viên chỉ mở được sau khi đã mở hồ sơ |

<!-- NGUON: backend/recruitment-service/.../candidate/CandidateService.java (DAILY_VIEWS, DAILY_INVITES, dòng 231-244, 296-319); candidate/CandidatePasses.java (PRICE, LENGTH); payment-service/.../payment/Payment.java (Kind) -->

#### Quy tắc về đánh giá

| Mã | Quy tắc | Mô tả |
|---|---|---|
| BR54 | Lần làm việc | Một lần làm việc phát sinh khi nhà tuyển dụng nhận một hồ sơ. Mỗi lần làm việc, mỗi bên đánh giá bên kia một lần, gửi rồi không sửa (lỗi 409 'Bạn đã đánh giá cho lần làm việc này rồi') |
| BR55 | Hai bên cùng xác nhận đã làm xong | Việc làm bao lâu cũng được. Nhà tuyển dụng hoặc sinh viên bấm 'Đã làm xong' trước thì bên kia có 7 ngày để bấm theo. Quá hạn thì hệ thống tự coi như đã xác nhận để một bên không chặn được việc đánh giá. Chưa đủ điều kiện thì không đánh giá được (mã WORK_NOT_CONFIRMED) |
| BR56 | Thời hạn đánh giá | Sau khi hai bên đã xác nhận, mỗi bên có 7 ngày để đánh giá. Hết hạn không viết được nữa (mã REVIEW_CLOSED) |
| BR57 | Đánh giá hai chiều và ẩn tới khi đủ hai bên | Nhà tuyển dụng đánh giá sinh viên (đúng giờ, thái độ), sinh viên đánh giá nhà tuyển dụng (trả lương đúng hẹn, công việc đúng mô tả). Đánh giá ẩn cho tới khi cả hai cùng viết xong. Hết 7 ngày mà mới có một bên viết thì đánh giá của bên đó hiện, bên chưa viết thì thôi. Thông báo gửi cho người bị đánh giá không ghi số sao |
| BR58 | Nội dung đánh giá | Chấm 1 đến 5 sao cho điểm chung và hai tiêu chí. Nhận xét tối đa 1000 ký tự |
| BR59 | Đánh giá thấp | Chấm từ 2 sao trở xuống thì nhận xét tối thiểu 30 ký tự (COMMENT_REQUIRED) và phải kèm 1 đến 3 ảnh minh chứng (EVIDENCE_REQUIRED), áp dụng cho cả hai bên. Chấm từ 3 sao thì không cần ảnh |
| BR60 | Ảnh minh chứng | Tối đa 3 ảnh JPG, PNG hoặc WebP, mỗi ảnh tối đa 5 MB. Ảnh minh chứng kèm đánh giá thấp công khai cùng đánh giá: ảnh kèm đánh giá về nhà tuyển dụng ai cũng xem được ở trang công ty, ảnh kèm đánh giá về sinh viên mọi nhà tuyển dụng xem được. Ảnh kèm báo cáo chỉ quản trị viên và người báo cáo xem được |
| BR61 | Phản hồi | Người bị đánh giá viết một phản hồi từ 5 đến 500 ký tự dưới đánh giá đã công bố về mình, không sửa được |
| BR62 | Báo cáo đánh giá | Người bị đánh giá báo cáo đánh giá sai với nội dung 10 đến 1000 ký tự, kèm tối đa 3 ảnh. Chỉ báo cáo được đánh giá đã công bố từ 3 sao trở xuống (mã REPORT_NOT_ALLOWED nếu từ 4 sao). Mỗi đánh giá báo cáo một lần. Quản trị viên gỡ hoặc giữ lại, đánh giá bị gỡ không còn hiển thị và không tính điểm |
| BR63 | Điểm đánh giá và người xem | Điểm trung bình tính trên các đánh giá đang hiển thị, kể cả khi chỉ có một đánh giá. Đánh giá về nhà tuyển dụng công khai ở trang công ty và không ghi tên sinh viên. Đánh giá về sinh viên do chính sinh viên, mọi nhà tuyển dụng và quản trị viên xem được |

<!-- NGUON: backend/review-service/.../work/Work.java (CONFIRM_WAIT, REVIEW_WINDOW, doneAt, reviewDeadline); review/ReviewService.java (dòng 60-90, 148-154, 243-274, 305-313, 360-377, 445-465); review/ReviewVisibility.java -->

#### Quy tắc về báo xấu, góp ý và danh mục

| Mã | Quy tắc | Mô tả |
|---|---|---|
| BR64 | Báo xấu tin | Lý do báo xấu từ 10 đến 1000 ký tự. Mỗi sinh viên báo một tin một lần (ràng buộc UNIQUE theo tin và người báo) |
| BR65 | Gỡ tin | Quản trị viên gỡ tin phải nhập lý do từ 5 đến 500 ký tự. Tin bị gỡ được đóng hẳn, không sửa hay gửi duyệt lại được và phí đã thanh toán không hoàn lại. Mọi báo xấu đang chờ của tin được đóng và người báo được thông báo kết quả |
| BR66 | Góp ý của nhà tuyển dụng | Nội dung góp ý từ 10 đến 1000 ký tự, tên đề xuất tối đa 100 ký tự. Mỗi tài khoản có tối đa 5 góp ý đang chờ xử lý |
| BR67 | Danh mục ngành nghề, địa điểm | Tên danh mục không trùng. Ngành nghề hoặc địa điểm đang được tin hoặc hồ sơ sử dụng thì không xóa được, chỉ đổi tên. Góp ý được tiếp nhận thì mục mới vào danh mục ngay |

<!-- NGUON: backend/moderation-service/.../report/ReportService.java (dòng 34-43, 82); feedback/FeedbackService.java (MAX_PENDING, dòng 37-50); backend/init-scripts/microservice/04_bao_xau.sql (uq_job_reports_job_reporter) -->

#### Quy tắc về trợ lý AI và gợi ý việc làm

| Mã | Quy tắc | Mô tả |
|---|---|---|
| BR68 | Hạn mức trợ lý AI | Mỗi người dùng hỏi tối đa 40 câu mỗi ngày (đếm bằng Redis). Vượt thì báo mã AI_DAILY_LIMIT |
| BR69 | Câu hỏi trợ lý AI | Câu hỏi tối đa 1000 ký tự. Cuộc trò chuyện được nhớ 2 giờ. Yêu cầu tới trợ lý có thời gian chờ riêng 90 giây ở Gateway và hạn mức yêu cầu chặt hơn |
| BR70 | Dữ liệu gửi cho AI | Trợ lý chỉ có các công cụ đọc: tìm tin đang tuyển, xem chi tiết tin, xem hồ sơ của chính người đang hỏi. Hồ sơ không kèm số điện thoại, email, ngày sinh |
| BR71 | Cách chấm điểm gợi ý | Điểm gợi ý gồm hợp ngành 50, cùng thành phố 30, đúng ca 20. Không gợi ý tin khác thành phố, đã ứng tuyển, đã đánh dấu 'Không quan tâm', hết hạn hoặc đủ người |
| BR72 | Dự phòng của AI | Khi Gemini lỗi hoặc hết hạn mức, phần so khớp ngành tự quay về bảng từ khóa ngành học và kỹ năng để trang gợi ý vẫn chạy |

<!-- NGUON: backend/assistant-service/.../AssistantService.java (limit, CONVERSATION_TTL); AssistantController.java (Size max 1000); assistant-service/src/main/resources/application.yml (daily-limit); api-gateway application.yml (route assistant); recruitment-service/.../student/RecommendationService.java; GeminiEmbeddings.java -->

#### Quy tắc về xóa tài khoản và đánh giá dịch vụ

| Mã | Quy tắc | Mô tả |
|---|---|---|
| BR79 | Xóa tài khoản bằng mã xác nhận | Sinh viên và nhà tuyển dụng tự xóa tài khoản, không cần quản trị viên duyệt. Phải nhập lý do từ 10 đến 500 ký tự rồi nhập mã OTP 6 chữ số gửi về email. Tài khoản quản trị viên không xóa bằng chức năng này |
| BR80 | Điều kiện chưa cho xóa | Sinh viên còn công việc đang làm (hai bên chưa cùng xác nhận đã làm xong). Nhà tuyển dụng còn tin đang hiển thị, chờ duyệt hoặc chờ thanh toán, hoặc còn sinh viên đang làm việc. Tài khoản đang bị khóa. Mã ACCOUNT_BUSY kèm lý do. Kiểm tra cả lúc gửi mã lẫn lúc nhập mã |
| BR81 | Ẩn danh khi xóa | Xóa hồ sơ, CV, ảnh đại diện, số điện thoại, thông tin doanh nghiệp. Tên đổi thành 'Người dùng đã xóa' hoặc 'Doanh nghiệp đã xóa'. Đơn ứng tuyển đang chờ tự rút. Đánh giá đã viết, tin nhắn và giao dịch được giữ lại nhưng không chỉ ra là ai. Tài khoản không đăng nhập được, quản trị viên không mở khóa được |
| BR82 | Chặn đăng ký lại 90 ngày | Email và số điện thoại của tài khoản đã xóa không đăng ký lại được trong 90 ngày (mã RECENTLY_DELETED kèm ngày được đăng ký lại). Hệ thống chỉ giữ mã băm SHA-256 một chiều của email và số điện thoại (số điện thoại được chuẩn hóa nên 0905 và +84905 là một số), để chặn việc xóa tài khoản rồi tạo lại ngay nhằm né đánh giá hoặc xử lý vi phạm |
| BR83 | Đánh giá dịch vụ | Nhà tuyển dụng đánh giá đăng tin trả phí và gói mở khóa theo từng giao dịch, sinh viên và nhà tuyển dụng đánh giá trợ lý AI, sinh viên đánh giá gợi ý việc làm, mỗi dịch vụ dùng hằng ngày được đánh giá một lần mỗi ngày. Chấm 1 hoặc 2 sao phải nêu lý do từ 10 ký tự (COMMENT_REQUIRED). Quản trị viên xem điểm trung bình và nhận xét từng dịch vụ |

<!-- NGUON: backend/identity-service/.../account/AccountDeletionService.java, AccountBlockers.java, DeletedAccounts.java; identity-service/.../user/StudentProfile.java (anonymize), Company.java (anonymize); backend/moderation-service/.../rating/ServiceRatingService.java -->

## Yêu cầu chức năng / phi chức năng của ứng dụng

### Yêu cầu chức năng

Các yêu cầu chức năng được nhóm theo tác nhân. Mỗi yêu cầu có mã dạng FR cùng ký hiệu nhóm, kèm use case tương ứng (nếu có).

#### Chức năng dùng chung

| Mã | Yêu cầu | Use case |
|---|---|---|
| FR-CM01 | Đăng ký tài khoản sinh viên hoặc nhà tuyển dụng bằng email, mật khẩu | UC001 |
| FR-CM02 | Xác thực email bằng mã OTP gửi qua Brevo | UC002 |
| FR-CM03 | Đăng nhập, làm mới phiên và đăng xuất bằng JWT | UC003 |
| FR-CM04 | Quên mật khẩu bằng OTP qua email | UC004 |
| FR-CM05 | Đổi mật khẩu khi đang đăng nhập | UC005 |
| FR-CM06 | Xem thông báo ở cái chuông và nhận email cho việc quan trọng. Bật hoặc tắt email thông báo | UC027 |
| FR-CM07 | Nhắn tin giữa sinh viên và nhà tuyển dụng theo đơn ứng tuyển, tin nhắn và thông báo hiện tức thì qua WebSocket | UC028 |
| FR-CM08 | Hỏi đáp với trợ lý AI (Gemini) về tìm việc và tuyển dụng | UC029 |
| FR-CM09 | Hai bên cùng xác nhận đã làm xong, đánh giá lẫn nhau (ẩn tới khi cả hai viết xong), phản hồi và báo cáo đánh giá sai | UC030, UC031, UC032 |
| FR-CM10 | Tài khoản bị khóa nhắn tin giải trình với quản trị viên | Không có use case riêng |
| FR-CM11 | Tự xóa tài khoản bằng mã xác nhận qua email, ẩn danh dữ liệu và chặn đăng ký lại 90 ngày | Không có use case riêng |
| FR-CM12 | Đánh giá dịch vụ: đăng tin trả phí, gói mở khóa, trợ lý AI, gợi ý việc làm | Không có use case riêng |

Bảng: Yêu cầu chức năng dùng chung

#### Chức năng của sinh viên

| Mã | Yêu cầu | Use case |
|---|---|---|
| FR-SV01 | Quản lý hồ sơ cá nhân (ba loại Sinh viên, Đã tốt nghiệp, Tự do) và ảnh đại diện. Bật hoặc tắt cho nhà tuyển dụng tìm thấy hồ sơ | UC006 |
| FR-SV02 | Tải lên, xem, thay, xóa CV dạng PDF | UC007 |
| FR-SV03 | Tạo CV trực tuyến với 3 mẫu, xem trước, lưu nháp và xuất PDF | UC008 |
| FR-SV04 | Tìm việc theo từ khóa, ngành nghề, thành phố, lương, hình thức làm việc, ca, yêu cầu CV. Phân trang | UC009 |
| FR-SV05 | Tìm việc gần tôi trên bản đồ theo bán kính | UC010 |
| FR-SV06 | Xem việc làm phù hợp kèm điểm và lý do. Không quan tâm. Tùy chỉnh ca muốn làm | UC011 |
| FR-SV07 | Xem chi tiết tin, mức độ phù hợp với bản thân và ước tính thu nhập mỗi tuần | UC012 |
| FR-SV08 | Lưu việc làm và xem danh sách việc đã lưu | UC013 |
| FR-SV09 | Báo xấu tin tuyển dụng | UC014 |
| FR-SV10 | Ứng tuyển kèm lời nhắn và bản chụp CV | UC015 |
| FR-SV11 | Theo dõi trạng thái hồ sơ ứng tuyển | UC016 |
| FR-SV12 | Rút hồ sơ ứng tuyển kèm lý do | UC017 |
| FR-SV13 | Xem nhà tuyển dụng đã xem hồ sơ và lời mời ứng tuyển nhận được | Không có use case riêng |
| FR-SV14 | Bấm đã làm xong, đánh giá nhà tuyển dụng, xem đánh giá về mình | UC030, UC031 |

Bảng: Yêu cầu chức năng của sinh viên

#### Chức năng của nhà tuyển dụng

| Mã | Yêu cầu | Use case |
|---|---|---|
| FR-NTD01 | Quản lý hồ sơ doanh nghiệp, ảnh đại diện và gửi hồ sơ chờ xác minh | UC018 |
| FR-NTD02 | Đăng tin tuyển dụng chọn loại tin, ca, lương, số giờ mỗi ca, số buổi mỗi tuần, vị trí bản đồ, ngành học phù hợp, ảnh đính kèm. Xem phí và ước tính thu nhập ngay trên form | UC019 |
| FR-NTD03 | Thanh toán phí đăng tin qua mã QR payOS | UC020 |
| FR-NTD04 | Quản lý danh sách tin, lọc theo trạng thái | UC021 |
| FR-NTD05 | Sửa tin chờ duyệt, bị từ chối hoặc chờ thanh toán và gửi duyệt lại (tin đã thanh toán không sửa được) | UC022 |
| FR-NTD06 | Đóng tin tuyển dụng | UC023 |
| FR-NTD07 | Xem danh sách ứng viên, hồ sơ đầy đủ và CV của từng tin. Gắn trạng thái, tuyển dụng hoặc từ chối | UC024 |
| FR-NTD08 | Gửi email mời phỏng vấn qua Brevo | UC025 |
| FR-NTD09 | Theo dõi quá trình tuyển dụng: lượt xem, hồ sơ nhận được, tiến độ từng tin | UC026 |
| FR-NTD10 | Xác nhận hoàn thành công việc, đánh giá sinh viên, xem đánh giá của sinh viên về doanh nghiệp | UC030, UC031 |
| FR-NTD11 | Tìm ứng viên, xem hồ sơ chi tiết, mời ứng tuyển, mở khóa xem hồ sơ 24 giờ trả phí | Không có use case riêng |
| FR-NTD12 | Xem lịch sử thanh toán, tiếp tục thanh toán giao dịch đang chờ | Không có use case riêng |
| FR-NTD13 | Gửi góp ý và đề xuất ngành nghề, địa điểm mới cho quản trị viên | Không có use case riêng |

Bảng: Yêu cầu chức năng của nhà tuyển dụng

#### Chức năng của quản trị viên

| Mã | Yêu cầu | Use case |
|---|---|---|
| FR-QT01 | Xem, tìm kiếm, lọc danh sách người dùng | UC033 |
| FR-QT02 | Khóa, mở khóa tài khoản và khóa tin nhắn, bắt buộc nhập lý do khi khóa | UC034 |
| FR-QT03 | Xác minh hoặc từ chối hồ sơ nhà tuyển dụng | UC035 |
| FR-QT04 | Duyệt hoặc từ chối tin tuyển dụng, xem các mục nhà tuyển dụng đã sửa | UC036 |
| FR-QT05 | Gỡ tin vi phạm kèm lý do, tin bị đóng hẳn và không hoàn phí | UC037 |
| FR-QT06 | Xử lý báo xấu theo từng tin: gỡ tin hoặc bỏ qua | UC038 |
| FR-QT07 | Xử lý đánh giá bị báo cáo: gỡ hoặc giữ lại | UC039 |
| FR-QT08 | Quản lý danh mục ngành nghề và địa điểm | UC040 |
| FR-QT09 | Xem thống kê, báo cáo theo khoảng thời gian. Xuất CSV, in PDF | UC041 |
| FR-QT10 | Xem danh sách giao dịch, doanh thu, lọc theo trạng thái | Không có use case riêng |
| FR-QT11 | Tiếp nhận hoặc từ chối góp ý của nhà tuyển dụng, thêm danh mục từ góp ý | Không có use case riêng |
| FR-QT12 | Xem giải trình của tài khoản bị khóa và trả lời | Không có use case riêng |
| FR-QT13 | Xem danh sách tài khoản đã tự xóa kèm lý do | Không có use case riêng |
| FR-QT14 | Xem điểm trung bình và nhận xét đánh giá từng dịch vụ | Không có use case riêng |

Bảng: Yêu cầu chức năng của quản trị viên

### Yêu cầu phi chức năng

#### Hiệu năng

Yêu cầu: các trang chính phản hồi đủ nhanh khi dùng thực tế. Hiện trạng: các danh sách dài được phân trang (mỗi trang 10 dòng, kích thước trang tối đa 100), các danh sách chung của cả hệ thống được phân trang ở máy chủ. Redis dùng để đếm giới hạn yêu cầu, đếm lượt xem và hạn mức trong ngày. Yêu cầu tính vector Gemini cho gợi ý việc làm chạy ngầm, mở trang gợi ý không gọi Gemini. Nhóm chưa thực hiện bài đo tải chính thức nên báo cáo này không công bố số liệu thời gian phản hồi hay số người dùng đồng thời.

<!-- NGUON: backend/common-lib/.../web/Paging.java (MAX_SIZE); recruitment-service/.../student/GeminiEmbeddings.java, RecommendationService.java; docs/04-microservice.md mục 7 -->

#### Bảo mật

Bảo mật tài khoản và xác thực: mật khẩu băm bằng BCrypt. Access token JWT (thuật toán HS256) hiệu lực 15 phút, refresh token hiệu lực 7 ngày và xoay vòng. OTP có thời hạn, giới hạn số lần nhập và giãn cách gửi lại. Không để lộ email đã đăng ký.

Phân quyền: API Gateway kiểm tra token và phân quyền theo vai trò (RBAC) cho nhóm đường dẫn của sinh viên, nhà tuyển dụng, quản trị viên. Từng dịch vụ kiểm tra lại token và quyền trên dữ liệu của mình. Trạng thái khóa tài khoản được ghi vào Redis nên có hiệu lực ngay ở mọi dịch vụ.

Chống lạm dụng: Gateway giới hạn yêu cầu bằng Redis, theo người dùng hoặc địa chỉ IP, mức 20 yêu cầu mỗi giây cấp lại và tối đa 60 yêu cầu dồn dập với API thông thường. API đăng nhập, đăng ký, OTP và trợ lý AI giới hạn chặt hơn (1 yêu cầu mỗi giây, tối đa 10 yêu cầu dồn dập). Các giới hạn nghiệp vụ như 40 câu hỏi AI mỗi ngày, 10 hồ sơ ứng viên mỗi ngày bảo vệ chi phí và dữ liệu cá nhân của sinh viên.

Bảo vệ dữ liệu: đường dẫn nội bộ /internal/** giữa các dịch vụ không đi qua Gateway. File tải lên được kiểm tra loại bằng các byte đầu và giới hạn kích thước. Ảnh minh chứng chỉ những người có liên quan mới xem được. Khóa JWT, mật khẩu database, khóa Brevo, payOS, Gemini nằm trong cấu hình môi trường, không đưa lên Git.

Toàn vẹn dữ liệu: dùng transaction, ràng buộc UNIQUE (ví dụ mỗi sinh viên báo một tin một lần) và khóa bản ghi khi nhận ứng viên có giới hạn số lượng.

<!-- NGUON: backend/api-gateway/.../SecurityConfig.java; ResilienceConfig.java; application.yml; identity-service/.../auth/SessionService.java; docs/04-microservice.md mục 6; moderation-service/database/microservice/04_bao_xau.sql; recruitment-service/.../employer/EmployerService.java (findByIdForUpdate) -->

#### Tin cậy và khả dụng

Ngắt mạch: Gateway dùng Resilience4j, xét 20 lời gọi gần nhất, nếu từ 50 phần trăm trở lên bị lỗi thì mở mạch 10 giây và trả thông báo 'hệ thống đang bận'. Thời gian chờ mặc định 15 giây (trợ lý AI 90 giây). Lời gọi nội bộ giữa các dịch vụ đi qua lớp dùng chung có thời gian chờ và ngắt mạch.

Chịu lỗi một phần: mỗi dịch vụ giữ bản sao dữ liệu cần dùng nên khi một dịch vụ tạm ngừng, các dịch vụ khác vẫn chạy. Sự kiện chờ trong Kafka và được xử lý tiếp khi dịch vụ bật lại. Sự kiện chỉ phát sau khi ghi database thành công và bên nhận xử lý lặp lại được.

Dự phòng dịch vụ ngoài: khi Gemini lỗi, phần gợi ý quay về bảng từ khóa. Gửi email lỗi chỉ ghi log và thông báo ở cái chuông vẫn có.

Sao lưu: script deploy/sao_luu.sh chạy mỗi đêm, sao lưu database rồi đẩy bản sao ra Amazon S3 ngoài máy chủ, giữ 14 bản gần nhất. Tệp tải lên đã nằm sẵn trên Amazon S3 nên không cần sao lưu cùng máy chủ.

<!-- NGUON: backend/api-gateway/.../ResilienceConfig.java (dòng 55-70); common-lib/.../client/InternalClient.java; docs/04-microservice.md mục 4, 7; deploy/sao_luu.sh; docs/00-tong-quan.md -->

#### Khả dụng đa thiết bị và tương thích

Giao diện web React dùng Tailwind CSS, bố cục co giãn trên máy tính, máy tính bảng và điện thoại. Nhóm đã mở tự động các trang chính ở ba bề rộng 390, 768 và 1280 pixel để kiểm tra tràn ngang và lỗi, nhưng chưa kiểm thử trên thiết bị thật. Hỗ trợ chế độ sáng và tối. Hệ thống không có ứng dụng di động gốc. Tin nhắn và thông báo được đẩy tới trình duyệt tức thì qua WebSocket.

#### Bảo trì và vận hành

Mỗi dịch vụ là một module Maven độc lập, dùng chung thư viện common-lib (lỗi API, cấu hình bảo mật, sự kiện, lưu file, gọi nội bộ). Cấu trúc database do script SQL trong thư mục backend/init-scripts/microservice tạo ra, Hibernate không tự sửa cấu trúc. Hệ thống đóng gói bằng Docker: một Dockerfile dùng chung cho các dịch vụ Java và docker-compose.prod.yml chạy các container (PostgreSQL, Kafka, Redis, Eureka, API Gateway, 8 dịch vụ và Caddy cho tên miền API). Giao diện web triển khai riêng trên Vercel. Mỗi dịch vụ có điểm kiểm tra sức khỏe (health). Mỗi lần đẩy mã lên nhánh chính, GitHub Actions chạy kiểm thử và build, rồi cập nhật máy chủ tự động. Hệ thống chưa có giám sát tập trung, chỉ có health check của từng dịch vụ và nhật ký của container.

<!-- NGUON: docker-compose.prod.yml; backend/Dockerfile; backend/identity-service/src/main/resources/application.yml (ddl-auto none, management); frontend/package.json; docs/00-tong-quan.md -->

## Các chức năng chính cho ứng dụng (mục tiêu của ứng dụng)

Hệ thống gồm 41 use case thuộc ba tác nhân, tổng hợp theo nhóm trong bảng dưới đây. Ngoài ra hệ thống còn một số chức năng không vẽ thành use case riêng nhưng có trong ứng dụng, được ghi ở dòng cuối bảng.

| Nhóm | Chức năng chính | Use case |
|---|---|---|
| Tài khoản và xác thực | Đăng ký tài khoản. Xác thực email bằng OTP. Đăng nhập, đăng xuất. Quên mật khẩu. Đổi mật khẩu | UC001 đến UC005 |
| Hồ sơ và CV của sinh viên | Quản lý hồ sơ cá nhân. Đăng tải CV. Tạo CV trực tuyến | UC006 đến UC008 |
| Tìm việc của sinh viên | Tìm kiếm việc làm. Tìm việc gần tôi. Xem gợi ý việc làm thông minh | UC009 đến UC011 |
| Tin tuyển dụng và ứng tuyển (sinh viên) | Xem tin tuyển dụng. Lưu việc làm. Báo cáo tin vi phạm. Ứng tuyển việc làm. Theo dõi hồ sơ ứng tuyển. Hủy ứng tuyển | UC012 đến UC017 |
| Doanh nghiệp và tin tuyển dụng (nhà tuyển dụng) | Quản lý hồ sơ doanh nghiệp. Đăng tin tuyển dụng. Thanh toán phí đăng tin. Quản lý, sửa, đóng tin | UC018 đến UC023 |
| Xử lý hồ sơ và theo dõi (nhà tuyển dụng) | Duyệt hồ sơ ứng tuyển. Mời phỏng vấn qua email. Theo dõi quá trình tuyển dụng. Xác nhận hoàn thành công việc | UC024 đến UC026, UC030 |
| Giao tiếp và hỗ trợ | Xem thông báo. Nhắn tin trao đổi. Hỏi đáp với trợ lý AI | UC027 đến UC029 |
| Đánh giá | Xác nhận hoàn thành. Đánh giá hai chiều sau khi làm việc. Báo cáo đánh giá sai | UC030 đến UC032 |
| Quản trị người dùng | Quản lý người dùng. Khóa, mở khóa tài khoản. Xác minh nhà tuyển dụng | UC033 đến UC035 |
| Kiểm duyệt và danh mục | Kiểm duyệt tin. Gỡ tin vi phạm. Xử lý tin bị báo cáo. Xử lý khiếu nại về đánh giá. Quản lý ngành nghề, địa điểm | UC036 đến UC040 |
| Thống kê | Xem thống kê, báo cáo | UC041 |
| Chức năng không vẽ use case riêng | Tìm ứng viên và mời ứng tuyển. Mở khóa xem hồ sơ 24 giờ. Góp ý của nhà tuyển dụng và xử lý góp ý. Lịch sử thanh toán và xem giao dịch. Xuất CSV, in PDF thống kê. Tùy chỉnh gợi ý. Xem nhà tuyển dụng đã xem hồ sơ. Phản hồi đánh giá. Giải trình khi tài khoản bị khóa. Xóa tài khoản. Đánh giá dịch vụ | Mô tả trong luồng của use case gần nhất |

Bảng: Các chức năng chính của hệ thống

## Ứng dụng công nghệ lập trình WWW

### Kiến trúc hệ thống

#### Frontend (Presentation Layer)

Tầng giao diện là ứng dụng web một trang (SPA) viết bằng React 19, TypeScript, Vite 8 và Tailwind CSS 4. Điều hướng bằng React Router, gọi API bằng Axios, trạng thái đăng nhập và việc đã lưu quản lý bằng Context API. Bản đồ dùng Leaflet với nền OpenStreetMap, tìm địa chỉ bằng Photon. Mã QR thanh toán vẽ bằng thư viện qrcode.react. Tin nhắn và thông báo nhận tức thì qua kết nối WebSocket (STOMP trên SockJS). Giao diện được lưu và phân phối bởi Vercel, gọi thẳng tới API qua một tên miền riêng. Các trang chia theo vai trò: công khai, đăng nhập, sinh viên, nhà tuyển dụng, quản trị viên.

#### Backend (Business Layer)

Tầng nghiệp vụ gồm tám dịch vụ Spring Boot: identity-service (tài khoản, hồ sơ, CV), recruitment-service (tin tuyển dụng, tìm việc, ứng tuyển, gợi ý, tìm ứng viên, thống kê), chat-service (nhắn tin), notification-service (thông báo, email), payment-service (thanh toán payOS), review-service (đánh giá), moderation-service (báo xấu, góp ý) và assistant-service (trợ lý AI). Các dịch vụ đăng ký với Eureka và đứng sau API Gateway. Mỗi dịch vụ phân lớp Controller, Service, Repository.

#### Tầng dữ liệu (Data Layer)

Một máy chủ PostgreSQL 18 với database viecsv, mỗi dịch vụ sở hữu một schema riêng (identity, recruitment, chat, notification, payment, review, moderation. Assistant-service không có database). Không có khóa ngoại giữa hai schema: dịch vụ cần dữ liệu của dịch vụ khác thì giữ bản sao cập nhật qua sự kiện hoặc hỏi qua REST nội bộ. Redis lưu bộ đếm giới hạn yêu cầu, hạn mức theo ngày, lọc lượt xem và danh sách tài khoản bị khóa. File CV, ảnh đại diện, ảnh tin tuyển dụng và ảnh minh chứng lưu trên Amazon S3 qua interface FileStorage (một lớp cài đặt lưu lên S3, đổi nơi lưu không phải sửa mã nghiệp vụ).

#### Tích hợp dịch vụ (Integration Layer)

Giao tiếp bất đồng bộ giữa các dịch vụ dùng Apache Kafka (các chủ đề như identity.user, identity.student, identity.company, recruitment.city, recruitment.work, payment.paid, notification.requested, email.requested). Giao tiếp đồng bộ dùng REST nội bộ qua lớp InternalClient (hỏi Eureka, có thời gian chờ và ngắt mạch). Dịch vụ bên ngoài gồm Brevo (email), payOS (thanh toán VietQR), Google Gemini (trợ lý AI và so khớp ngữ nghĩa) và OpenStreetMap, Photon (bản đồ). Phần backend nằm sau Caddy, tự lấy HTTPS cho tên miền API và chuyển các yêu cầu /api, /ws tới API Gateway. API Gateway bật CORS cho địa chỉ giao diện trên Vercel. Kênh WebSocket do chat-service và notification-service cung cấp, trình duyệt kết nối thẳng tới tên miền API để không bị bộ chuyển tiếp của Vercel cắt.

<!-- NGUON: docs/04-microservice.md mục 1-5; docker-compose.prod.yml; frontend/package.json; backend/pom.xml -->

### Công nghệ áp dụng

#### Backend

Java 21, Spring Boot 4.0.8, Spring Cloud 2025.1.3 (Gateway, Netflix Eureka, bộ ngắt mạch Resilience4j), Spring Security (OAuth2 Resource Server, JWT), Spring Data JPA và Hibernate, Spring Kafka, Spring Data Redis, Spring WebSocket (STOMP), AWS SDK cho Amazon S3. Thư viện OpenHTMLtoPDF để tạo PDF cho CV. Xây dựng bằng Maven.

#### Frontend

React 19, TypeScript, Vite 8, Tailwind CSS 4, React Router 7, Axios, Leaflet và react-leaflet, lottie-web (hoạt ảnh), lucide-react (biểu tượng), qrcode.react. Kiểm tra mã bằng oxlint.

#### Hạ tầng và dịch vụ

PostgreSQL 18, Redis 7, Apache Kafka 3.9, Docker và Docker Compose, Caddy. Triển khai: giao diện trên Vercel, backend và cơ sở dữ liệu trên một máy Amazon EC2 8 GB vùng Singapore, tệp tải lên và bản sao lưu trên Amazon S3, tích hợp và triển khai liên tục bằng GitHub Actions. Dịch vụ ngoài: Brevo, payOS, Google Gemini.

#### API và giao tiếp

Giao diện gọi REST dạng JSON qua API Gateway với tiền tố /api, kèm tiêu đề Bearer JWT. Các lỗi nghiệp vụ trả về mã lỗi và thông báo tiếng Việt chuẩn hóa từ lớp xử lý lỗi dùng chung ở common-lib.

<!-- NGUON: backend/pom.xml (spring-boot-starter-parent 4.0.8, spring-cloud.version 2025.1.3, java.version 21); backend/*/pom.xml; frontend/package.json; docker-compose.prod.yml (postgres:18-alpine, redis:7-alpine, apache/kafka:3.9.1) -->

### Tính năng kỹ thuật nổi bật

- Kiến trúc Microservices hướng sự kiện: tám dịch vụ trao đổi sự kiện qua Kafka, mỗi dịch vụ một schema, nhận sự kiện lặp lại không gây sai.
- API Gateway tập trung: kiểm tra JWT, phân quyền theo vai trò, giới hạn yêu cầu bằng Redis, ngắt mạch, chia tải qua Eureka.
- Thanh toán trực tuyến qua payOS bằng mã VietQR, tiền về thì sự kiện payment.paid làm tin hiển thị. Áp dụng cho cả phí đăng tin và gói mở khóa xem hồ sơ 24 giờ.
- Gợi ý việc làm thông minh có AI: Gemini biến ngành học, kỹ năng và nội dung tin thành vector để so độ gần theo nghĩa, kèm cơ chế tự quay về bảng từ khóa khi AI không dùng được.
- Trợ lý AI dùng công cụ chỉ đọc để tra dữ liệu thật, có giới hạn hạn mức mỗi ngày.
- Toàn vẹn khi nhận ứng viên: khóa dòng tin trong transaction để không nhận vượt số lượng.
- Tạo CV trực tuyến: cùng một HTML dùng cho bản xem trước và file PDF, nhúng phông tiếng Việt.
- Đánh giá hai chiều có hai bên cùng xác nhận đã làm xong, đánh giá ẩn tới khi cả hai viết xong, chấm thấp phải kèm ảnh minh chứng, có phản hồi và báo cáo.
- Xóa tài khoản bằng mã xác nhận, ẩn danh dữ liệu và chặn đăng ký lại 90 ngày bằng mã băm một chiều.
- Tin nhắn và thông báo tức thì qua WebSocket, tệp lưu trên Amazon S3, triển khai giao diện trên Vercel và backend trên Amazon EC2, tích hợp và triển khai liên tục bằng GitHub Actions.
- Việc gần tôi trên bản đồ, gom các ghim trùng vị trí.
- Đóng gói Docker, chạy toàn bộ backend bằng một tệp Docker Compose.

### Lý do chọn công nghệ

#### Backend: Spring Boot

Spring Boot có hệ sinh thái trưởng thành cho Microservices (Gateway, Eureka, Security, Kafka, bộ ngắt mạch), giúp nhóm tập trung vào nghiệp vụ. Java 21 ổn định và nhóm đã quen. Tách tám dịch vụ theo miền nghiệp vụ giúp mỗi phần có ranh giới dữ liệu rõ, đồng thời giữ tin tuyển dụng và ứng tuyển chung một dịch vụ để bảo toàn transaction khi nhận ứng viên.

#### Frontend: React

React cùng Vite cho trải nghiệm trang đơn nhanh, có nhiều thư viện sẵn (bản đồ, mã QR). Tailwind CSS giúp xây dựng giao diện co giãn nhất quán trên nhiều thiết bị và hỗ trợ chế độ sáng, tối.

#### Cơ sở dữ liệu và bộ nhớ đệm

PostgreSQL phù hợp dữ liệu quan hệ có ràng buộc (UNIQUE, khóa ngoại trong cùng schema, khóa bản ghi) mà nghiệp vụ tuyển dụng cần. Redis xử lý nhanh các dữ liệu tạm có thời hạn như bộ đếm giới hạn yêu cầu, hạn mức theo ngày và lọc lượt xem.

#### Kafka và dịch vụ tích hợp

Kafka tách các dịch vụ khỏi nhau: thông báo, email, đánh giá, thanh toán xử lý bất đồng bộ nên một dịch vụ tạm dừng không kéo theo cả hệ thống. payOS cho phép nhận tiền qua mã VietQR vào thẳng tài khoản ngân hàng của nhóm. Brevo gửi email OTP và thông báo mà nhóm không phải tự vận hành máy chủ thư. Gemini hiểu tiếng Việt tốt và có gói miễn phí để thử nghiệm.

## Sơ đồ phân cấp chức năng của ứng dụng

Sơ đồ phân cấp chức năng gồm nhóm chức năng chung và ba nhóm theo tác nhân, mỗi nhóm liệt kê các chức năng chính, kể cả các chức năng không vẽ thành use case riêng như tìm ứng viên, góp ý và lịch sử thanh toán.

![Sơ đồ chức năng của hệ thống](hinh/chuc-nang-phan-cap)

<!-- NGUON: docs/khoa-luan/hinh/chuc-nang-phan-cap.json; HUONG-DAN-AGENT.md mục 3 (danh sách use case); frontend/src/pages/** -->
