## Sơ đồ Use case

### Mô hình Use case

Các sơ đồ use case dưới đây vẽ theo UML với ranh giới hệ thống ViệcSV. Sơ đồ tổng quát thể hiện ba tác nhân (Sinh viên, Nhà tuyển dụng, Quản trị viên) và các chức năng chính theo mô tả đề tài. Bảy sơ đồ tiếp theo chi tiết từng phân hệ với đầy đủ 41 use case, kèm các quan hệ «include» và «extend». Mã use case (UC001 đến UC041) được dùng thống nhất trong toàn bộ báo cáo.

![Sơ đồ use case tổng quát của hệ thống](hinh/usecase-tong-quat)

#### Sơ đồ use case phân hệ xác thực và tài khoản

Phân hệ gồm đăng ký, xác thực email bằng OTP, đăng nhập, quên mật khẩu và đổi mật khẩu. UC001 và UC004 cùng «include» UC002. UC004 «extend» UC003. Brevo là tác nhân phụ của UC002 vì gửi mã OTP qua email.

![Sơ đồ use case phân hệ xác thực và tài khoản](hinh/usecase-xac-thuc-tai-khoan)

| Mã | Tên use case | Tác nhân | Mô tả ngắn |
|---|---|---|---|
| UC001 | Đăng ký tài khoản | Sinh viên, Nhà tuyển dụng | Cho phép khách tạo tài khoản bằng cách chọn vai trò (sinh viên hoặc nhà tuyển dụng), nhập họ tên, email, số điện thoại, mật khẩu, đồng ý điều khoản rồi xác thực email bằng mã OTP. Email trường (.edu.vn, .udn.vn) được gắn huy hiệu Sinh viên, email hoặc số điện thoại của tài khoản đã xóa trong 90 ngày bị từ chối |
| UC002 | Xác thực email bằng OTP | Brevo (tác nhân phụ) | Gửi mã OTP đến email qua Brevo và kiểm tra mã người dùng nhập (hết hạn, giới hạn số lần nhập sai, giới hạn gửi lại, dùng một lần) |
| UC003 | Đăng nhập, đăng xuất | Sinh viên, Nhà tuyển dụng, Quản trị viên | Đăng nhập bằng email và mật khẩu để nhận access token và refresh token |
| UC004 | Quên mật khẩu | Sinh viên, Nhà tuyển dụng | Nhập email, xác thực bằng mã OTP rồi đặt mật khẩu mới |
| UC005 | Đổi mật khẩu | Sinh viên, Nhà tuyển dụng, Quản trị viên | Người dùng đang đăng nhập nhập mật khẩu cũ và mật khẩu mới để đổi mật khẩu |
Bảng: Các use case của phân hệ xác thực và tài khoản

#### Sơ đồ use case phân hệ hồ sơ và CV

Sinh viên quản lý hồ sơ cá nhân. Việc đăng tải CV dạng PDF và tạo CV trực tuyến là hai chức năng mở rộng («extend») của UC006.

![Sơ đồ use case phân hệ hồ sơ và CV](hinh/usecase-ho-so-cv)

| Mã | Tên use case | Tác nhân | Mô tả ngắn |
|---|---|---|---|
| UC006 | Quản lý hồ sơ cá nhân | Sinh viên | Xem và cập nhật hồ sơ sinh viên (đủ mọi mục: số điện thoại, ngày sinh, thành phố, giới thiệu, kỹ năng, và trường, ngành, năm theo loại tài khoản Sinh viên, Đã tốt nghiệp, Tự do), đổi hoặc xóa ảnh đại diện, bật hoặc tắt việc cho nhà tuyển dụng tìm thấy hồ sơ |
| UC007 | Đăng tải CV | Sinh viên | Tải lên, xem, thay hoặc xóa tệp CV dạng PDF (tối đa 5 MB) |
| UC008 | Tạo CV trực tuyến | Sinh viên | Chọn một trong ba mẫu, điền nội dung (tự điền sẵn từ hồ sơ), xem trước, lưu nháp, tải PDF hoặc đặt làm CV hiện tại |
Bảng: Các use case của phân hệ hồ sơ và CV

