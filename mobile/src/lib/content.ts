// Nội dung Hướng dẫn, Điều khoản sử dụng, Chính sách bảo mật: chuyển nguyên văn từ web (frontend/src/pages/public).
// Đoạn **như vậy** là chữ đậm. Sửa nội dung ở web thì sinh lại file này.

export interface ContentSection {
  id: string
  title: string
  body: string[]
}

export const GUIDE_STEPS: ContentSection[] = [
  {
    "id": "dang-ky",
    "title": "Đăng ký tài khoản",
    "body": [
      "Ở màn hình đăng nhập, bấm **Tạo tài khoản mới** rồi nhập họ tên, email, số điện thoại và mật khẩu. Nếu bạn có email trường (đuôi .edu.vn), hãy dùng email đó để được gắn huy hiệu **Sinh viên**.",
      "ViệcSV gửi mã xác thực (OTP) đến email của bạn. Nhập mã để kích hoạt tài khoản. Nếu chưa thấy thư, hãy xem mục Thư rác hoặc đợi 60 giây rồi bấm gửi lại.",
      "Khi quên mật khẩu, bạn bấm **Quên mật khẩu?** ở trang đăng nhập, nhập email, điền mã nhận được rồi đặt mật khẩu mới."
    ]
  },
  {
    "id": "ho-so",
    "title": "Hoàn thiện hồ sơ",
    "body": [
      "Vào **Tài khoản**, chọn **Hồ sơ của tôi** và điền các mục bắt buộc: **số điện thoại, ngày sinh, thành phố đang ở, giới thiệu bản thân** và **kỹ năng**. Tài khoản dùng email trường điền thêm **trường, ngành học, năm học**. Tài khoản khác chọn **Đã tốt nghiệp** (điền thêm trường, ngành học, năm tốt nghiệp) hoặc **Tự do**. Hồ sơ còn thiếu mục nào thì chưa ứng tuyển được.",
      "Bạn có thể tải lên **CV dạng PDF** (tối đa 5 MB). Những tin ghi \"Yêu cầu CV\" chỉ nhận hồ sơ đã có CV.",
      "Chưa có CV thì vào mục **Tạo CV**. Thông tin trong hồ sơ được điền sẵn, bạn bổ sung mục tiêu, kinh nghiệm, hoạt động, chứng chỉ, chọn một trong 3 mẫu (cổ điển, hiện đại, có ảnh) và xem trước. Khi vừa ý, bấm **Dùng làm CV của tôi** để ứng tuyển bằng CV này, hoặc tải file PDF về máy.",
      "Bạn tự quyết định có cho nhà tuyển dụng tìm thấy mình hay không bằng ô **Cho phép nhà tuyển dụng tìm thấy hồ sơ**. Khi bật, nhà tuyển dụng đã xác minh có thể thấy hồ sơ của bạn ở mục Tìm ứng viên, xem số điện thoại, email, CV và **mời bạn ứng tuyển**. Lời mời được báo qua thông báo, email và nằm ở mục **Lời mời và lượt xem hồ sơ**.",
      "Phần **Hồ sơ giấy tờ** trong Tài khoản là không bắt buộc. Tại đây bạn bổ sung lý lịch, thêm ảnh **văn bằng, chứng chỉ**, **CCCD**, **giấy khám sức khỏe**. Khi cần nộp hồ sơ giấy, bấm **Xuất hồ sơ**, chọn những phần muốn đưa vào rồi tải về dạng một file PDF gộp, nhiều file riêng trong một file nén, hoặc file Word để tự sửa sơ yếu lý lịch.",
      "Giấy tờ mặc định **chỉ mình bạn xem được**. Khi đã được nhận, nhà tuyển dụng có thể gửi yêu cầu xem trong **Tin nhắn**. Bạn chọn phần được xem hoặc từ chối, quyền xem hết hạn sau 7 ngày và bạn có thể **thu hồi** bất cứ lúc nào. Nếu bổ sung giấy tờ sau đó, bấm **Cho xem thêm**, thời hạn 7 ngày được tính lại.",
      "Khi đăng ký, bạn được gán ngẫu nhiên một hình đại diện có sẵn. Bạn có thể thay bằng ảnh của mình ngay trong trang hồ sơ (JPG, PNG hoặc WebP)."
    ]
  },
  {
    "id": "tim-viec",
    "title": "Tìm việc phù hợp",
    "body": [
      "Vào tab **Việc làm**, hoặc gõ từ khóa vào ô tìm kiếm ở trang chủ.",
      "Bạn có thể lọc theo **khu vực, ngành nghề, hình thức** (bán thời gian hoặc thời vụ), **yêu cầu CV**, loại tin, cách trả lương (theo giờ, ca, tháng) và mức lương. Mỗi tin có dòng **ước tính thu nhập mỗi tuần** để bạn so sánh nhanh.",
      "Tin **Tuyển gấp** và **Nổi bật** được xếp trước tin thường.",
      "Bấm biểu tượng trái tim để lưu tin và xem lại ở tab **Của tôi**, mục **Đã lưu**.",
      "Mục **Việc làm quanh bạn** gợi ý việc dựa trên ngành học, kỹ năng, ca làm bạn chọn ở **Tùy chỉnh gợi ý** và khoảng cách đến vị trí của bạn. Mỗi tin có phần trăm phù hợp kèm lý do. Tin không hợp thì bấm **Không quan tâm**. Trang chi tiết tin cũng cho biết bạn phù hợp đến đâu và còn thiếu gì."
    ]
  },
  {
    "id": "viec-gan-toi",
    "title": "Tìm việc gần chỗ bạn",
    "body": [
      "Đăng nhập tài khoản sinh viên, vào **Việc làm quanh bạn** rồi cho phép ứng dụng dùng vị trí hiện tại. Bạn cũng có thể tự chọn một điểm trên bản đồ, ví dụ cổng trường.",
      "Chọn bán kính từ 500 m đến 20 km. Ghim trên bản đồ đổi màu theo mức phù hợp: xanh từ 70%, cam từ 50%, xám dưới 50%. Danh sách bên dưới xếp theo **Phù hợp nhất** hoặc **Gần nhất**. Nhiều việc cùng một địa điểm được gom thành một ghim có ghi số việc.",
      "Trang chi tiết tin có bản đồ nơi làm việc và nút **Chỉ đường** mở Google Maps."
    ]
  },
  {
    "id": "ung-tuyen",
    "title": "Ứng tuyển",
    "body": [
      "Mở tin, đọc kỹ mô tả, yêu cầu, ca làm và hạn nộp rồi bấm **Ứng tuyển ngay**. Bạn có thể gửi kèm một lời nhắn cho nhà tuyển dụng.",
      "CV đang có trong hồ sơ được gửi kèm tự động. Sau này bạn đổi CV, những hồ sơ đã nộp vẫn giữ bản CV tại thời điểm nộp.",
      "Bạn không thể nộp hai hồ sơ cùng lúc cho một tin. Tin đã tuyển đủ người hoặc quá hạn thì không nhận thêm hồ sơ."
    ]
  },
  {
    "id": "theo-doi",
    "title": "Theo dõi hồ sơ và phỏng vấn",
    "body": [
      "Vào tab **Của tôi**, mục **Đã ứng tuyển** để theo dõi từng hồ sơ. Trạng thái lần lượt là **Đã ứng tuyển**, **Nhà tuyển dụng đã xem**, **Đã được xem xét**, **Đã phỏng vấn**, cuối cùng là **Được nhận** hoặc **Chưa phù hợp**, kèm phản hồi của nhà tuyển dụng nếu có.",
      "Khi hồ sơ chưa có kết quả mà bạn đổi ý, bấm **Rút hồ sơ** và chọn lý do. Nhà tuyển dụng được báo kèm lý do đó. Sau khi rút, bạn được ứng tuyển lại tin này một lần, và hồ sơ nộp lại thì không rút được nữa.",
      "Mục **Lời mời và lượt xem hồ sơ** trong Tài khoản cho biết công ty nào đã mở hồ sơ của bạn và vào lúc nào.",
      "Lời mời phỏng vấn được gửi đến **email** của bạn, ghi rõ thời gian, địa điểm, số điện thoại và email của công ty. Hãy kiểm tra cả mục Thư rác và trả lời trực tiếp cho nhà tuyển dụng.",
      "Mỗi khi trạng thái thay đổi, bạn nhận thông báo ở **biểu tượng chuông**. Những việc quan trọng còn được gửi qua **email**. Nếu không muốn nhận email, hãy tắt ô \"Gửi email khi có việc quan trọng\" ngay trong phần thông báo.",
      "Khi được nhận, thông tin liên hệ của nhà tuyển dụng hiện ngay trong hồ sơ. Bạn nhớ theo dõi **email**, **điện thoại** và **tin nhắn trên ViệcSV** để thống nhất lịch làm việc."
    ]
  },
  {
    "id": "nhan-tin",
    "title": "Nhắn tin với nhà tuyển dụng",
    "body": [
      "Sau khi nộp hồ sơ vào một tin, bạn có thể nhắn cho nhà tuyển dụng của tin đó để hỏi thêm về công việc.",
      "Mọi cuộc trò chuyện nằm ở tab **Tin nhắn**. Khi có tin mới, tab này hiện số chưa đọc."
    ]
  },
  {
    "id": "danh-gia",
    "title": "Đánh giá sau khi làm việc",
    "body": [
      "Khi đã làm xong hoặc đã nghỉ việc, bạn vào mục **Đánh giá**, tab **Chờ đánh giá** và bấm **Đã làm xong**. Nhà tuyển dụng cũng cần xác nhận. Bên nào bấm trước thì bên kia có 7 ngày để bấm theo, quá thời gian đó hệ thống tự xác nhận. Công việc kéo dài bao lâu cũng được.",
      "Sau khi hai bên đã xác nhận, mỗi bên có **7 ngày** để đánh giá. Bạn chấm nhà tuyển dụng về việc trả lương đúng hẹn và công việc đúng mô tả, nhà tuyển dụng chấm bạn về đúng giờ và thái độ. Đánh giá được **giấu** cho đến khi cả hai cùng gửi, hết 7 ngày thì đánh giá của bên đã viết sẽ hiện ra.",
      "Chấm 1-2 sao cần nêu lý do (tối thiểu 30 ký tự) và **gửi kèm ảnh minh chứng** (tối đa 3 ảnh). Đánh giá đã gửi thì không sửa được.",
      "Đánh giá về bạn nằm ở tab **Đánh giá về bạn**. Đánh giá bạn viết cho nhà tuyển dụng hiện công khai ở trang công ty và không ghi tên bạn.",
      "Bạn có thể viết **phản hồi** dưới mỗi đánh giá về mình. Với đánh giá từ 3 sao trở xuống mà không đúng sự thật, bấm **Báo cáo sai sự thật**, kể lại sự việc và gửi tối đa 3 ảnh minh chứng. Quản trị viên sẽ xem xét rồi gỡ hoặc giữ lại đánh giá.",
      "Bạn cũng có thể góp ý về gợi ý việc làm và trợ lý AI bằng nút **Đánh giá dịch vụ**. Nếu chấm 1-2 sao, hãy cho biết lý do để ViệcSV cải thiện."
    ]
  },
  {
    "id": "an-toan",
    "title": "Giữ an toàn khi tìm việc",
    "body": [
      "**Không đóng bất kỳ khoản tiền nào** để được nhận việc, kể cả phí giữ chỗ, tiền đồng phục hay tiền đặt cọc. Không giao giấy tờ gốc cho nơi tuyển dụng.",
      "Ưu tiên những công ty có nhãn **Đã xác minh**.",
      "Gặp tin có dấu hiệu lừa đảo, bấm **Báo xấu** ở cuối trang chi tiết tin, nêu lý do và gửi kèm ảnh chụp tin nhắn nếu có. Báo cáo được gửi đến quản trị viên, nhà tuyển dụng không biết ai đã báo.",
      "Khi không còn nhu cầu sử dụng, bạn vào mục **Xóa tài khoản**, nêu lý do rồi nhập mã gửi về email. Tài khoản đang có công việc chưa hoàn thành thì chưa xóa được."
    ]
  },
  {
    "id": "ho-tro",
    "title": "Trợ lý AI",
    "body": [
      "Bấm biểu tượng **ngôi sao** ở góc trên bên phải, hoặc chọn **Trợ lý AI** trong Tài khoản, để hỏi trợ lý AI, ví dụ \"tìm việc phục vụ buổi tối\" hay \"hồ sơ của tôi còn thiếu gì\".",
      "Mỗi ngày bạn hỏi được 40 câu. AI vẫn có thể trả lời sai, vì vậy hãy kiểm tra lại những thông tin quan trọng."
    ]
  }
]

