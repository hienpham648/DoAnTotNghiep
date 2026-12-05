import {
  Bell, BriefcaseBusiness, Building2, CreditCard, FileText, Flag, GraduationCap, LifeBuoy, LineChart, MapPinned, MessageCircle, Search, Send, Star, UserPlus, UserRound, UserSearch, Users, type LucideIcon,
} from 'lucide-react'
import logo from '../../assets/logo.png'

/** Logo ViệcSV dùng như một icon (bước Trợ lý AI): đúng hình nút trợ lý ở góc màn hình. */
const LogoIcon = (({ className }: { className?: string }) => <img src={logo} alt="" className={className} />) as unknown as LucideIcon
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

interface Step {
  id: string
  icon: LucideIcon
  title: string
  /** Các ý chính, mỗi ý một gạch đầu dòng */
  points: ReactNode[]
  /** Nút dẫn tới trang liên quan (trang cần đăng nhập thì web tự đưa sang đăng nhập trước) */
  links?: { to: string; label: string }[]
}

const B = ({ children }: { children: ReactNode }) => <b className="font-semibold text-slate-900">{children}</b>

const STUDENT: Step[] = [
  {
    id: 'dang-ky', icon: UserPlus, title: 'Đăng ký tài khoản',
    points: [
      <>Bấm <B>Đăng ký</B>, chọn vai trò <B>Sinh viên</B> rồi nhập họ tên, email, số điện thoại và mật khẩu. Nếu bạn có email trường (đuôi .edu.vn), hãy dùng email đó để được gắn huy hiệu <B>Sinh viên</B>.</>,
      <>ViệcSV gửi mã xác thực (OTP) đến email của bạn. Nhập mã để kích hoạt tài khoản. Nếu chưa thấy thư, hãy xem mục Thư rác hoặc đợi 60 giây rồi bấm gửi lại.</>,
      <>Khi quên mật khẩu, bạn bấm <B>Quên mật khẩu?</B> ở trang đăng nhập, nhập email, điền mã nhận được rồi đặt mật khẩu mới.</>,
    ],
    links: [{ to: '/register', label: 'Đăng ký' }, { to: '/login', label: 'Đăng nhập' }],
  },
  {
    id: 'ho-so', icon: UserRound, title: 'Hoàn thiện hồ sơ',
    points: [
      <>Vào <B>Hồ sơ của tôi</B> và điền các mục bắt buộc: <B>số điện thoại, ngày sinh, thành phố đang ở, giới thiệu bản thân</B> và <B>kỹ năng</B>. Tài khoản dùng email trường điền thêm <B>trường, ngành học, năm học</B>. Tài khoản khác chọn <B>Đã tốt nghiệp</B> (điền thêm trường, ngành học, năm tốt nghiệp) hoặc <B>Tự do</B>. Hồ sơ còn thiếu mục nào thì chưa ứng tuyển được.</>,
      <>Bạn có thể tải lên <B>CV dạng PDF</B> (tối đa 5 MB). Những tin ghi "Yêu cầu CV" chỉ nhận hồ sơ đã có CV.</>,
      <>Chưa có CV thì vào mục <B>Tạo CV</B>. Thông tin trong hồ sơ được điền sẵn, bạn bổ sung mục tiêu, kinh nghiệm, hoạt động, chứng chỉ, chọn một trong 3 mẫu (cổ điển, hiện đại, có ảnh) và xem trước. Khi vừa ý, bấm <B>Dùng làm CV của tôi</B> để ứng tuyển bằng CV này, hoặc tải file PDF về máy.</>,
      <>Bạn tự quyết định có cho nhà tuyển dụng tìm thấy mình hay không bằng ô <B>Cho phép nhà tuyển dụng tìm thấy hồ sơ</B>. Khi bật, nhà tuyển dụng đã xác minh có thể thấy hồ sơ của bạn ở mục Tìm ứng viên, xem số điện thoại, email, CV và <B>mời bạn ứng tuyển</B>. Lời mời được báo qua thông báo, email và nằm ở mục <B>Lượt xem hồ sơ</B>.</>,
      <>Phần <B>Hồ sơ giấy tờ</B> ở cuối trang là không bắt buộc. Tại đây bạn bổ sung lý lịch, thêm ảnh <B>văn bằng, chứng chỉ</B>, <B>CCCD</B>, <B>giấy khám sức khỏe</B>. Khi cần nộp hồ sơ giấy, bấm <B>Xuất hồ sơ</B>, chọn những phần muốn đưa vào rồi tải về dạng một file PDF gộp, nhiều file riêng trong một file nén, hoặc file Word để tự sửa sơ yếu lý lịch.</>,
      <>Giấy tờ mặc định <B>chỉ mình bạn xem được</B>. Khi đã được nhận, nhà tuyển dụng có thể gửi yêu cầu xem trong <B>Tin nhắn</B>. Bạn chọn phần được xem hoặc từ chối, quyền xem hết hạn sau 7 ngày và bạn có thể <B>thu hồi</B> bất cứ lúc nào. Nếu bổ sung giấy tờ sau đó, bấm <B>Cho xem thêm</B>, thời hạn 7 ngày được tính lại.</>,
      <>Khi đăng ký, bạn được gán ngẫu nhiên một hình đại diện có sẵn. Bạn có thể thay bằng ảnh của mình ngay trong trang hồ sơ (JPG, PNG hoặc WebP).</>,
    ],
    links: [{ to: '/student/profile', label: 'Mở hồ sơ của tôi' }],
  },
  {
    id: 'tim-viec', icon: Search, title: 'Tìm việc phù hợp',
    points: [
      <>Vào menu <B>Việc làm</B>, chọn <B>Tìm việc làm</B>, hoặc gõ từ khóa vào ô tìm kiếm ở trang chủ.</>,
      <>Bạn có thể lọc theo <B>khu vực, ngành nghề, hình thức</B> (bán thời gian hoặc thời vụ), <B>yêu cầu CV</B>, loại tin, cách trả lương (theo giờ, ca, tháng) và mức lương. Mỗi tin có dòng <B>ước tính thu nhập mỗi tuần</B> để bạn so sánh nhanh.</>,
      <>Tin <B>Tuyển gấp</B> và <B>Nổi bật</B> được xếp trước tin thường.</>,
      <>Bấm biểu tượng trái tim để lưu tin và xem lại ở mục <B>Việc đã lưu</B>.</>,
      <>Mục <B>Việc làm quanh bạn</B> gợi ý việc dựa trên ngành học, kỹ năng, ca làm bạn chọn ở <B>Tùy chỉnh gợi ý</B> và khoảng cách đến vị trí của bạn. Mỗi tin có phần trăm phù hợp kèm lý do. Tin không hợp thì bấm <B>Không quan tâm</B>. Trang chi tiết tin cũng cho biết bạn phù hợp đến đâu và còn thiếu gì.</>,
    ],
    links: [{ to: '/student/recommended', label: 'Việc làm quanh bạn' }, { to: '/jobs', label: 'Tìm việc làm' }, { to: '/jobs?cv=none', label: 'Việc không cần CV' }],
  },
  {
    id: 'viec-gan-toi', icon: MapPinned, title: 'Tìm việc gần chỗ bạn',
    points: [
      <>Đăng nhập tài khoản sinh viên, vào <B>Việc làm quanh bạn</B> rồi cho phép trình duyệt dùng vị trí hiện tại. Bạn cũng có thể tự chọn một điểm trên bản đồ, ví dụ cổng trường.</>,
      <>Chọn bán kính từ 500 m đến 20 km. Ghim trên bản đồ đổi màu theo mức phù hợp: xanh từ 70%, cam từ 50%, xám dưới 50%. Danh sách bên dưới xếp theo <B>Phù hợp nhất</B> hoặc <B>Gần nhất</B>. Nhiều việc cùng một địa điểm được gom thành một ghim có ghi số việc.</>,
      <>Trang chi tiết tin có bản đồ nơi làm việc và nút <B>Chỉ đường</B> mở Google Maps.</>,
    ],
    links: [{ to: '/student/recommended', label: 'Mở Việc làm quanh bạn' }],
  },
  {
    id: 'ung-tuyen', icon: Send, title: 'Ứng tuyển',
    points: [
      <>Mở tin, đọc kỹ mô tả, yêu cầu, ca làm và hạn nộp rồi bấm <B>Ứng tuyển ngay</B>. Bạn có thể gửi kèm một lời nhắn cho nhà tuyển dụng.</>,
      <>CV đang có trong hồ sơ được gửi kèm tự động. Sau này bạn đổi CV, những hồ sơ đã nộp vẫn giữ bản CV tại thời điểm nộp.</>,
      <>Bạn không thể nộp hai hồ sơ cùng lúc cho một tin. Tin đã tuyển đủ người hoặc quá hạn thì không nhận thêm hồ sơ.</>,
    ],
  },
  {
    id: 'theo-doi', icon: Bell, title: 'Theo dõi hồ sơ và phỏng vấn',
    points: [
      <>Vào <B>Việc đã ứng tuyển</B> để theo dõi từng hồ sơ. Trạng thái lần lượt là <B>Đã ứng tuyển</B>, <B>Nhà tuyển dụng đã xem</B>, <B>Đã được xem xét</B>, <B>Đã phỏng vấn</B>, cuối cùng là <B>Được nhận</B> hoặc <B>Chưa phù hợp</B>, kèm phản hồi của nhà tuyển dụng nếu có.</>,
      <>Khi hồ sơ chưa có kết quả mà bạn đổi ý, bấm <B>Rút hồ sơ</B> và chọn lý do. Nhà tuyển dụng được báo kèm lý do đó. Sau khi rút, bạn được ứng tuyển lại tin này một lần, và hồ sơ nộp lại thì không rút được nữa.</>,
      <>Mục <B>Lượt xem hồ sơ</B> cho biết công ty nào đã mở hồ sơ của bạn và vào lúc nào.</>,
      <>Lời mời phỏng vấn được gửi đến <B>email</B> của bạn, ghi rõ thời gian, địa điểm, số điện thoại và email của công ty. Hãy kiểm tra cả mục Thư rác và trả lời trực tiếp cho nhà tuyển dụng.</>,
      <>Mỗi khi trạng thái thay đổi, bạn nhận thông báo ở <B>biểu tượng chuông</B>. Những việc quan trọng còn được gửi qua <B>email</B>. Nếu không muốn nhận email, hãy tắt ô "Gửi email khi có việc quan trọng" ngay trong phần thông báo.</>,
      <>Khi được nhận, thông tin liên hệ của nhà tuyển dụng hiện ngay trong hồ sơ. Bạn nhớ theo dõi <B>email</B>, <B>điện thoại</B> và <B>tin nhắn trên ViệcSV</B> để thống nhất lịch làm việc.</>,
    ],
    links: [{ to: '/student/applications', label: 'Việc đã ứng tuyển' }],
  },
  {
    id: 'nhan-tin', icon: MessageCircle, title: 'Nhắn tin với nhà tuyển dụng',
    points: [
      <>Sau khi nộp hồ sơ vào một tin, bạn có thể nhắn cho nhà tuyển dụng của tin đó để hỏi thêm về công việc.</>,
      <>Mọi cuộc trò chuyện nằm ở mục <B>Tin nhắn</B>. Khi có tin mới, biểu tượng tin nhắn trên thanh đầu trang hiện số chưa đọc.</>,
    ],
    links: [{ to: '/student/messages', label: 'Mở tin nhắn' }],
  },
  {
    id: 'danh-gia', icon: Star, title: 'Đánh giá sau khi làm việc',
    points: [
      <>Khi đã làm xong hoặc đã nghỉ việc, bạn vào mục <B>Đánh giá</B>, tab <B>Chờ đánh giá</B> và bấm <B>Đã làm xong</B>. Nhà tuyển dụng cũng cần xác nhận. Bên nào bấm trước thì bên kia có 7 ngày để bấm theo, quá thời gian đó hệ thống tự xác nhận. Công việc kéo dài bao lâu cũng được.</>,
      <>Sau khi hai bên đã xác nhận, mỗi bên có <B>7 ngày</B> để đánh giá. Bạn chấm nhà tuyển dụng về việc trả lương đúng hẹn và công việc đúng mô tả, nhà tuyển dụng chấm bạn về đúng giờ và thái độ. Đánh giá được <B>giấu</B> cho đến khi cả hai cùng gửi, hết 7 ngày thì đánh giá của bên đã viết sẽ hiện ra.</>,
      <>Chấm 1-2 sao cần nêu lý do (tối thiểu 30 ký tự) và <B>gửi kèm ảnh minh chứng</B> (tối đa 3 ảnh). Đánh giá đã gửi thì không sửa được.</>,
      <>Đánh giá về bạn nằm ở tab <B>Đánh giá về bạn</B>. Đánh giá bạn viết cho nhà tuyển dụng hiện công khai ở trang công ty và không ghi tên bạn.</>,
      <>Bạn có thể viết <B>phản hồi</B> dưới mỗi đánh giá về mình. Với đánh giá từ 3 sao trở xuống mà không đúng sự thật, bấm <B>Báo cáo sai sự thật</B>, kể lại sự việc và gửi tối đa 3 ảnh minh chứng. Quản trị viên sẽ xem xét rồi gỡ hoặc giữ lại đánh giá.</>,
      <>Bạn cũng có thể góp ý về gợi ý việc làm và trợ lý AI bằng nút <B>Đánh giá dịch vụ</B>. Nếu chấm 1-2 sao, hãy cho biết lý do để ViệcSV cải thiện.</>,
    ],
    links: [{ to: '/student/reviews', label: 'Mục Đánh giá' }],
  },
  {
    id: 'an-toan', icon: Flag, title: 'Giữ an toàn khi tìm việc',
    points: [
      <><B>Không đóng bất kỳ khoản tiền nào</B> để được nhận việc, kể cả phí giữ chỗ, tiền đồng phục hay tiền đặt cọc. Không giao giấy tờ gốc cho nơi tuyển dụng.</>,
      <>Ưu tiên những công ty có nhãn <B>Đã xác minh</B>.</>,
      <>Gặp tin có dấu hiệu lừa đảo, bấm <B>Báo xấu</B> ở cuối trang chi tiết tin, nêu lý do và gửi kèm ảnh chụp tin nhắn nếu có. Báo cáo được gửi đến quản trị viên, nhà tuyển dụng không biết ai đã báo.</>,
      <>Khi không còn nhu cầu sử dụng, bạn vào mục <B>Xóa tài khoản</B>, nêu lý do rồi nhập mã gửi về email. Tài khoản đang có công việc chưa hoàn thành thì chưa xóa được.</>,
    ],
  },
  {
    id: 'ho-tro', icon: LogoIcon, title: 'Trợ lý AI',
    points: [
      <>Bấm nút tròn có logo ở <B>góc dưới bên phải</B> để hỏi trợ lý AI, ví dụ "tìm việc phục vụ buổi tối" hay "hồ sơ của tôi còn thiếu gì".</>,
      <>Mỗi ngày bạn hỏi được 40 câu. AI vẫn có thể trả lời sai, vì vậy hãy kiểm tra lại những thông tin quan trọng.</>,
    ],
  },
]