#### Sơ đồ use case phân hệ tìm việc và ứng tuyển

Phân hệ mô tả hành trình của sinh viên từ tìm việc, xem tin đến ứng tuyển và theo dõi hồ sơ. OpenStreetMap/Photon hỗ trợ tìm việc gần tôi. Gemini hỗ trợ so độ gần ngành học khi gợi ý việc làm.

![Sơ đồ use case phân hệ tìm việc và ứng tuyển](hinh/usecase-tim-viec-ung-tuyen)

| Mã | Tên use case | Tác nhân | Mô tả ngắn |
|---|---|---|---|
| UC009 | Tìm kiếm việc làm | Sinh viên | Tìm tin tuyển dụng theo từ khóa, ngành nghề, thành phố, mức lương, hình thức làm việc, yêu cầu CV |
| UC010 | Tìm việc gần tôi | Sinh viên, OpenStreetMap/Photon (tác nhân phụ) | Tìm tin trong bán kính quanh vị trí hiện tại hoặc điểm chọn trên bản đồ (tìm địa chỉ bằng Photon), sắp gần nhất trước |
| UC011 | Xem gợi ý việc làm thông minh | Sinh viên, Gemini (tác nhân phụ) | Xem danh sách việc làm phù hợp kèm tỉ lệ phù hợp và lý do (hợp ngành học, cùng thành phố, đúng ca) |
| UC012 | Xem tin tuyển dụng | Sinh viên | Xem chi tiết tin (mô tả, yêu cầu, lương, ca làm, bản đồ, thông tin công ty, việc tương tự, mức độ phù hợp với bản thân) |
| UC013 | Lưu việc làm | Sinh viên | Lưu hoặc bỏ lưu tin tuyển dụng để xem lại trong mục Việc đã lưu |
| UC014 | Báo cáo tin vi phạm | Sinh viên | Nhập lý do (10 đến 1000 ký tự) để báo xấu một tin tuyển dụng gửi quản trị viên |
| UC015 | Ứng tuyển việc làm | Sinh viên | Nộp hồ sơ vào tin tuyển dụng, tự đính kèm bản chụp CV hiện tại |
| UC016 | Theo dõi hồ sơ ứng tuyển | Sinh viên | Xem danh sách hồ sơ đã nộp kèm trạng thái (đã ứng tuyển, đã xem, đã xem xét, đã phỏng vấn, được nhận, chưa phù hợp) và xem nhà tuyển dụng nào đã xem hồ sơ |
| UC017 | Hủy ứng tuyển (rút hồ sơ) | Sinh viên | Rút hồ sơ chưa có kết quả kèm lý do |
Bảng: Các use case của phân hệ tìm việc và ứng tuyển

#### Sơ đồ use case phân hệ doanh nghiệp và tin tuyển dụng

Phân hệ dành cho nhà tuyển dụng: hồ sơ doanh nghiệp, đăng và quản lý tin, thanh toán phí qua payOS, duyệt hồ sơ, mời phỏng vấn qua email (Brevo) và theo dõi tuyển dụng.

![Sơ đồ use case phân hệ doanh nghiệp và tin tuyển dụng](hinh/usecase-doanh-nghiep-tin)