export const EMPLOYER_GUIDE_STEPS: ContentSection[] = [
  {
    "id": "dang-ky",
    "title": "Đăng ký tài khoản",
    "body": [
      "Ở màn hình đăng nhập, bấm **Tạo tài khoản mới**, chọn vai trò **Nhà tuyển dụng** rồi nhập tên doanh nghiệp hoặc cửa hàng, email, số điện thoại và mật khẩu.",
      "Nhập mã xác thực (OTP) được gửi đến email để kích hoạt tài khoản."
    ]
  },
  {
    "id": "xac-minh",
    "title": "Hoàn thiện hồ sơ doanh nghiệp và chờ xác minh",
    "body": [
      "Vào tab **Tài khoản**, chọn **Hồ sơ doanh nghiệp** và điền các mục bắt buộc: **mã số thuế, địa chỉ, thành phố, người phụ trách** và **số điện thoại**.",
      "Ô mã số thuế chấp nhận mã 10 số của công ty, mã 10 số kèm 3 số chi nhánh (ví dụ 0312345678-001), hoặc số CCCD 12 số của chủ cửa hàng.",
      "Khi đã điền đủ, hồ sơ được gửi cho quản trị viên **xác minh**. Trong thời gian chờ, các chức năng tuyển dụng như đăng tin, tìm ứng viên và tin nhắn tạm khóa. Dải thông báo ở trang **Tổng quan** cho biết hồ sơ đang ở bước nào, nếu bị từ chối thì có kèm lý do.",
      "Doanh nghiệp đã xác minh mà đổi tên hoặc mã số thuế sẽ cần được xác minh lại."
    ]
  },
  {
    "id": "dang-tin",
    "title": "Đăng tin tuyển dụng",
    "body": [
      "Vào tab **Tin của tôi** và bấm **Đăng tin mới**. Điền vị trí, ngành nghề, số lượng cần tuyển, mức lương, ca làm, **số giờ mỗi ca** (khi trả lương theo giờ), **số buổi mỗi tuần**, hạn nộp, mô tả, yêu cầu và quyền lợi. Hệ thống tự ước tính thu nhập mỗi tuần để sinh viên dễ so sánh.",
      "Chọn **hình thức** bán thời gian (làm lâu dài theo ca) hoặc thời vụ (làm ngắn hạn theo đợt).",
      "Chọn **hồ sơ ứng tuyển**: yêu cầu CV hoặc không cần CV.",
      "Ghim vị trí làm việc trên bản đồ để tin xuất hiện trong mục **Việc làm quanh bạn** của sinh viên ở gần.",
      "Bạn có thể ghi thêm **ngành học phù hợp**. Sinh viên đúng ngành được gợi ý tin của bạn trước và được xếp cao ở mục Tìm ứng viên."
    ]
  },
  {
    "id": "phi",
    "title": "Loại tin, phí và thanh toán",
    "body": [
      "Có ba loại tin với đơn giá mỗi ngày hiển thị: **tin thường 1.000 đ**, **tin nổi bật 1.500 đ**, **tin tuyển gấp 2.000 đ**. Khi sinh viên tìm việc, tin tuyển gấp xếp trên cùng, kế đến là tin nổi bật rồi tin thường. Hai loại trả phí cao còn có mục riêng trên trang chủ.",
      "Tổng phí gồm đơn giá mỗi ngày nhân với số ngày hiển thị, cộng thêm phí ảnh. Số ngày hiển thị tính từ lúc thanh toán đến hết hạn nộp hồ sơ, tối đa 90 ngày. Phí thấp nhất là 2.000 đ.",
      "Mỗi tin đính kèm được tối đa 5 ảnh. Ảnh được tự thu nhỏ khi tải lên và tính 1.000 đ cho mỗi 100 KB, làm tròn lên. Không đăng ảnh thì không mất phí ảnh. Trang đăng tin hiện **phí dự kiến** ngay khi bạn chọn hạn nộp, loại tin và ảnh.",
      "Mỗi tài khoản được **miễn phí tin thường đầu tiên** nếu tin hiển thị tối đa 7 ngày và không đăng ảnh.",
      "Tin được quản trị viên duyệt nội dung trước. Tin có phí sau đó chuyển sang **Chờ thanh toán**, bạn quét mã QR chuyển khoản và tin hiển thị. Tin miễn phí hiển thị ngay khi được duyệt. Tin bị từ chối thì bạn không mất tiền.",
      "Mọi giao dịch được lưu ở **Lịch sử thanh toán** trong Tài khoản. Với giao dịch đang chờ, bấm **Thanh toán tiếp** để mở lại mã QR."
    ]
  },
  {
    "id": "quan-ly-tin",
    "title": "Sửa và đóng tin",
    "body": [
      "Tin đang chờ duyệt, bị từ chối hoặc chờ thanh toán thì bấm **Sửa** ở tab **Tin của tôi**. Tin sửa xong quay về trạng thái chờ duyệt. **Tin đã thanh toán thì không sửa được**, nếu muốn đổi nội dung bạn đóng tin cũ và đăng tin mới.",
      "Khi đã tuyển đủ hoặc không còn nhu cầu, bấm **Đóng tin**. Tin quá hạn nộp được gắn nhãn \"Hết hạn\" và không còn hiển thị cho sinh viên.",
      "Tin vi phạm điều khoản sẽ bị quản trị viên gỡ, phí đã thanh toán không được hoàn lại."
    ]
  },
  {
    "id": "ung-vien",
    "title": "Xem và duyệt hồ sơ ứng viên",
    "body": [
      "Có hồ sơ mới, bạn nhận thông báo ở **biểu tượng chuông**. Bấm **Ứng viên** ở tin tương ứng để xem danh sách.",
      "Mỗi hồ sơ gồm học vấn, giới thiệu, kỹ năng, lời nhắn, CV (nếu có) và điểm đánh giá từ những nơi ứng viên từng làm. Khi bạn mở danh sách, ứng viên được báo là hồ sơ đã được xem.",
      "Cập nhật trạng thái theo tiến trình: **Đã xem xét**, **Đã phỏng vấn**, rồi **Tuyển dụng** hoặc **Từ chối**, có thể kèm lời phản hồi. Ứng viên được thông báo mỗi lần trạng thái thay đổi.",
      "Muốn hẹn phỏng vấn, bấm **Gửi email mời phỏng vấn**. Thư mẫu được soạn sẵn, bạn điền thời gian, địa điểm rồi gửi. Thư kèm thông tin liên hệ của doanh nghiệp để ứng viên trả lời.",
      "Khi đã tuyển đủ số lượng, tin tự ngừng nhận hồ sơ."
    ]
  },
  {
    "id": "tim-ung-vien",
    "title": "Tìm ứng viên và mời ứng tuyển",
    "body": [
      "Mục **Tìm ứng viên** dành cho doanh nghiệp đã xác minh, gồm những sinh viên đã hoàn thiện hồ sơ và đồng ý cho nhà tuyển dụng tìm thấy.",
      "Chọn một tin ở ô **Phù hợp với tin** để xếp ứng viên theo mức phù hợp, dựa trên ngành học, kỹ năng (AI so theo nghĩa), thành phố và ca muốn làm.",
      "Danh sách chỉ hiện tên viết tắt cùng ngành học, năm học, thành phố, kỹ năng và ca muốn làm. Bấm **Mở hồ sơ** để xem họ tên, ảnh, trường, đánh giá, số điện thoại, email và CV.",
      "Mỗi ngày bạn được mở miễn phí 5 hồ sơ mới, xem lại hồ sơ đã mở trong ngày không tính thêm. Cần xem nhiều hơn thì bấm **Mở khóa 24 giờ** và thanh toán 10.000 đ qua mã QR để xem không giới hạn trong 24 giờ.",
      "Gặp ứng viên phù hợp, chọn một tin đang tuyển và bấm **Gửi lời mời**. Ứng viên nhận thông báo và email có liên kết đến tin."
    ]
  },
  {
    "id": "nhan-tin",
    "title": "Nhắn tin với ứng viên",
    "body": [
      "Sinh viên đã nộp hồ sơ có thể nhắn tin cho bạn, bạn trả lời ở tab **Tin nhắn**.",
      "Sau khi bấm **Tuyển dụng**, bạn có thể chủ động nhắn cho ứng viên để hẹn lịch và trao đổi công việc.",
      "Tab **Tin nhắn** hiện số tin chưa đọc."
    ]
  },
  {
    "id": "theo-doi",
    "title": "Theo dõi quá trình tuyển dụng",
    "body": [
      "Mục **Theo dõi tuyển dụng** trong Tài khoản tổng hợp số tin đang tuyển, lượt xem, số hồ sơ đã nhận và số hồ sơ chờ xử lý, kèm biểu đồ hồ sơ trong 30 ngày gần nhất.",
      "Bảng tiến độ cho biết mỗi tin đã tuyển được bao nhiêu người trên số cần tuyển và còn bao lâu thì hết hạn."
    ]
  },
  {
    "id": "danh-gia",
    "title": "Xác nhận làm xong và đánh giá",
    "body": [
      "Khi sinh viên đã làm xong hoặc nghỉ việc, vào **Tài khoản**, chọn **Đánh giá** và bấm **Đã làm xong**. Sinh viên cũng cần xác nhận. Bên nào bấm trước thì bên kia có 7 ngày để bấm theo, quá thời gian đó hệ thống tự xác nhận. Đã bấm thì không rút lại được.",
      "Sau khi hai bên xác nhận, mỗi bên có 7 ngày để đánh giá. Bạn chấm số sao chung, hai tiêu chí đúng giờ, thái độ và viết nhận xét. Đánh giá được giấu cho đến khi cả hai cùng gửi, hết 7 ngày thì đánh giá của bên đã viết sẽ hiện ra. Đã gửi thì không sửa được.",
      "Chấm 1-2 sao cần nêu lý do (tối thiểu 30 ký tự) và gửi kèm tối đa 3 ảnh minh chứng. Ảnh này chỉ sinh viên được đánh giá, các nhà tuyển dụng và quản trị viên xem được.",
      "Sinh viên cũng đánh giá bạn về việc trả lương đúng hẹn và công việc đúng mô tả. Đánh giá này hiện công khai ở trang công ty, không ghi tên sinh viên. Nếu sinh viên chấm 1-2 sao, ảnh minh chứng của họ cũng hiện công khai.",
      "Bạn có thể viết **phản hồi** dưới đánh giá về mình. Với đánh giá từ 3 sao trở xuống mà không đúng sự thật, bạn **báo cáo** để quản trị viên xem minh chứng của hai bên rồi gỡ hoặc giữ lại.",
      "Phí đăng tin, gói mở khóa xem hồ sơ và trợ lý AI đều có nút **Đánh giá dịch vụ** để bạn góp ý cho ViệcSV."
    ]
  },
  {
    "id": "ho-tro",
    "title": "Góp ý và trợ lý AI",
    "body": [
      "Nếu thiếu ngành nghề, địa điểm bạn cần, hoặc muốn nhắn điều gì đến quản trị viên, hãy vào **Tài khoản**, chọn **Góp ý**. Đề xuất được tiếp nhận sẽ vào danh mục ngay. Mỗi tài khoản có tối đa 5 góp ý đang chờ.",
      "Bấm biểu tượng **ngôi sao** ở góc trên bên phải, hoặc chọn **Trợ lý AI** trong Tài khoản, để nhờ trợ lý AI soạn tin tuyển dụng hoặc giải đáp cách dùng. Mỗi ngày hỏi được 40 câu. Hãy đọc lại nội dung AI viết trước khi đăng.",
      "Khi muốn **xóa tài khoản**, vào **Tài khoản**, chọn **Xóa tài khoản**, nêu lý do rồi nhập mã gửi về email. Tài khoản còn công việc chưa hoàn thành, hoặc còn tin đang hiển thị, chờ duyệt, chờ thanh toán thì chưa xóa được."
    ]
  }
]

