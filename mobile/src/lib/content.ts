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
      "Bấm **Tạo tài khoản mới** ở màn hình đăng nhập, nhập họ tên, email, số điện thoại và mật khẩu.",
      "ViệcSV gửi một mã xác thực (OTP) tới email của bạn. Nhập mã để kích hoạt tài khoản. Chưa thấy thư thì xem mục Thư rác hoặc bấm gửi lại sau 60 giây.",
      "Quên mật khẩu: ở trang đăng nhập bấm **Quên mật khẩu?**, nhập email, nhập mã nhận được rồi đặt mật khẩu mới."
    ]
  },
  {
    "id": "ho-so",
    "title": "Hoàn thiện hồ sơ",
    "body": [
      "Vào **Tài khoản**, **Hồ sơ của tôi** và điền đủ năm mục bắt buộc: **số điện thoại, trường, ngành học, năm học, thành phố đang ở**. Thiếu một mục là chưa ứng tuyển được.",
      "Giới thiệu bản thân, kỹ năng, ngày sinh không bắt buộc nhưng giúp nhà tuyển dụng hiểu bạn hơn.",
      "Tải **CV dạng PDF** (tối đa 5 MB). Tin nào ghi \"Yêu cầu CV\" thì phải có CV trong hồ sơ mới ứng tuyển được.",
      "Chưa có CV? Vào mục **Tạo CV**: nội dung được điền sẵn từ hồ sơ, bạn bổ sung mục tiêu, kinh nghiệm, hoạt động, chứng chỉ, chọn một trong 3 mẫu (cổ điển, hiện đại, có ảnh), xem trước ngay bên cạnh, rồi bấm **Dùng làm CV của tôi** để ứng tuyển bằng CV này hoặc tải file PDF về máy.",
      "Hồ sơ đủ năm mục bắt buộc thì nhà tuyển dụng đã xác minh **tìm thấy hồ sơ của bạn** ở mục Tìm ứng viên (xem được số điện thoại, email, CV) và có thể **mời bạn ứng tuyển**. Bạn nhận thông báo, email và xem lời mời ở mục **Lời mời và lượt xem hồ sơ**. Không muốn thì tắt ô **Cho phép nhà tuyển dụng tìm thấy hồ sơ** ở đầu trang Hồ sơ.",
      "Cuối trang Hồ sơ có phần **Hồ sơ giấy tờ** (không bắt buộc): bổ sung lý lịch, thêm ảnh **văn bằng, chứng chỉ**, **CCCD**, **giấy khám sức khỏe**. Khi nơi tuyển yêu cầu hồ sơ giấy, bấm **Xuất hồ sơ**, chọn phần cần đưa vào rồi tải về dạng một file PDF gộp, nhiều file riêng (file nén), hoặc Word để tự sửa sơ yếu lý lịch. Mặc định phần này **chỉ mình bạn xem được**. Khi đã được nhận, nhà tuyển dụng có thể gửi yêu cầu xem giấy tờ trong **Tin nhắn**: bạn chọn phần cho xem hoặc từ chối, quyền xem hết hạn sau 7 ngày và bạn **thu hồi** được bất cứ lúc nào. Giấy tờ chưa có lúc đó thì thêm sau rồi bấm **Cho xem thêm**, thời hạn 7 ngày tính lại.",
      "Khi đăng ký, bạn được gán ngẫu nhiên một hình đại diện có sẵn. Muốn dùng ảnh của riêng mình thì tải lên ở đây (JPG, PNG hoặc WebP)."
    ]
  },
  {
    "id": "tim-viec",
    "title": "Tìm việc phù hợp",
    "body": [
      "Vào **Việc làm → Tìm việc làm**, hoặc gõ từ khóa ở ô tìm kiếm trên trang chủ.",
      "Lọc theo **khu vực, ngành nghề, hình thức** (bán thời gian hoặc thời vụ), **yêu cầu CV**, loại tin, cách trả lương (theo giờ, ca, tháng) và mức lương. Mỗi tin có dòng **ước tính thu nhập mỗi tuần** để bạn so sánh nhanh.",
      "Tin **Tuyển gấp** và **Nổi bật** được xếp trước tin thường.",
      "Bấm biểu tượng trái tim để lưu tin, xem lại ở **Việc làm đã lưu**.",
      "Mục **Việc làm quanh bạn** gợi ý việc hợp với ngành học, kỹ năng của bạn, ca bạn chọn ở **Tùy chỉnh gợi ý** và khoảng cách từ vị trí bạn chọn. Mỗi tin có % phù hợp và lý do. Tin không hợp thì bấm **Không quan tâm**. Trang chi tiết tin cũng ghi bạn phù hợp bao nhiêu và còn thiếu gì."
    ]
  },
  {
    "id": "viec-gan-toi",
    "title": "Tìm việc gần chỗ bạn",
    "body": [
      "Đăng nhập tài khoản sinh viên, vào **Việc làm quanh bạn**, cho phép trình duyệt dùng vị trí hiện tại hoặc tự chọn một điểm trên bản đồ (ví dụ cổng trường).",
      "Chọn bán kính từ 500 m đến 20 km. Bản đồ tô ghim theo mức phù hợp (xanh, vàng, xám), danh sách bên dưới xếp theo **Phù hợp nhất** hoặc **Gần nhất**. Nhiều việc ở cùng một địa điểm được gom thành một ghim có ghi số việc.",
      "Trong trang chi tiết tin có bản đồ và nút **Chỉ đường** mở Google Maps."
    ]
  },
  {
    "id": "ung-tuyen",
    "title": "Ứng tuyển",
    "body": [
      "Mở tin, đọc kỹ mô tả, yêu cầu, ca làm và hạn nộp rồi bấm **Ứng tuyển ngay**. Bạn có thể kèm một lời nhắn cho nhà tuyển dụng.",
      "CV đang có trong hồ sơ được gửi kèm tự động. Sau này bạn đổi CV thì hồ sơ đã nộp vẫn giữ bản CV lúc nộp.",
      "Mỗi tin chỉ ứng tuyển một lần. Tin đã tuyển đủ người hoặc quá hạn thì không nhận thêm hồ sơ."
    ]
  },
  {
    "id": "theo-doi",
    "title": "Theo dõi hồ sơ và phỏng vấn",
    "body": [
      "Vào tab **Của tôi**, mục **Đã ứng tuyển** để xem trạng thái từng hồ sơ: **đã ứng tuyển**, **nhà tuyển dụng đã xem**, **đã được xem xét**, **đã phỏng vấn**, rồi **được nhận** hoặc **chưa phù hợp**, kèm phản hồi của nhà tuyển dụng nếu có. Mỗi lần trạng thái đổi, bạn nhận thông báo ở cái chuông.",
      "Đổi ý khi hồ sơ chưa có kết quả thì bấm **Rút hồ sơ** và chọn lý do. Nhà tuyển dụng được báo kèm lý do. Rút rồi vẫn ứng tuyển lại tin đó được một lần, nhưng hồ sơ nộp lại thì không rút được nữa.",
      "Mục **Lời mời và lượt xem hồ sơ** (trong Tài khoản) cho biết công ty nào đã mở hồ sơ của bạn và xem lúc nào.",
      "Lời mời phỏng vấn được nhà tuyển dụng gửi tới **email** của bạn (ghi thời gian, địa điểm), kèm số điện thoại và email của công ty. Hãy kiểm tra hộp thư, cả mục Thư rác, và trả lời trực tiếp nhà tuyển dụng.",
      "Được nhận thì hãy chú ý **email**, **điện thoại** và **tin nhắn trên ViệcSV**: nhà tuyển dụng sẽ liên hệ trao đổi lịch làm việc. Thông tin liên hệ của nhà tuyển dụng hiện ngay trong hồ sơ được nhận.",
      "Khi có kết quả, bạn nhận thông báo ở **cái chuông** ở đầu màn hình và một **email**. Không muốn nhận email thì tắt ở ô \"Gửi email khi có việc quan trọng\" ngay trong cái chuông."
    ]
  },
  {
    "id": "nhan-tin",
    "title": "Nhắn tin với nhà tuyển dụng",
    "body": [
      "Sau khi nộp hồ sơ vào một tin, bạn nhắn được cho nhà tuyển dụng của tin đó để hỏi thêm về công việc.",
      "Mọi cuộc trò chuyện nằm ở tab **Tin nhắn**. Có tin mới thì tab hiện số chưa đọc."
    ]
  },
  {
    "id": "danh-gia",
    "title": "Đánh giá sau khi làm việc",
    "body": [
      "Hai bên đánh giá nhau sau khi làm việc. Nhà tuyển dụng đánh giá bạn (đúng giờ, thái độ), đánh giá hiện ở mục **Đánh giá**, tab **Đánh giá về bạn**. Bạn đánh giá nhà tuyển dụng (trả lương đúng hẹn, công việc đúng mô tả). Đánh giá nhà tuyển dụng hiện công khai ở trang công ty, không ghi tên bạn.",
      "Khi đã làm xong hoặc đã nghỉ việc, vào tab **Chờ đánh giá** và bấm **Đã làm xong**. Nhà tuyển dụng cũng phải bấm, bên nào bấm trước thì bên kia có 7 ngày để bấm theo, quá hạn hệ thống tự xác nhận. Làm bao lâu cũng được, không có hạn. Sau khi hai bên đã xác nhận, mỗi bên có **7 ngày** để đánh giá. Đánh giá **ẩn** tới khi cả hai cùng đánh giá xong, hết 7 ngày thì hiện đánh giá của bên đã viết.",
      "Chấm 1-2 sao thì phải nêu lý do (tối thiểu 30 ký tự) và **gửi kèm ảnh minh chứng** (tối đa 3 ảnh), chấm từ 3 sao thì không cần ảnh. Gửi rồi không sửa được.",
      "Dưới mỗi đánh giá về mình, bạn viết được một **phản hồi**. Đánh giá từ 3 sao trở xuống mà không đúng sự thật thì bấm **Báo cáo sai sự thật**, tường thuật lại sự việc và gửi kèm tối đa 3 ảnh minh chứng. Quản trị viên xem xét rồi gỡ hoặc giữ lại đánh giá.",
      "Các dịch vụ của ViệcSV (gợi ý việc làm, trợ lý AI) đều có nút **Đánh giá dịch vụ**. Chấm 1-2 sao thì nêu lý do để chúng tôi cải thiện."
    ]
  },
  {
    "id": "an-toan",
    "title": "Giữ an toàn khi tìm việc",
    "body": [
      "**Không đóng bất kỳ khoản tiền nào** để được nhận việc (phí giữ chỗ, đồng phục, đặt cọc), và không giao giấy tờ gốc cho nơi tuyển dụng.",
      "Ưu tiên công ty có nhãn **Đã xác minh**.",
      "Thấy tin có dấu hiệu lừa đảo, bấm **Báo xấu** ở cuối trang chi tiết tin, nêu lý do và gửi kèm ảnh chụp tin nhắn nếu có. Đây là cách báo cho quản trị viên. Nhà tuyển dụng không biết ai báo.",
      "Muốn **xóa tài khoản**: vào mục **Xóa tài khoản**, nêu lý do rồi nhập mã gửi về email là xóa ngay. Còn công việc đang làm thì chưa xóa được. Email và số điện thoại đã xóa không đăng ký lại được trong 90 ngày."
    ]
  },
  {
    "id": "ho-tro",
    "title": "Trợ lý AI",
    "body": [
      "Bấm biểu tượng **ngôi sao** ở góc trên bên phải (hoặc mục **Trợ lý AI** trong Tài khoản) để hỏi trợ lý AI, ví dụ \"tìm việc phục vụ buổi tối\" hay \"hồ sơ của tôi còn thiếu gì\". Mỗi ngày hỏi được 40 câu. AI có thể trả lời sai nên hãy kiểm tra lại thông tin quan trọng."
    ]
  }
]