| Mã | Tên use case | Tác nhân | Mô tả ngắn |
|---|---|---|---|
| UC018 | Quản lý hồ sơ doanh nghiệp | Nhà tuyển dụng | Cập nhật thông tin doanh nghiệp (tên, địa chỉ, thành phố, người phụ trách, số điện thoại, mã số thuế), ảnh đại diện và gửi hồ sơ để quản trị viên xác minh |
| UC019 | Đăng tin tuyển dụng | Nhà tuyển dụng | Nhập nội dung tin (ngành nghề, lương, ca làm, số giờ mỗi ca, số buổi mỗi tuần, số lượng, hạn nộp, vị trí bản đồ, hình thức làm việc, yêu cầu CV, ngành học phù hợp, ảnh) và chọn loại tin (thường, nổi bật, tuyển gấp), xem phí và ước tính thu nhập ngay trên form |
| UC020 | Thanh toán phí đăng tin | Nhà tuyển dụng, payOS (tác nhân phụ) | Tạo mã VietQR qua payOS để trả phí sau khi tin được duyệt |
| UC021 | Quản lý tin tuyển dụng | Nhà tuyển dụng | Xem danh sách tin của doanh nghiệp theo trạng thái, số hồ sơ, tiến độ nhận người |
| UC022 | Sửa tin tuyển dụng | Nhà tuyển dụng | Sửa nội dung tin chưa thanh toán (chờ duyệt, bị từ chối, chờ thanh toán) |
| UC023 | Đóng tin tuyển dụng | Nhà tuyển dụng | Đóng tin không nhận hồ sơ nữa |
| UC024 | Duyệt hồ sơ ứng tuyển | Nhà tuyển dụng | Xem hồ sơ và CV ứng viên của từng tin, lọc theo trạng thái, gắn trạng thái đã xem xét, đã phỏng vấn, tuyển dụng hoặc từ chối |
| UC025 | Mời phỏng vấn qua email | Nhà tuyển dụng, Brevo (tác nhân phụ) | Soạn thư từ mẫu điền sẵn và gửi qua Brevo tới email sinh viên |
| UC026 | Theo dõi quá trình tuyển dụng | Nhà tuyển dụng | Xem lượt xem tin, số hồ sơ nhận được theo ngày, tiến độ nhận người và hạn nộp của từng tin đang tuyển |
Bảng: Các use case của phân hệ doanh nghiệp và tin tuyển dụng

#### Sơ đồ use case phân hệ thông báo, nhắn tin và trợ lý AI

Ba chức năng dùng chung của sinh viên và nhà tuyển dụng. Brevo gửi email thông báo, Gemini trả lời câu hỏi của trợ lý AI.

![Sơ đồ use case phân hệ thông báo, nhắn tin và trợ lý AI](hinh/usecase-thong-bao-nhan-tin-ai)

| Mã | Tên use case | Tác nhân | Mô tả ngắn |
|---|---|---|---|
| UC027 | Xem thông báo | Sinh viên, Nhà tuyển dụng, Brevo (tác nhân phụ) | Xem thông báo ở biểu tượng chuông, đánh dấu đã xem, mở đúng trang liên quan |
| UC028 | Nhắn tin trao đổi | Sinh viên, Nhà tuyển dụng | Trao đổi tin nhắn giữa sinh viên và nhà tuyển dụng qua đơn ứng tuyển, tin hiện tức thì qua WebSocket |
| UC029 | Hỏi đáp với trợ lý AI | Sinh viên, Nhà tuyển dụng, Gemini (tác nhân phụ) | Hỏi trợ lý Gemini để tìm tin đang tuyển, xem chi tiết tin, tư vấn theo hồ sơ |
Bảng: Các use case của phân hệ thông báo, nhắn tin và trợ lý AI

#### Sơ đồ use case phân hệ đánh giá

Khi sinh viên làm xong, hai bên (nhà tuyển dụng và sinh viên) cùng xác nhận hoàn thành công việc rồi đánh giá lẫn nhau. Người bị đánh giá xem, phản hồi và có thể báo cáo đánh giá sai («extend» UC031).

![Sơ đồ use case phân hệ đánh giá](hinh/usecase-danh-gia)

| Mã | Tên use case | Tác nhân | Mô tả ngắn |
|---|---|---|---|
| UC030 | Xác nhận hoàn thành công việc | Nhà tuyển dụng, Sinh viên | Một bên bấm đã làm xong, bên kia có 7 ngày để bấm theo (quá hạn tự xác nhận), rồi hai bên được đánh giá nhau |
| UC031 | Đánh giá sau khi làm việc | Nhà tuyển dụng, Sinh viên | Nhà tuyển dụng đánh giá sinh viên, sinh viên đánh giá nhà tuyển dụng. Chấm 1 đến 5 sao, hai tiêu chí và nhận xét, đánh giá ẩn tới khi cả hai viết xong |
| UC032 | Báo cáo đánh giá sai | Sinh viên, Nhà tuyển dụng | Người bị đánh giá báo cáo đánh giá từ 3 sao trở xuống không đúng sự thật, nêu lý do (10 đến 1000 ký tự) và gửi tối đa 3 ảnh minh chứng |
Bảng: Các use case của phân hệ đánh giá