export const TERMS: ContentSection[] = [
  {
    "id": "chung",
    "title": "Điều khoản chung",
    "body": [
      "ViệcSV kết nối sinh viên cần việc làm bán thời gian, thời vụ với cửa hàng, doanh nghiệp cần tuyển người. Tạo tài khoản là bạn đồng ý với điều khoản này, Chính sách bảo mật và chính sách không hoàn phí.",
      "ViệcSV chỉ là nơi kết nối. Thỏa thuận về công việc, tiền lương, thời gian làm là giữa sinh viên và nhà tuyển dụng."
    ]
  },
  {
    "id": "tai-khoan",
    "title": "Tài khoản",
    "body": [
      "Tài khoản dùng được sau khi nhập mã xác thực gửi tới email. Bạn cam kết thông tin là thật và tự giữ bí mật mật khẩu.",
      "Bạn tự xóa tài khoản được ở mục Xóa tài khoản, xác nhận bằng mã gửi về email, khi không còn việc dang dở (đang làm việc, tin đang hiển thị, chờ duyệt, chờ thanh toán). Thông tin cá nhân bị xóa (trừ email, chỉ quản trị viên xem được), đánh giá và giao dịch được giữ nhưng không ghi tên. Không khôi phục được. Bạn đăng ký lại được tài khoản mới ngay sau khi xóa."
    ]
  },
  {
    "id": "sinh-vien",
    "title": "Với sinh viên",
    "body": [
      "Hồ sơ phải đủ các mục bắt buộc mới ứng tuyển được. CV và thông tin phải là của chính bạn, đúng sự thật. Mỗi tin chỉ rút hồ sơ một lần.",
      "ViệcSV không thu bất kỳ khoản phí nào của sinh viên. Không đóng tiền cho ai để được nhận việc."
    ]
  },
  {
    "id": "nha-tuyen-dung",
    "title": "Với nhà tuyển dụng",
    "body": [
      "Phải được quản trị viên xác minh doanh nghiệp mới đăng tin và xem hồ sơ ứng viên. Tin phải là việc thật, ghi rõ lương, địa điểm, thời gian.",
      "Nghiêm cấm thu tiền của ứng viên (phí giữ chỗ, đồng phục, đặt cọc) hoặc giữ giấy tờ gốc. Thông tin ứng viên chỉ dùng cho việc tuyển dụng trên ViệcSV. Giấy tờ được sinh viên cho xem không được sao chép, lưu giữ hay chuyển cho người khác.",
      "Mỗi ngày xem tối đa 5 hồ sơ mới ở mục Tìm ứng viên và gửi tối đa 30 lời mời ứng tuyển."
    ]
  },
  {
    "id": "phi",
    "title": "Phí dịch vụ",
    "body": [
      "Phí đăng tin = đơn giá mỗi ngày × số ngày hiển thị (tối đa 90 ngày) + phí ảnh (mỗi ảnh 1.000 đ cho mỗi 100 KB, làm tròn lên, không đăng ảnh thì không tính), thấp nhất 2.000 đ. Đơn giá: tin thường 1.000 đ, nổi bật 1.500 đ, tuyển gấp 2.000 đ mỗi ngày. Tin thường đầu tiên được miễn phí nếu hiển thị tối đa 7 ngày và không đăng ảnh.",
      "Tin được duyệt rồi mới thanh toán, nên tin bị từ chối không mất phí. Gói xem hồ sơ không giới hạn 24 giờ giá 10.000 đ. Thanh toán bằng mã VietQR của payOS, mã có hiệu lực 15 phút.",
      "Tin đã thanh toán thì không sửa được. Muốn đổi thì đóng tin và đăng tin mới."
    ]
  },
  {
    "id": "khong-hoan-phi",
    "title": "Không hoàn phí",
    "body": [
      "Mọi khoản phí đã thanh toán đều không được hoàn lại, kể cả khi tin bị đóng do vi phạm, nhà tuyển dụng tự đóng tin sớm, tài khoản bị khóa, hoặc gói 24 giờ chưa dùng hết. ViệcSV không xuất hóa đơn.",
      "Chuyển khoản sai nội dung hoặc sau khi mã hết hạn thì gửi biên lai tới viecsv@gmail.com để được đối chiếu."
    ]
  },
  {
    "id": "vi-pham",
    "title": "Nội dung cấm và xử lý vi phạm",
    "body": [
      "Cấm tin lừa đảo, đa cấp, việc trái pháp luật, thông tin sai sự thật, nội dung xúc phạm, quấy rối, tin nhắn rác và dùng chương trình tự động thu thập dữ liệu.",
      "Mọi tin đều qua kiểm duyệt. Tin vi phạm bị gỡ và đóng hẳn, không hoàn phí. Tài khoản vi phạm có thể bị khóa kèm lý do, người bị khóa được nhắn tin giải trình với quản trị viên."
    ]
  },
  {
    "id": "danh-gia",
    "title": "Đánh giá",
    "body": [
      "Hai bên cùng xác nhận đã làm xong (bên kia quá 7 ngày không bấm thì tự tính là đã xác nhận) rồi có 7 ngày để đánh giá nhau. Đánh giá ẩn tới khi cả hai cùng viết hoặc hết hạn.",
      "Đánh giá phải trung thực. Chấm 1 hoặc 2 sao phải có nhận xét và ảnh minh chứng. Đánh giá sai sự thật có thể báo cáo cho quản trị viên xem xét."
    ]
  },
  {
    "id": "khac",
    "title": "AI, thay đổi điều khoản và liên hệ",
    "body": [
      "Trợ lý AI và gợi ý việc làm chỉ để tham khảo, có thể sai. Mỗi người hỏi trợ lý tối đa 40 câu mỗi ngày.",
      "Điều khoản có thể được cập nhật và áp dụng theo pháp luật Việt Nam. Thắc mắc gửi về viecsv@gmail.com."
    ]
  }
]