const EMPLOYER: Step[] = [
  {
    id: 'dang-ky', icon: UserPlus, title: 'Đăng ký tài khoản',
    points: [
      <>Bấm <B>Đăng ký</B>, chọn vai trò <B>Nhà tuyển dụng</B> rồi nhập tên doanh nghiệp hoặc cửa hàng, email, số điện thoại và mật khẩu.</>,
      <>Nhập mã xác thực (OTP) được gửi đến email để kích hoạt tài khoản.</>,
    ],
    links: [{ to: '/register', label: 'Đăng ký' }, { to: '/login', label: 'Đăng nhập' }],
  },
  {
    id: 'xac-minh', icon: Building2, title: 'Hoàn thiện hồ sơ doanh nghiệp và chờ xác minh',
    points: [
      <>Vào <B>Hồ sơ doanh nghiệp</B> và điền các mục bắt buộc: <B>mã số thuế, địa chỉ, thành phố, người phụ trách</B> và <B>số điện thoại</B>.</>,
      <>Ô mã số thuế chấp nhận mã 10 số của công ty, mã 10 số kèm 3 số chi nhánh (ví dụ 0312345678-001), hoặc số CCCD 12 số của chủ cửa hàng.</>,
      <>Khi đã điền đủ, hồ sơ được gửi cho quản trị viên <B>xác minh</B>. Trong thời gian chờ, các chức năng tuyển dụng như đăng tin, tìm ứng viên và tin nhắn tạm khóa. Dải thông báo ở đầu trang cho biết hồ sơ đang ở bước nào, nếu bị từ chối thì có kèm lý do.</>,
      <>Doanh nghiệp đã xác minh mà đổi tên hoặc mã số thuế sẽ cần được xác minh lại.</>,
    ],
    links: [{ to: '/employer/profile', label: 'Mở hồ sơ doanh nghiệp' }],
  },
  {
    id: 'dang-tin', icon: BriefcaseBusiness, title: 'Đăng tin tuyển dụng',
    points: [
      <>Vào <B>Tin tuyển dụng</B> và bấm <B>Đăng tin mới</B>. Điền vị trí, ngành nghề, số lượng cần tuyển, mức lương, ca làm, <B>số giờ mỗi ca</B> (khi trả lương theo giờ), <B>số buổi mỗi tuần</B>, hạn nộp, mô tả, yêu cầu và quyền lợi. Hệ thống tự ước tính thu nhập mỗi tuần để sinh viên dễ so sánh.</>,
      <>Chọn <B>hình thức</B> bán thời gian (làm lâu dài theo ca) hoặc thời vụ (làm ngắn hạn theo đợt).</>,
      <>Chọn <B>hồ sơ ứng tuyển</B>: yêu cầu CV hoặc không cần CV.</>,
      <>Ghim vị trí làm việc trên bản đồ để tin xuất hiện trong mục <B>Việc làm quanh bạn</B> của sinh viên ở gần.</>,
      <>Bạn có thể ghi thêm <B>ngành học phù hợp</B>. Sinh viên đúng ngành được gợi ý tin của bạn trước và được xếp cao ở mục Tìm ứng viên.</>,
    ],
    links: [{ to: '/employer/jobs/new', label: 'Đăng tin mới' }],
  },
  {
    id: 'phi', icon: CreditCard, title: 'Loại tin, phí và thanh toán',
    points: [
      <>Có ba loại tin với đơn giá mỗi ngày hiển thị: <B>tin thường 1.000 đ</B>, <B>tin nổi bật 1.500 đ</B>, <B>tin tuyển gấp 2.000 đ</B>. Khi sinh viên tìm việc, tin tuyển gấp xếp trên cùng, kế đến là tin nổi bật rồi tin thường. Hai loại trả phí cao còn có mục riêng trên trang chủ.</>,
      <>Tổng phí gồm đơn giá mỗi ngày nhân với số ngày hiển thị, cộng thêm phí ảnh. Số ngày hiển thị tính từ lúc thanh toán đến hết hạn nộp hồ sơ, tối đa 90 ngày. Phí thấp nhất là 2.000 đ.</>,
      <>Mỗi tin đính kèm được tối đa 5 ảnh. Ảnh được tự thu nhỏ khi tải lên và tính 1.000 đ cho mỗi 100 KB, làm tròn lên. Không đăng ảnh thì không mất phí ảnh. Trang đăng tin hiện <B>phí dự kiến</B> ngay khi bạn chọn hạn nộp, loại tin và ảnh.</>,
      <>Mỗi tài khoản được <B>miễn phí tin thường đầu tiên</B> nếu tin hiển thị tối đa 7 ngày và không đăng ảnh.</>,
      <>Tin được quản trị viên duyệt nội dung trước. Tin có phí sau đó chuyển sang <B>Chờ thanh toán</B>, bạn quét mã QR chuyển khoản và tin hiển thị. Tin miễn phí hiển thị ngay khi được duyệt. Tin bị từ chối thì bạn không mất tiền.</>,
      <>Mọi giao dịch được lưu ở <B>Lịch sử thanh toán</B>. Với giao dịch đang chờ, bấm <B>Thanh toán tiếp</B> để mở lại mã QR.</>,
    ],
    links: [{ to: '/employer/payments', label: 'Lịch sử thanh toán' }],
  },
  {
    id: 'quan-ly-tin', icon: FileText, title: 'Sửa và đóng tin',
    points: [
      <>Tin đang chờ duyệt, bị từ chối hoặc chờ thanh toán thì mở nút ba chấm ở trang Tin tuyển dụng và chọn <B>Sửa tin</B>. Tin sửa xong quay về trạng thái chờ duyệt. <B>Tin đã thanh toán thì không sửa được</B>, nếu muốn đổi nội dung bạn đóng tin cũ và đăng tin mới.</>,
      <>Khi đã tuyển đủ hoặc không còn nhu cầu, bấm <B>Đóng tin</B>. Tin quá hạn nộp được gắn nhãn "Hết hạn" và không còn hiển thị cho sinh viên.</>,
      <>Tin vi phạm điều khoản sẽ bị quản trị viên gỡ, phí đã thanh toán không được hoàn lại.</>,
    ],
    links: [{ to: '/employer/jobs', label: 'Tin tuyển dụng' }],
  },
  {
    id: 'ung-vien', icon: Users, title: 'Xem và duyệt hồ sơ ứng viên',
    points: [
      <>Có hồ sơ mới, bạn nhận thông báo ở <B>biểu tượng chuông</B>. Bấm <B>Ứng viên</B> ở tin tương ứng để xem danh sách.</>,
      <>Mỗi hồ sơ gồm học vấn, giới thiệu, kỹ năng, lời nhắn, CV (nếu có) và điểm đánh giá từ những nơi ứng viên từng làm. Khi bạn mở danh sách, ứng viên được báo là hồ sơ đã được xem.</>,
      <>Cập nhật trạng thái theo tiến trình: <B>Đã xem xét</B>, <B>Đã phỏng vấn</B>, rồi <B>Tuyển dụng</B> hoặc <B>Từ chối</B>, có thể kèm lời phản hồi. Ứng viên được thông báo mỗi lần trạng thái thay đổi.</>,
      <>Muốn hẹn phỏng vấn, bấm <B>Gửi email mời phỏng vấn</B>. Thư mẫu được soạn sẵn, bạn điền thời gian, địa điểm rồi gửi. Thư kèm thông tin liên hệ của doanh nghiệp để ứng viên trả lời.</>,
      <>Khi đã tuyển đủ số lượng, tin tự ngừng nhận hồ sơ.</>,
    ],
  },
  {
    id: 'tim-ung-vien', icon: UserSearch, title: 'Tìm ứng viên và mời ứng tuyển',
    points: [
      <>Mục <B>Tìm ứng viên</B> dành cho doanh nghiệp đã xác minh, gồm những sinh viên đã hoàn thiện hồ sơ và đồng ý cho nhà tuyển dụng tìm thấy.</>,
      <>Chọn một tin ở ô <B>Phù hợp với tin</B> để xếp ứng viên theo mức phù hợp, dựa trên ngành học, kỹ năng (AI so theo nghĩa), thành phố và ca muốn làm.</>,
      <>Danh sách chỉ hiện tên viết tắt cùng ngành học, năm học, thành phố, kỹ năng và ca muốn làm. Bấm <B>Mở hồ sơ</B> để xem họ tên, ảnh, trường, đánh giá, số điện thoại, email và CV.</>,
      <>Mỗi ngày bạn được mở miễn phí 5 hồ sơ mới, xem lại hồ sơ đã mở trong ngày không tính thêm. Cần xem nhiều hơn thì bấm <B>Mở khóa 24 giờ</B> và thanh toán 10.000 đ qua mã QR để xem không giới hạn trong 24 giờ.</>,
      <>Gặp ứng viên phù hợp, chọn một tin đang tuyển và bấm <B>Gửi lời mời</B>. Ứng viên nhận thông báo và email có liên kết đến tin.</>,
    ],
    links: [{ to: '/employer/candidates', label: 'Tìm ứng viên' }],
  },
  {
    id: 'nhan-tin', icon: MessageCircle, title: 'Nhắn tin với ứng viên',
    points: [
      <>Sinh viên đã nộp hồ sơ có thể nhắn tin cho bạn, bạn trả lời ở mục <B>Tin nhắn</B>.</>,
      <>Sau khi bấm <B>Tuyển dụng</B>, bạn có thể chủ động nhắn cho ứng viên để hẹn lịch và trao đổi công việc.</>,
      <>Số tin chưa đọc hiện trên thanh đầu trang và trong menu.</>,
    ],
    links: [{ to: '/employer/messages', label: 'Tin nhắn' }],
  },
  {
    id: 'theo-doi', icon: LineChart, title: 'Theo dõi quá trình tuyển dụng',
    points: [
      <>Mục <B>Theo dõi tuyển dụng</B> tổng hợp số tin đang tuyển, lượt xem, số hồ sơ đã nhận và số hồ sơ chờ xử lý, kèm biểu đồ hồ sơ trong 30 ngày gần nhất.</>,
      <>Bảng tiến độ cho biết mỗi tin đã tuyển được bao nhiêu người trên số cần tuyển và còn bao lâu thì hết hạn.</>,
    ],
    links: [{ to: '/employer/stats', label: 'Theo dõi tuyển dụng' }],
  },
  {
    id: 'danh-gia', icon: Star, title: 'Xác nhận làm xong và đánh giá',
    points: [
      <>Khi sinh viên đã làm xong hoặc nghỉ việc, vào mục <B>Đánh giá</B> và bấm <B>Đã làm xong</B>. Sinh viên cũng cần xác nhận. Bên nào bấm trước thì bên kia có 7 ngày để bấm theo, quá thời gian đó hệ thống tự xác nhận. Đã bấm thì không rút lại được.</>,
      <>Sau khi hai bên xác nhận, mỗi bên có 7 ngày để đánh giá. Bạn chấm số sao chung, hai tiêu chí đúng giờ, thái độ và viết nhận xét. Đánh giá được giấu cho đến khi cả hai cùng gửi, hết 7 ngày thì đánh giá của bên đã viết sẽ hiện ra. Đã gửi thì không sửa được.</>,
      <>Chấm 1-2 sao cần nêu lý do (tối thiểu 30 ký tự) và gửi kèm tối đa 3 ảnh minh chứng. Ảnh này chỉ sinh viên được đánh giá, các nhà tuyển dụng và quản trị viên xem được.</>,
      <>Sinh viên cũng đánh giá bạn về việc trả lương đúng hẹn và công việc đúng mô tả. Đánh giá này hiện công khai ở trang công ty, không ghi tên sinh viên. Nếu sinh viên chấm 1-2 sao, ảnh minh chứng của họ cũng hiện công khai.</>,
      <>Bạn có thể viết <B>phản hồi</B> dưới đánh giá về mình. Với đánh giá từ 3 sao trở xuống mà không đúng sự thật, bạn <B>báo cáo</B> để quản trị viên xem minh chứng của hai bên rồi gỡ hoặc giữ lại.</>,
      <>Phí đăng tin, gói mở khóa xem hồ sơ và trợ lý AI đều có nút <B>Đánh giá dịch vụ</B> để bạn góp ý cho ViệcSV.</>,
    ],
    links: [{ to: '/employer/reviews', label: 'Mục Đánh giá' }],
  },
  {
    id: 'ho-tro', icon: LifeBuoy, title: 'Góp ý và trợ lý AI',
    points: [
      <>Nếu thiếu ngành nghề, địa điểm bạn cần, hoặc muốn nhắn điều gì đến quản trị viên, hãy vào <B>Góp ý</B>. Đề xuất được tiếp nhận sẽ vào danh mục ngay. Mỗi tài khoản có tối đa 5 góp ý đang chờ.</>,
      <>Bấm nút tròn có logo ở <B>góc dưới bên phải</B> để nhờ trợ lý AI soạn tin tuyển dụng hoặc giải đáp cách dùng. Mỗi ngày hỏi được 40 câu. Hãy đọc lại nội dung AI viết trước khi đăng.</>,
      <>Khi muốn <B>xóa tài khoản</B>, vào mục <B>Xóa tài khoản</B>, nêu lý do rồi nhập mã gửi về email. Tài khoản còn công việc chưa hoàn thành, hoặc còn tin đang hiển thị, chờ duyệt, chờ thanh toán thì chưa xóa được.</>,
    ],
    links: [{ to: '/employer/feedback', label: 'Góp ý' }],
  },
]