#### Sơ đồ use case phân hệ quản trị hệ thống

Các chức năng của quản trị viên: quản lý người dùng, xác minh nhà tuyển dụng, kiểm duyệt tin, xử lý báo cáo và khiếu nại, quản lý danh mục và xem thống kê.

![Sơ đồ use case phân hệ quản trị hệ thống](hinh/usecase-quan-tri)

| Mã | Tên use case | Tác nhân | Mô tả ngắn |
|---|---|---|---|
| UC033 | Quản lý người dùng | Quản trị viên | Xem, tìm kiếm danh sách sinh viên và nhà tuyển dụng, xem chi tiết tài khoản |
| UC034 | Khóa, mở khóa tài khoản | Quản trị viên | Khóa tài khoản kèm lý do bắt buộc (tối thiểu 5 ký tự) hoặc mở khóa |
| UC035 | Xác minh nhà tuyển dụng | Quản trị viên | Xem hồ sơ doanh nghiệp đã đủ thông tin và duyệt xác minh hoặc từ chối kèm lý do |
| UC036 | Kiểm duyệt tin tuyển dụng | Quản trị viên | Xem tin chờ duyệt (kèm các mục nhà tuyển dụng đã sửa) để duyệt hoặc từ chối kèm lý do |
| UC037 | Gỡ tin vi phạm | Quản trị viên | Gỡ tin vi phạm kèm lý do (5 đến 500 ký tự), tin bị đóng hẳn và phí đã thanh toán không hoàn lại |
| UC038 | Xử lý tin bị báo cáo | Quản trị viên | Xem tin bị báo xấu theo từng tin kèm các lượt báo |
| UC039 | Xử lý khiếu nại về đánh giá | Quản trị viên | Xem đánh giá bị báo cáo kèm ảnh minh chứng |
| UC040 | Quản lý ngành nghề, địa điểm | Quản trị viên | Thêm, đổi tên, xóa ngành nghề và thành phố (không xóa được mục đang được dùng) |
| UC041 | Xem thống kê, báo cáo | Quản trị viên | Xem số liệu theo khoảng thời gian (tin đăng, lượt ứng tuyển, người dùng, doanh thu), phân bố theo ngành nghề, địa điểm |
Bảng: Các use case của phân hệ quản trị hệ thống

#### Bảng tổng hợp các use case