export const EMPLOYER_GUIDE_STEPS: ContentSection[] = [
  {
    "id": "dang-ky",
    "title": "Đăng ký tài khoản",
    "body": [
      "Bấm **Tạo tài khoản mới** ở màn hình đăng nhập, chọn **Nhà tuyển dụng**, nhập tên doanh nghiệp hoặc cửa hàng, email, số điện thoại và mật khẩu.",
      "Nhập mã xác thực (OTP) được gửi tới email để kích hoạt tài khoản."
    ]
  },
  {
    "id": "xac-minh",
    "title": "Điền hồ sơ doanh nghiệp và chờ xác minh",
    "body": [
      "Vào tab **Tài khoản**, **Hồ sơ doanh nghiệp** và điền các mục bắt buộc: **thành phố, địa chỉ, người phụ trách, số điện thoại** và **mã số thuế**.",
      "Mã số thuế nhận ba dạng: 10 số của công ty, 10 số kèm 3 số chi nhánh (ví dụ 0312345678-001), hoặc số CCCD 12 số của chủ cửa hàng.",
      "Điền đủ thì hồ sơ được gửi cho quản trị viên **xác minh**. Trong lúc chờ, các mục Tin tuyển dụng, Ứng viên đã chốt và Tin nhắn tạm khóa. Dải thông báo ở trang **Tổng quan** cho biết hồ sơ đang ở bước nào hoặc bị từ chối vì sao.",
      "Đã xác minh mà đổi tên doanh nghiệp hoặc mã số thuế thì phải chờ xác minh lại."
    ]
  },
  {
    "id": "dang-tin",
    "title": "Đăng tin tuyển dụng",
    "body": [
      "Vào tab **Tin tuyển dụng**, bấm **Đăng tin mới**. Điền tên vị trí, ngành nghề, mức lương, ca làm, **số giờ mỗi ca** (khi trả lương theo giờ), **số buổi mỗi tuần**, số lượng cần tuyển, hạn nộp, mô tả, yêu cầu và quyền lợi. Form tự tính ước tính thu nhập mỗi tuần để sinh viên dễ so sánh.",
      "Chọn **hình thức**: bán thời gian (làm lâu dài theo ca) hoặc thời vụ (làm ngắn hạn theo đợt).",
      "Chọn **hồ sơ ứng tuyển**: không cần CV hoặc yêu cầu CV.",
      "Ghim vị trí làm việc trên bản đồ để tin xuất hiện khi sinh viên tìm \"Việc gần tôi\"."
    ]
  },
  {
    "id": "phi",
    "title": "Loại tin, phí và thanh toán",
    "body": [
      "Phí đăng tin tính theo **thời gian tin hiển thị** và **dung lượng ảnh**: phí = đơn giá mỗi ngày × số ngày hiển thị + phí ảnh. Đơn giá mỗi ngày: **tin thường 1.000 đ**, **tin nổi bật 1.500 đ**, **tin tuyển gấp 2.000 đ**. Số ngày hiển thị tính từ lúc thanh toán tới hết hạn nộp hồ sơ (tối đa 90 ngày). Phí thấp nhất 2.000 đ.",
      "Mỗi tin đính kèm được tối đa 5 ảnh. Ảnh được tự thu nhỏ khi tải lên, mỗi ảnh tính 1.000 đ cho mỗi 100 KB, làm tròn lên (ảnh dưới 100 KB tính 1.000 đ). Không đăng ảnh thì không mất phí ảnh. Trang đăng tin hiện **phí dự kiến** ngay khi bạn chọn hạn nộp, loại tin và ảnh.",
      "Khi sinh viên tìm việc, tin tuyển gấp xếp trên cùng, rồi tới nổi bật, rồi tin thường. Hai loại trả phí cao còn có mục riêng trên trang chủ.",
      "Mỗi tài khoản được **miễn phí tin thường đầu tiên** nếu tin hiển thị tối đa 7 ngày và không đăng ảnh.",
      "Bạn có thể ghi **ngành học phù hợp** cho tin. Sinh viên đang học đúng ngành đó được gợi ý tin của bạn trước, và bạn thấy họ ở đầu mục Tìm ứng viên.",
      "Quy trình: đăng tin → quản trị viên duyệt nội dung → tin chuyển sang **Chờ thanh toán** → bạn quét mã QR chuyển khoản → tin hiển thị. Duyệt trước, thu sau, nên tin bị từ chối thì bạn chưa mất tiền.",
      "Xem lại mọi giao dịch ở **Lịch sử thanh toán** (trong Tài khoản). Giao dịch đang chờ thì bấm \"Thanh toán tiếp\" để mở lại mã QR."
    ]
  },
  {
    "id": "quan-ly-tin",
    "title": "Sửa và đóng tin",
    "body": [
      "Tin còn chờ duyệt, bị từ chối hoặc chờ thanh toán thì bấm **Sửa** ở tab Tin tuyển dụng để chỉnh nội dung, sửa xong tin quay về chờ duyệt. **Tin đã thanh toán thì không sửa được nữa**, muốn đổi nội dung thì đóng tin và đăng tin mới.",
      "Tin vi phạm điều khoản sẽ bị quản trị viên đóng hẳn, phí đã thanh toán không được hoàn lại.",
      "Tuyển đủ hoặc không cần nữa thì bấm **Đóng tin**. Tin quá hạn nộp hiện nhãn \"Hết hạn\" và không còn hiển thị cho sinh viên."
    ]
  },
  {
    "id": "ung-vien",
    "title": "Xem và duyệt hồ sơ ứng viên",
    "body": [
      "Có hồ sơ mới thì bạn nhận thông báo ở biểu tượng chuông trên đầu màn hình. Bấm **Ứng viên** ở tin tương ứng để xem danh sách.",
      "Mỗi hồ sơ có thông tin học vấn, giới thiệu, kỹ năng, lời nhắn, CV (nếu có) và điểm đánh giá từ các nhà tuyển dụng trước. Bạn mở danh sách là ứng viên được báo \"nhà tuyển dụng đã xem hồ sơ\".",
      "Gắn trạng thái cho từng hồ sơ: **Đã xem xét**, **Đã phỏng vấn**, rồi **Tuyển dụng** hoặc **Từ chối** (có thể kèm phản hồi). Danh sách lọc được theo trạng thái. Ứng viên được báo mỗi lần trạng thái đổi.",
      "Muốn phỏng vấn thì bấm **Gửi email mời phỏng vấn**: ViệcSV điền sẵn một mẫu thư, bạn ghi thời gian, địa điểm rồi gửi. Thư tới email của ứng viên kèm thông tin liên hệ của doanh nghiệp để ứng viên trả lời bạn.",
      "Hệ thống không cho tuyển quá số lượng cần tuyển. Tuyển đủ thì tin tự ngừng nhận hồ sơ."
    ]
  },
  {
    "id": "tim-ung-vien",
    "title": "Tìm ứng viên và mời ứng tuyển",
    "body": [
      "Mục **Tìm ứng viên** (miễn phí, cần doanh nghiệp đã xác minh) liệt kê sinh viên đã điền đủ hồ sơ và cho phép nhà tuyển dụng tìm thấy.",
      "Chọn một tin ở ô **Phù hợp với tin** để xếp ứng viên theo mức phù hợp: hợp ngành học, kỹ năng (AI so theo nghĩa), cùng thành phố, muốn làm ca của tin.",
      "Danh sách chỉ hiện ngành học, năm học, thành phố, kỹ năng, ca muốn làm và tên viết tắt. Bấm **Mở hồ sơ** để thấy họ tên, ảnh, trường, đánh giá, số điện thoại, email, CV. Mỗi ngày xem được tối đa 5 hồ sơ mới (mở lại hồ sơ đã xem trong ngày không tính). Cần xem thêm thì bấm **Mở khóa 24 giờ** và thanh toán 10.000 đ qua mã QR: trong 24 giờ kể từ lúc thanh toán, bạn xem không giới hạn. Hết 24 giờ thì quay về 5 hồ sơ mỗi ngày.",
      "Ở hồ sơ, chọn một tin đang tuyển và bấm **Gửi lời mời**: ứng viên nhận thông báo và email có liên kết tới tin. Ứng viên ứng tuyển thì hồ sơ hiện ở trang Ứng viên của tin như bình thường."
    ]
  },
  {
    "id": "nhan-tin",
    "title": "Nhắn tin với ứng viên",
    "body": [
      "Sinh viên đã nộp hồ sơ vào tin của bạn có thể nhắn tin cho bạn. Bạn trả lời ở mục **Tin nhắn**.",
      "Bấm **Nhận** một hồ sơ thì bạn cũng chủ động nhắn được cho sinh viên đó để hẹn lịch, trao đổi công việc.",
      "Tab **Tin nhắn** hiện số tin chưa đọc."
    ]
  },
  {
    "id": "theo-doi",
    "title": "Theo dõi quá trình tuyển dụng",
    "body": [
      "Mục **Theo dõi tuyển dụng** (trong Tài khoản) cho biết số tin đang tuyển, lượt xem, số hồ sơ nhận được và số hồ sơ còn chờ xử lý, kèm biểu đồ hồ sơ trong 30 ngày gần nhất.",
      "Bảng \"Tiến độ từng tin\" cho thấy tin nào đã nhận được bao nhiêu trên số cần tuyển và còn mấy ngày hết hạn."
    ]
  },
  {
    "id": "danh-gia",
    "title": "Xác nhận làm xong và đánh giá",
    "body": [
      "Khi sinh viên đã làm xong hoặc nghỉ việc, vào **Tài khoản**, **Đánh giá** và bấm **Đã làm xong**. Sinh viên cũng phải bấm, bên nào bấm trước thì bên kia có 7 ngày để bấm theo, quá hạn hệ thống tự xác nhận. Làm bao lâu cũng được, không có hạn. Bấm rồi không rút lại.",
      "Đánh giá gồm số sao chung, hai tiêu chí (đúng giờ, thái độ) và nhận xét. Chấm 1-2 sao phải nêu lý do tối thiểu 30 ký tự và gửi kèm ảnh minh chứng (tối đa 3 ảnh, sinh viên đó, các nhà tuyển dụng và quản trị viên xem được). Sau khi hai bên đã xác nhận, mỗi bên có 7 ngày để đánh giá, gửi rồi không sửa được. Đánh giá ẩn tới khi cả hai cùng đánh giá xong, hết 7 ngày thì hiện đánh giá của bên đã viết.",
      "Sinh viên cũng đánh giá bạn (trả lương đúng hẹn, công việc đúng mô tả), hiện công khai ở trang công ty của bạn, không ghi tên sinh viên. Sinh viên chấm 1-2 sao cũng phải gửi kèm ảnh minh chứng, ảnh hiện công khai cùng đánh giá. Bạn viết được một **phản hồi** dưới mỗi đánh giá về mình, và **báo cáo** đánh giá từ 3 sao trở xuống nếu sai sự thật. Quản trị viên xem minh chứng của hai bên rồi gỡ hoặc giữ lại đánh giá.",
      "Phí đăng tin, gói mở khóa xem hồ sơ và trợ lý AI đều có nút **Đánh giá dịch vụ**. Chấm 1-2 sao thì nêu lý do để chúng tôi cải thiện."
    ]
  },
  {
    "id": "ho-tro",
    "title": "Góp ý và trợ lý AI",
    "body": [
      "Chưa có ngành nghề hoặc địa điểm bạn cần, hoặc muốn nhắn điều gì cho quản trị viên? Vào **Tài khoản**, **Góp ý**. Quản trị viên duyệt thì mục mới vào danh mục ngay. Mỗi tài khoản có tối đa 5 góp ý đang chờ.",
      "Bấm biểu tượng **ngôi sao** ở góc trên bên phải (hoặc mục **Trợ lý AI** trong Tài khoản) để nhờ trợ lý AI viết tin tuyển dụng hoặc giải đáp cách dùng. Mỗi ngày hỏi được 40 câu. Hãy đọc lại nội dung AI viết trước khi đăng.",
      "Muốn **xóa tài khoản**: vào **Tài khoản**, **Xóa tài khoản**, nêu lý do rồi nhập mã gửi về email là xóa ngay. Còn công việc đang làm, hoặc còn tin đang hiển thị, chờ duyệt, chờ thanh toán thì chưa xóa được. Email và số điện thoại đã xóa không đăng ký lại được trong 90 ngày."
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
      "Bạn tự xóa tài khoản được ở mục Xóa tài khoản, xác nhận bằng mã gửi về email, khi không còn việc dang dở (đang làm việc, tin đang hiển thị, chờ duyệt, chờ thanh toán). Thông tin cá nhân bị xóa (trừ email, chỉ quản trị viên xem được), đánh giá và giao dịch được giữ nhưng không ghi tên. Không khôi phục được. Email và số điện thoại đó không đăng ký lại được trong 90 ngày."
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
      "Khi xóa tài khoản, ViệcSV giữ lại địa chỉ email để quản trị viên đối chiếu khi cần, và mã băm một chiều của email, số điện thoại để chặn đăng ký lại trong 90 ngày."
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