const GUIDES = {
  student: {
    icon: GraduationCap,
    title: 'Hướng dẫn cho sinh viên',
    intro: 'Từ lúc tạo tài khoản tới khi nhận việc và xem đánh giá về mình, theo đúng thứ tự bạn sẽ dùng trên ViệcSV.',
    steps: STUDENT,
  },
  employer: {
    icon: Building2,
    title: 'Hướng dẫn cho nhà tuyển dụng',
    intro: 'Từ lúc tạo tài khoản, xác minh doanh nghiệp tới khi đăng tin, nhận người và đánh giá sau khi làm việc.',
    steps: EMPLOYER,
  },
}

/** Trang hướng dẫn sử dụng, công khai. Hai bản: cho sinh viên và cho nhà tuyển dụng. */
export default function GuidePage({ audience }: { audience: keyof typeof GUIDES }) {
  const guide = GUIDES[audience]
  const Icon = guide.icon
  const tab = (active: boolean) =>
    `px-4 py-2 text-sm font-semibold whitespace-nowrap ${active ? 'bg-brand-600 text-white' : 'border border-slate-200 text-slate-700 hover:bg-slate-100'}`

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-6 flex flex-wrap gap-2">
        <Link to="/guide/student" className={tab(audience === 'student')}>Cho sinh viên</Link>
        <Link to="/guide/employer" className={tab(audience === 'employer')}>Cho nhà tuyển dụng</Link>
      </div>

      <header className="mb-8 flex items-start gap-4">
        <span className="hidden h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-700 sm:flex">
          <Icon className="h-7 w-7" />
        </span>
        <div className="min-w-0">
          <h1 className="text-2xl font-bold md:text-3xl">{guide.title}</h1>
          <p className="mt-1 max-w-2xl text-slate-600">{guide.intro}</p>
        </div>
      </header>

      <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
        <nav aria-label="Mục lục" className="card border-lilac-200 bg-lilac-50 p-3 lg:sticky lg:top-20 lg:w-72 lg:shrink-0">
          <div className="px-2 pb-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">Mục lục</div>
          <ol className="grid gap-0.5 sm:grid-cols-2 lg:grid-cols-1">
            {guide.steps.map((s, i) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="flex gap-2 rounded-lg px-2 py-1.5 text-sm text-slate-700 hover:bg-white hover:text-brand-700">
                  <span className="w-5 shrink-0 text-right font-semibold text-slate-400">{i + 1}.</span>{s.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <ol className="min-w-0 flex-1 space-y-4">
          {guide.steps.map((s, i) => (
            <li key={s.id} id={s.id} className="card scroll-mt-20 border-lilac-200 bg-lilac-50 p-5 sm:p-6">
              <div className="flex items-start gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-brand-700">
                  <s.icon className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold tracking-wide text-brand-700 uppercase">Bước {i + 1}</div>
                  <h2 className="text-lg font-bold">{s.title}</h2>
                  <ul className="mt-3 space-y-2.5 text-slate-700">
                    {s.points.map((p, k) => <li key={k}>{p}</li>)}
                  </ul>
                  {s.links && (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {s.links.map(l => <Link key={l.to} to={l.to} className="btn btn-outline btn-sm bg-white">{l.label}</Link>)}
                    </div>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}