| ID | Tên use case | Mô tả ngắn gọn | Phân hệ | Tác nhân |
|---|---|---|---|---|
| UC001 | Đăng ký tài khoản | Cho phép khách tạo tài khoản bằng cách chọn vai trò (sinh viên hoặc nhà tuyển dụng), nhập họ tên, email, số điện thoại, mật khẩu rồi xác thực email bằng mã OTP. Hệ thống gán ngẫu nhiên một hình đại diện có sẵn, đồng ý điều khoản là bắt buộc. | Xác thực và tài khoản | Sinh viên, Nhà tuyển dụng |
| UC002 | Xác thực email bằng OTP | Gửi mã OTP đến email qua Brevo và kiểm tra mã người dùng nhập (hết hạn, giới hạn số lần nhập sai, giới hạn gửi lại, dùng một lần). Được đăng ký và quên mật khẩu gọi tới. | Xác thực và tài khoản | Brevo (tác nhân phụ) |
| UC003 | Đăng nhập, đăng xuất | Đăng nhập bằng email và mật khẩu để nhận access token và refresh token. Làm mới phiên bằng refresh token. Đăng xuất để thu hồi token. | Xác thực và tài khoản | Sinh viên, Nhà tuyển dụng, Quản trị viên |
| UC004 | Quên mật khẩu | Nhập email, xác thực bằng mã OTP rồi đặt mật khẩu mới. Sau khi đặt lại, các thiết bị đang đăng nhập bị đăng xuất. | Xác thực và tài khoản | Sinh viên, Nhà tuyển dụng |
| UC005 | Đổi mật khẩu | Người dùng đang đăng nhập nhập mật khẩu cũ và mật khẩu mới để đổi mật khẩu. Các thiết bị khác bị đăng xuất. | Xác thực và tài khoản | Sinh viên, Nhà tuyển dụng, Quản trị viên |
| UC006 | Quản lý hồ sơ cá nhân | Xem và cập nhật hồ sơ sinh viên (đủ mọi mục: số điện thoại, ngày sinh, thành phố, giới thiệu, kỹ năng, và trường, ngành, năm theo loại tài khoản Sinh viên, Đã tốt nghiệp, Tự do), đổi hoặc xóa ảnh đại diện, bật hoặc tắt việc cho nhà tuyển dụng tìm thấy hồ sơ. | Hồ sơ và CV | Sinh viên |
| UC007 | Đăng tải CV | Tải lên, xem, thay hoặc xóa tệp CV dạng PDF (tối đa 5 MB). Hệ thống kiểm tra đúng định dạng PDF. | Hồ sơ và CV | Sinh viên |
| UC008 | Tạo CV trực tuyến | Chọn một trong ba mẫu, điền nội dung (tự điền sẵn từ hồ sơ), xem trước, lưu nháp, tải PDF hoặc đặt làm CV hiện tại. | Hồ sơ và CV | Sinh viên |
| UC009 | Tìm kiếm việc làm | Tìm tin tuyển dụng theo từ khóa, ngành nghề, thành phố, mức lương, hình thức làm việc, yêu cầu CV. Sắp xếp và phân trang kết quả. | Tìm việc và ứng tuyển | Sinh viên |
| UC010 | Tìm việc gần tôi | Tìm tin trong bán kính quanh vị trí hiện tại hoặc điểm chọn trên bản đồ (tìm địa chỉ bằng Photon), sắp gần nhất trước. | Tìm việc và ứng tuyển | Sinh viên, OpenStreetMap/Photon (tác nhân phụ) |
| UC011 | Xem gợi ý việc làm thông minh | Xem danh sách việc làm phù hợp kèm tỉ lệ phù hợp và lý do (hợp ngành học, cùng thành phố, đúng ca). Tùy chỉnh ca muốn làm, bấm "Không quan tâm". Độ gần ngành học được so bằng Gemini. | Tìm việc và ứng tuyển | Sinh viên, Gemini (tác nhân phụ) |
| UC012 | Xem tin tuyển dụng | Xem chi tiết tin (mô tả, yêu cầu, lương, ca làm, bản đồ, thông tin công ty, việc tương tự, mức độ phù hợp với bản thân). | Tìm việc và ứng tuyển | Sinh viên |
| UC013 | Lưu việc làm | Lưu hoặc bỏ lưu tin tuyển dụng để xem lại trong mục Việc đã lưu. | Tìm việc và ứng tuyển | Sinh viên |
| UC014 | Báo cáo tin vi phạm | Nhập lý do (10 đến 1000 ký tự) để báo xấu một tin tuyển dụng gửi quản trị viên. Mỗi sinh viên báo một tin một lần. | Tìm việc và ứng tuyển | Sinh viên |
| UC015 | Ứng tuyển việc làm | Nộp hồ sơ vào tin tuyển dụng, tự đính kèm bản chụp CV hiện tại. Hệ thống kiểm tra hồ sơ đã đủ thông tin, CV (nếu tin yêu cầu), tin còn nhận hồ sơ và chưa ứng tuyển trước đó. | Tìm việc và ứng tuyển | Sinh viên |
| UC016 | Theo dõi hồ sơ ứng tuyển | Xem danh sách hồ sơ đã nộp kèm trạng thái (đã ứng tuyển, đã xem, đã xem xét, đã phỏng vấn, được nhận, chưa phù hợp) và xem nhà tuyển dụng nào đã xem hồ sơ. | Tìm việc và ứng tuyển | Sinh viên |
| UC017 | Hủy ứng tuyển (rút hồ sơ) | Rút hồ sơ chưa có kết quả kèm lý do. Nhà tuyển dụng được báo, hồ sơ biến khỏi danh sách ứng viên. Mỗi tin chỉ rút một lần. | Tìm việc và ứng tuyển | Sinh viên |
| UC018 | Quản lý hồ sơ doanh nghiệp | Cập nhật thông tin doanh nghiệp (tên, địa chỉ, thành phố, người phụ trách, số điện thoại, mã số thuế), ảnh đại diện và gửi hồ sơ để quản trị viên xác minh. | Doanh nghiệp và tin tuyển dụng | Nhà tuyển dụng |
| UC019 | Đăng tin tuyển dụng | Nhập nội dung tin (ngành nghề, lương, ca làm, số giờ mỗi ca, số buổi mỗi tuần, số lượng, hạn nộp, vị trí bản đồ, hình thức làm việc, yêu cầu CV, ngành học phù hợp, ảnh) và chọn loại tin (thường, nổi bật, tuyển gấp), xem phí và ước tính thu nhập ngay trên form. Tin chờ quản trị viên duyệt. | Doanh nghiệp và tin tuyển dụng | Nhà tuyển dụng |
| UC020 | Thanh toán phí đăng tin | Tạo mã VietQR qua payOS để trả phí sau khi tin được duyệt. Hệ thống nhận kết quả, tin hiển thị khi thanh toán thành công. Tin thường đầu tiên được miễn phí. | Doanh nghiệp và tin tuyển dụng | Nhà tuyển dụng, payOS (tác nhân phụ) |
| UC021 | Quản lý tin tuyển dụng | Xem danh sách tin của doanh nghiệp theo trạng thái, số hồ sơ, tiến độ nhận người. Thanh toán tiếp tin chờ thanh toán và xem lịch sử thanh toán. | Doanh nghiệp và tin tuyển dụng | Nhà tuyển dụng |
| UC022 | Sửa tin tuyển dụng | Sửa nội dung tin chưa thanh toán. Tin quay về chờ duyệt. Tin đã thanh toán hoặc đã dùng lượt miễn phí không sửa được nữa. | Doanh nghiệp và tin tuyển dụng | Nhà tuyển dụng |
| UC023 | Đóng tin tuyển dụng | Đóng tin không nhận hồ sơ nữa. Tin đang chờ thanh toán thì hủy luôn mã thanh toán. | Doanh nghiệp và tin tuyển dụng | Nhà tuyển dụng |
| UC024 | Duyệt hồ sơ ứng tuyển | Xem hồ sơ và CV ứng viên của từng tin, lọc theo trạng thái, gắn trạng thái đã xem xét, đã phỏng vấn, tuyển dụng hoặc từ chối. Tìm ứng viên và mời ứng tuyển. | Doanh nghiệp và tin tuyển dụng | Nhà tuyển dụng |
| UC025 | Mời phỏng vấn qua email | Soạn thư từ mẫu điền sẵn và gửi qua Brevo tới email sinh viên. Mỗi hồ sơ gửi lại cách nhau tối thiểu 10 phút. | Doanh nghiệp và tin tuyển dụng | Nhà tuyển dụng, Brevo (tác nhân phụ) |
| UC026 | Theo dõi quá trình tuyển dụng | Xem lượt xem tin, số hồ sơ nhận được theo ngày, tiến độ nhận người và hạn nộp của từng tin đang tuyển. | Doanh nghiệp và tin tuyển dụng | Nhà tuyển dụng |
| UC027 | Xem thông báo | Xem thông báo ở biểu tượng chuông, đánh dấu đã xem, mở đúng trang liên quan. Nhận email cho việc quan trọng và tự bật hoặc tắt email. | Thông báo, nhắn tin, trợ lý AI | Sinh viên, Nhà tuyển dụng, Brevo (tác nhân phụ) |
| UC028 | Nhắn tin trao đổi | Trao đổi tin nhắn giữa sinh viên và nhà tuyển dụng qua đơn ứng tuyển. Xem số tin chưa đọc. Tin hiện tức thì qua WebSocket. | Thông báo, nhắn tin, trợ lý AI | Sinh viên, Nhà tuyển dụng |
| UC029 | Hỏi đáp với trợ lý AI | Hỏi trợ lý Gemini để tìm tin đang tuyển, xem chi tiết tin, tư vấn theo hồ sơ. Có giới hạn số câu mỗi ngày, bắt đầu cuộc hỏi mới. | Thông báo, nhắn tin, trợ lý AI | Sinh viên, Nhà tuyển dụng, Gemini (tác nhân phụ) |
| UC030 | Xác nhận hoàn thành công việc | Việc làm bao lâu cũng được. Nhà tuyển dụng hoặc sinh viên bấm 'Đã làm xong' trước thì bên kia có 7 ngày để bấm theo, quá hạn tự coi như đã xác nhận. Sau đó hai bên có 7 ngày để đánh giá nhau. | Đánh giá | Nhà tuyển dụng, Sinh viên |
| UC031 | Đánh giá sau khi làm việc | Chấm 1 đến 5 sao, hai tiêu chí và nhận xét. Chấm 1 đến 2 sao phải có nhận xét tối thiểu 30 ký tự (phải kèm ảnh minh chứng). Đánh giá ẩn tới khi cả hai bên viết xong, hết 7 ngày thì hiện đánh giá của bên đã viết. Người bị đánh giá xem đánh giá và viết phản hồi. | Đánh giá | Nhà tuyển dụng, Sinh viên |
| UC032 | Báo cáo đánh giá sai | Người bị đánh giá (sinh viên hoặc nhà tuyển dụng) báo cáo đánh giá từ 3 sao trở xuống không đúng sự thật, nêu lý do (10 đến 1000 ký tự) và gửi tối đa 3 ảnh minh chứng. | Đánh giá | Sinh viên, Nhà tuyển dụng |
| UC033 | Quản lý người dùng | Xem, tìm kiếm danh sách sinh viên và nhà tuyển dụng, xem chi tiết tài khoản. | Quản trị hệ thống | Quản trị viên |
| UC034 | Khóa, mở khóa tài khoản | Khóa tài khoản kèm lý do bắt buộc (tối thiểu 5 ký tự) hoặc mở khóa. Tài khoản bị khóa chỉ nhắn giải trình với quản trị viên. | Quản trị hệ thống | Quản trị viên |
| UC035 | Xác minh nhà tuyển dụng | Xem hồ sơ doanh nghiệp đã đủ thông tin và duyệt xác minh hoặc từ chối kèm lý do. | Quản trị hệ thống | Quản trị viên |
| UC036 | Kiểm duyệt tin tuyển dụng | Xem tin chờ duyệt (kèm các mục nhà tuyển dụng đã sửa) để duyệt hoặc từ chối kèm lý do. | Quản trị hệ thống | Quản trị viên |
| UC037 | Gỡ tin vi phạm | Gỡ tin vi phạm kèm lý do (5 đến 500 ký tự). Tin bị đóng hẳn, không sửa hay gửi duyệt lại được, phí không hoàn lại. Nhà tuyển dụng được báo. | Quản trị hệ thống | Quản trị viên |
| UC038 | Xử lý tin bị báo cáo | Xem tin bị báo xấu theo từng tin kèm các lượt báo. Gỡ tin hoặc bỏ qua, người báo được thông báo kết quả. | Quản trị hệ thống | Quản trị viên |
| UC039 | Xử lý khiếu nại về đánh giá | Xem đánh giá bị báo cáo kèm ảnh minh chứng. Gỡ đánh giá hoặc giữ lại kèm ghi chú. | Quản trị hệ thống | Quản trị viên |
| UC040 | Quản lý ngành nghề, địa điểm | Thêm, đổi tên, xóa ngành nghề và thành phố (không xóa được mục đang được dùng). Thêm theo góp ý của nhà tuyển dụng. | Quản trị hệ thống | Quản trị viên |
| UC041 | Xem thống kê, báo cáo | Xem số liệu theo khoảng thời gian (tin đăng, lượt ứng tuyển, người dùng, doanh thu), phân bố theo ngành nghề, địa điểm. Xem giao dịch. Xuất CSV hoặc in PDF. | Quản trị hệ thống | Quản trị viên |
Bảng: Tổng hợp 41 use case của hệ thống