export const PRIVACY: ContentSection[] = [
  {
    "id": "thu-thap",
    "title": "Dữ liệu thu thập",
    "body": [
      "Tài khoản: email, mật khẩu (chỉ lưu dạng mã hóa một chiều), số điện thoại, tên, ảnh đại diện.",
      "Hồ sơ: sinh viên gồm trường, ngành, ngày sinh, thành phố, giới thiệu, kỹ năng, CV. Doanh nghiệp gồm tên, địa chỉ, người phụ trách, liên hệ, mã số thuế hoặc CCCD.",
      "Hồ sơ giấy tờ (không bắt buộc): lý lịch bổ sung, ảnh văn bằng, chứng chỉ, CCCD, giấy khám sức khỏe do chính bạn tải lên để tự xuất hồ sơ giấy hoặc cho nhà tuyển dụng xem khi bạn đồng ý. Số CCCD và ảnh được lưu riêng tư, bạn xóa là xóa hẳn, xóa tài khoản thì xóa toàn bộ.",
      "Hoạt động: tin đã đăng, đơn ứng tuyển, việc đã lưu, tin đã xem, tin nhắn, đánh giá, câu hỏi gửi trợ lý AI, lịch sử thanh toán (không có thông tin thẻ hay tài khoản ngân hàng).",
      "Vị trí: chỉ khi bạn bấm dùng vị trí ở mục Việc gần tôi, và không lưu vào hồ sơ."
    ]
  },
  {
    "id": "muc-dich",
    "title": "Mục đích sử dụng",
    "body": [
      "Đăng nhập và bảo vệ tài khoản, hiển thị hồ sơ khi bạn ứng tuyển, gợi ý việc làm và ứng viên, gửi thông báo, xử lý thanh toán, kiểm duyệt và thống kê chung.",
      "ViệcSV không bán dữ liệu và không dùng dữ liệu của bạn để quảng cáo."
    ]
  },
  {
    "id": "ai-xem",
    "title": "Ai xem được thông tin của bạn",
    "body": [
      "Nhà tuyển dụng của tin bạn ứng tuyển xem được hồ sơ, CV, số điện thoại, email. Nhà tuyển dụng đã xác minh tìm thấy hồ sơ đủ thông tin ở mục Tìm ứng viên, bạn tắt được ở trang Hồ sơ và xem được ai đã xem hồ sơ mình.",
      "Hồ sơ giấy tờ (lý lịch bổ sung, văn bằng, CCCD, giấy khám sức khỏe) mặc định chỉ chính bạn xem được. Nhà tuyển dụng đang nhận bạn vào làm có thể gửi yêu cầu, và chỉ xem được đúng phần bạn đồng ý, trong 7 ngày kể từ lần bạn đồng ý gần nhất, bạn thu hồi được bất cứ lúc nào. Quản trị viên không có đường xem. ViệcSV không ngăn được việc người xem chụp màn hình hoặc lưu file, nên chỉ đồng ý với nơi bạn tin tưởng.",
      "Thông tin doanh nghiệp và đánh giá về nhà tuyển dụng hiển thị công khai (không ghi tên sinh viên viết). Đánh giá về sinh viên chỉ sinh viên đó, các nhà tuyển dụng và quản trị viên xem được. Ảnh minh chứng kèm đánh giá thấp hiện cùng đánh giá, ảnh kèm báo cáo chỉ quản trị viên xem được."
    ]
  },
  {
    "id": "ben-ngoai",
    "title": "Dịch vụ bên ngoài",
    "body": [
      "Brevo gửi email. payOS xử lý thanh toán. Google Gemini trả lời trợ lý AI và tính độ phù hợp, không nhận số điện thoại, email, ngày sinh của bạn. OpenStreetMap và Photon hiển thị bản đồ, tìm địa chỉ."
    ]
  },
  {
    "id": "bao-mat",
    "title": "Lưu trữ và bảo mật",
    "body": [
      "Kết nối mã hóa HTTPS, truy cập phân quyền theo vai trò. Trình duyệt chỉ lưu phiên đăng nhập và chế độ sáng / tối, không có cookie quảng cáo.",
      "Khi xóa tài khoản, ViệcSV giữ lại địa chỉ email để quản trị viên đối chiếu khi cần."
    ]
  },
  {
    "id": "quyen",
    "title": "Quyền của bạn",
    "body": [
      "Xem, sửa hồ sơ, xóa CV và ảnh, tắt hiển thị hồ sơ, tắt email thông báo, tự xóa tài khoản. Yêu cầu bản sao dữ liệu hoặc khiếu nại gửi về viecsv@gmail.com, theo Nghị định 13/2023/NĐ-CP."
    ]
  }
]