### Danh sách các tác nhân và mô tả

| STT | Tác nhân | Mô tả |
|---|---|---|
| 1 | Sinh viên | Tác nhân chính. Đăng ký tài khoản, tạo hồ sơ và CV, tìm việc theo nhiều tiêu chí, nhận gợi ý việc làm, lưu việc, ứng tuyển và theo dõi hồ sơ, nhắn tin với nhà tuyển dụng, hỏi trợ lý AI, xem và phản hồi đánh giá của nhà tuyển dụng về mình. |
| 2 | Nhà tuyển dụng | Tác nhân chính. Quản lý hồ sơ doanh nghiệp (cần quản trị viên xác minh), đăng và quản lý tin tuyển dụng, thanh toán phí đăng tin, duyệt hồ sơ và mời phỏng vấn qua email, theo dõi tuyển dụng, xác nhận hoàn thành công việc và đánh giá sinh viên. |
| 3 | Quản trị viên | Tác nhân chính. Quản lý người dùng (khóa, mở khóa kèm lý do), xác minh nhà tuyển dụng, kiểm duyệt tin, xử lý tin bị báo cáo và khiếu nại về đánh giá, quản lý ngành nghề và địa điểm, xem thống kê và báo cáo. |
| 4 | Brevo | Tác nhân phụ (dịch vụ email). Gửi mã OTP xác thực, email thông báo và thư mời phỏng vấn. |
| 5 | payOS | Tác nhân phụ (cổng thanh toán). Tạo mã VietQR và báo kết quả thanh toán phí đăng tin. |
| 6 | Gemini | Tác nhân phụ (dịch vụ AI của Google). Trả lời câu hỏi của trợ lý AI và so độ gần giữa ngành học, kỹ năng của sinh viên với nội dung tin để gợi ý việc làm. |
| 7 | OpenStreetMap/Photon | Tác nhân phụ (bản đồ). Cung cấp nền bản đồ và tìm kiếm địa chỉ cho chức năng tìm việc gần tôi và ghim vị trí khi đăng tin. |
Bảng: Danh sách các tác nhân của hệ thống

Một số chức năng của hệ thống không vẽ thành use case riêng mà nằm trong use case gần nhất:

- Tìm ứng viên, mời ứng tuyển và mở khóa xem hồ sơ 24 giờ trả phí (thanh toán qua payOS) nằm trong UC024 (Duyệt hồ sơ ứng tuyển).
- Lịch sử thanh toán của nhà tuyển dụng nằm trong UC021 (Quản lý tin tuyển dụng). Giao dịch của toàn hệ thống nằm trong UC041 (Xem thống kê, báo cáo).
- Góp ý của nhà tuyển dụng và xử lý góp ý (đề xuất ngành nghề, địa điểm) nằm trong UC040 (Quản lý ngành nghề, địa điểm).
- Xuất báo cáo CSV và in PDF nằm trong UC041.
- Tùy chỉnh gợi ý nằm trong UC011. Xem nhà tuyển dụng đã xem hồ sơ nằm trong UC016.
- Cập nhật trạng thái hồ sơ ứng tuyển nằm trong UC024.
- Phản hồi của người bị đánh giá dưới đánh giá nằm trong UC031.
- Xóa tài khoản bằng mã xác nhận qua email (ẩn danh dữ liệu, chặn đăng ký lại 90 ngày) nằm trong UC005. Danh sách tài khoản đã xóa của quản trị viên nằm trong UC033.
- Đánh giá dịch vụ (đăng tin trả phí, gói mở khóa, trợ lý AI, gợi ý việc làm) nằm trong UC020, UC029, UC011. Xem phản hồi dịch vụ nằm trong UC041.
- Nhận xét giải trình khi tài khoản bị khóa nằm trong UC034 (Khóa, mở khóa tài khoản).
- Ảnh đại diện và bật, tắt cho nhà tuyển dụng tìm thấy hồ sơ nằm trong UC006.

<!-- NGUON: docs/khoa-luan/HUONG-DAN-AGENT.md (danh sách 41 use case); docs/01-use-case-3-tac-nhan.png; docs/00-tong-quan.md -->
