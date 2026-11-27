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
      <>Bấm <B>Đăng ký</B>, chọn vai trò <B>Sinh viên</B>, nhập họ tên, email, số điện thoại và mật khẩu.</>,
      <>ViệcSV gửi một mã xác thực (OTP) tới email của bạn. Nhập mã để kích hoạt tài khoản. Chưa thấy thư thì xem mục Thư rác hoặc bấm gửi lại sau 60 giây.</>,
      <>Quên mật khẩu: ở trang đăng nhập bấm <B>Quên mật khẩu?</B>, nhập email, nhập mã nhận được rồi đặt mật khẩu mới.</>,
    ],
    links: [{ to: '/register', label: 'Đăng ký' }, { to: '/login', label: 'Đăng nhập' }],
  },
  {
    id: 'ho-so', icon: UserRound, title: 'Hoàn thiện hồ sơ',
    points: [
      <>Vào <B>Hồ sơ của tôi</B> và điền đủ năm mục bắt buộc: <B>số điện thoại, trường, ngành học, năm học, thành phố đang ở</B>. Thiếu một mục là chưa ứng tuyển được.</>,
      <>Giới thiệu bản thân, kỹ năng, ngày sinh không bắt buộc nhưng giúp nhà tuyển dụng hiểu bạn hơn.</>,
      <>Tải <B>CV dạng PDF</B> (tối đa 5 MB). Tin nào ghi "Yêu cầu CV" thì phải có CV trong hồ sơ mới ứng tuyển được.</>,
      <>Chưa có CV? Vào mục <B>Tạo CV</B>: nội dung được điền sẵn từ hồ sơ, bạn bổ sung mục tiêu, kinh nghiệm, hoạt động, chứng chỉ, chọn một trong 3 mẫu (cổ điển, hiện đại, có ảnh), xem trước ngay bên cạnh, rồi bấm <B>Dùng làm CV của tôi</B> để ứng tuyển bằng CV này hoặc tải file PDF về máy.</>,
      <>Hồ sơ đủ năm mục bắt buộc thì nhà tuyển dụng đã xác minh <B>tìm thấy hồ sơ của bạn</B> ở mục Tìm ứng viên (xem được số điện thoại, email, CV) và có thể <B>mời bạn ứng tuyển</B>. Bạn nhận thông báo, email và xem lời mời ở mục <B>Lượt xem hồ sơ</B>. Không muốn thì tắt ô <B>Cho phép nhà tuyển dụng tìm thấy hồ sơ</B> ở đầu trang Hồ sơ.</>,
      <>Cuối trang Hồ sơ có phần <B>Hồ sơ giấy tờ</B> (không bắt buộc): bổ sung lý lịch, thêm ảnh <B>văn bằng, chứng chỉ</B>, <B>CCCD</B>, <B>giấy khám sức khỏe</B>. Khi nơi tuyển yêu cầu hồ sơ giấy, bấm <B>Xuất hồ sơ</B>, chọn phần cần đưa vào rồi tải về dạng một file PDF gộp, nhiều file riêng (file nén), hoặc Word để tự sửa sơ yếu lý lịch. Mặc định phần này <B>chỉ mình bạn xem được</B>. Khi đã được nhận, nhà tuyển dụng có thể gửi yêu cầu xem giấy tờ trong <B>Tin nhắn</B>: bạn chọn phần cho xem hoặc từ chối, quyền xem hết hạn sau 7 ngày và bạn <B>thu hồi</B> được bất cứ lúc nào. Giấy tờ chưa có lúc đó thì thêm sau rồi bấm <B>Cho xem thêm</B>, thời hạn 7 ngày tính lại.</>,
      <>Khi đăng ký, bạn được gán ngẫu nhiên một hình đại diện có sẵn. Muốn dùng ảnh của riêng mình thì tải lên ở đây (JPG, PNG hoặc WebP).</>,
    ],
    links: [{ to: '/student/profile', label: 'Mở hồ sơ của tôi' }],
  },
  {
    id: 'tim-viec', icon: Search, title: 'Tìm việc phù hợp',
    points: [
      <>Vào <B>Việc làm → Tìm việc làm</B>, hoặc gõ từ khóa ở ô tìm kiếm trên trang chủ.</>,
      <>Lọc theo <B>khu vực, ngành nghề, hình thức</B> (bán thời gian hoặc thời vụ), <B>yêu cầu CV</B>, loại tin, cách trả lương (theo giờ, ca, tháng) và mức lương. Mỗi tin có dòng <B>ước tính thu nhập mỗi tuần</B> để bạn so sánh nhanh.</>,
      <>Tin <B>Tuyển gấp</B> và <B>Nổi bật</B> được xếp trước tin thường.</>,
      <>Bấm biểu tượng trái tim để lưu tin, xem lại ở <B>Việc làm đã lưu</B>.</>,
      <>Mục <B>Việc làm quanh bạn</B> gợi ý việc hợp với ngành học, kỹ năng của bạn, ca bạn chọn ở <B>Tùy chỉnh gợi ý</B> và khoảng cách từ vị trí bạn chọn. Mỗi tin có % phù hợp và lý do. Tin không hợp thì bấm <B>Không quan tâm</B>. Trang chi tiết tin cũng ghi bạn phù hợp bao nhiêu và còn thiếu gì.</>,
    ],
    links: [{ to: '/student/recommended', label: 'Việc làm quanh bạn' }, { to: '/jobs', label: 'Tìm việc làm' }, { to: '/jobs?cv=none', label: 'Việc không cần CV' }],
  },
  {
    id: 'viec-gan-toi', icon: MapPinned, title: 'Tìm việc gần chỗ bạn',
    points: [
      <>Đăng nhập tài khoản sinh viên, vào <B>Việc làm quanh bạn</B>, cho phép trình duyệt dùng vị trí hiện tại hoặc tự chọn một điểm trên bản đồ (ví dụ cổng trường).</>,
      <>Chọn bán kính từ 500 m đến 20 km. Bản đồ tô ghim theo mức phù hợp (xanh, vàng, xám), danh sách bên dưới xếp theo <B>Phù hợp nhất</B> hoặc <B>Gần nhất</B>. Nhiều việc ở cùng một địa điểm được gom thành một ghim có ghi số việc.</>,
      <>Trong trang chi tiết tin có bản đồ và nút <B>Chỉ đường</B> mở Google Maps.</>,
    ],
    links: [{ to: '/student/recommended', label: 'Mở Việc làm quanh bạn' }],
  },
  {
    id: 'ung-tuyen', icon: Send, title: 'Ứng tuyển',
    points: [
      <>Mở tin, đọc kỹ mô tả, yêu cầu, ca làm và hạn nộp rồi bấm <B>Ứng tuyển ngay</B>. Bạn có thể kèm một lời nhắn cho nhà tuyển dụng.</>,
      <>CV đang có trong hồ sơ được gửi kèm tự động. Sau này bạn đổi CV thì hồ sơ đã nộp vẫn giữ bản CV lúc nộp.</>,
      <>Mỗi tin chỉ ứng tuyển một lần. Tin đã tuyển đủ người hoặc quá hạn thì không nhận thêm hồ sơ.</>,
    ],
  },
  {
    id: 'theo-doi', icon: Bell, title: 'Theo dõi hồ sơ và phỏng vấn',
    points: [
      <>Vào <B>Việc đã ứng tuyển</B> để xem trạng thái từng hồ sơ: <B>đã ứng tuyển</B>, <B>nhà tuyển dụng đã xem</B>, <B>đã được xem xét</B>, <B>đã phỏng vấn</B>, rồi <B>được nhận</B> hoặc <B>chưa phù hợp</B>, kèm phản hồi của nhà tuyển dụng nếu có. Mỗi lần trạng thái đổi, bạn nhận thông báo ở cái chuông.</>,
      <>Đổi ý khi hồ sơ chưa có kết quả thì bấm <B>Rút hồ sơ</B> và chọn lý do. Nhà tuyển dụng được báo kèm lý do. Rút rồi vẫn ứng tuyển lại tin đó được một lần, nhưng hồ sơ nộp lại thì không rút được nữa.</>,
      <>Mục <B>Nhà tuyển dụng xem hồ sơ</B> cho biết công ty nào đã mở hồ sơ của bạn và xem lúc nào.</>,
      <>Lời mời phỏng vấn được nhà tuyển dụng gửi tới <B>email</B> của bạn (ghi thời gian, địa điểm), kèm số điện thoại và email của công ty. Hãy kiểm tra hộp thư, cả mục Thư rác, và trả lời trực tiếp nhà tuyển dụng.</>,
      <>Được nhận thì hãy chú ý <B>email</B>, <B>điện thoại</B> và <B>tin nhắn trên ViệcSV</B>: nhà tuyển dụng sẽ liên hệ trao đổi lịch làm việc. Thông tin liên hệ của nhà tuyển dụng hiện ngay trong hồ sơ được nhận.</>,
      <>Khi có kết quả, bạn nhận thông báo ở <B>cái chuông</B> trên thanh đầu trang và một <B>email</B>. Không muốn nhận email thì tắt ở ô "Gửi email khi có việc quan trọng" ngay trong cái chuông.</>,
    ],
    links: [{ to: '/student/applications', label: 'Việc đã ứng tuyển' }],
  },
  {
    id: 'nhan-tin', icon: MessageCircle, title: 'Nhắn tin với nhà tuyển dụng',
    points: [
      <>Sau khi nộp hồ sơ vào một tin, bạn nhắn được cho nhà tuyển dụng của tin đó để hỏi thêm về công việc.</>,
      <>Mọi cuộc trò chuyện nằm ở mục <B>Tin nhắn</B>. Có tin mới thì biểu tượng tin nhắn trên thanh đầu trang hiện số chưa đọc.</>,
    ],
    links: [{ to: '/student/messages', label: 'Mở tin nhắn' }],
  },
  {
    id: 'danh-gia', icon: Star, title: 'Đánh giá sau khi làm việc',
    points: [
      <>Hai bên đánh giá nhau sau khi làm việc. Nhà tuyển dụng đánh giá bạn (đúng giờ, thái độ), đánh giá hiện ở mục <B>Đánh giá</B>, tab <B>Đánh giá về bạn</B>. Bạn đánh giá nhà tuyển dụng (trả lương đúng hẹn, công việc đúng mô tả). Đánh giá nhà tuyển dụng hiện công khai ở trang công ty, không ghi tên bạn.</>,
      <>Khi đã làm xong hoặc đã nghỉ việc, vào tab <B>Chờ đánh giá</B> và bấm <B>Đã làm xong</B>. Nhà tuyển dụng cũng phải bấm, bên nào bấm trước thì bên kia có 7 ngày để bấm theo, quá hạn hệ thống tự xác nhận. Làm bao lâu cũng được, không có hạn. Sau khi hai bên đã xác nhận, mỗi bên có <B>7 ngày</B> để đánh giá. Đánh giá <B>ẩn</B> tới khi cả hai cùng đánh giá xong, hết 7 ngày thì hiện đánh giá của bên đã viết.</>,
      <>Chấm 1-2 sao thì phải nêu lý do (tối thiểu 30 ký tự) và <B>gửi kèm ảnh minh chứng</B> (tối đa 3 ảnh), chấm từ 3 sao thì không cần ảnh. Gửi rồi không sửa được.</>,
      <>Dưới mỗi đánh giá về mình, bạn viết được một <B>phản hồi</B>. Đánh giá từ 3 sao trở xuống mà không đúng sự thật thì bấm <B>Báo cáo sai sự thật</B>, tường thuật lại sự việc và gửi kèm tối đa 3 ảnh minh chứng. Quản trị viên xem xét rồi gỡ hoặc giữ lại đánh giá.</>,
      <>Các dịch vụ của ViệcSV (gợi ý việc làm, trợ lý AI) đều có nút <B>Đánh giá dịch vụ</B>. Chấm 1-2 sao thì nêu lý do để chúng tôi cải thiện.</>,
    ],
    links: [{ to: '/student/reviews', label: 'Mục Đánh giá' }],
  },
  {
    id: 'an-toan', icon: Flag, title: 'Giữ an toàn khi tìm việc',
    points: [
      <><B>Không đóng bất kỳ khoản tiền nào</B> để được nhận việc (phí giữ chỗ, đồng phục, đặt cọc), và không giao giấy tờ gốc cho nơi tuyển dụng.</>,
      <>Ưu tiên công ty có nhãn <B>Đã xác minh</B>.</>,
      <>Thấy tin có dấu hiệu lừa đảo, bấm <B>Báo xấu</B> ở cuối trang tin, nêu lý do và gửi kèm ảnh chụp tin nhắn nếu có. Đây là cách báo cho quản trị viên. Nhà tuyển dụng không biết ai báo.</>,
      <>Muốn <B>xóa tài khoản</B>: vào mục <B>Xóa tài khoản</B>, nêu lý do rồi nhập mã gửi về email là xóa ngay. Còn công việc đang làm thì chưa xóa được. Email và số điện thoại đã xóa không đăng ký lại được trong 90 ngày.</>,
    ],
  },
  {
    id: 'ho-tro', icon: LogoIcon, title: 'Trợ lý AI',
    points: [
      <>Bấm hình tròn có logo ở <B>góc dưới bên phải</B> để hỏi trợ lý AI, ví dụ "tìm việc phục vụ buổi tối" hay "hồ sơ của tôi còn thiếu gì". Mỗi ngày hỏi được 40 câu. AI có thể trả lời sai nên hãy kiểm tra lại thông tin quan trọng.</>,
    ],
  },
]

const EMPLOYER: Step[] = [
  {
    id: 'dang-ky', icon: UserPlus, title: 'Đăng ký tài khoản',
    points: [
      <>Bấm <B>Đăng ký</B>, chọn vai trò <B>Nhà tuyển dụng</B>, nhập tên doanh nghiệp hoặc cửa hàng, email, số điện thoại và mật khẩu.</>,
      <>Nhập mã xác thực (OTP) được gửi tới email để kích hoạt tài khoản.</>,
    ],
    links: [{ to: '/register', label: 'Đăng ký' }, { to: '/login', label: 'Đăng nhập' }],
  },
  {
    id: 'xac-minh', icon: Building2, title: 'Điền hồ sơ doanh nghiệp và chờ xác minh',
    points: [
      <>Vào <B>Hồ sơ doanh nghiệp</B>, điền các mục bắt buộc: <B>thành phố, địa chỉ, người phụ trách, số điện thoại</B> và <B>mã số thuế</B>.</>,
      <>Mã số thuế nhận ba dạng: 10 số của công ty, 10 số kèm 3 số chi nhánh (ví dụ 0312345678-001), hoặc số CCCD 12 số của chủ cửa hàng.</>,
      <>Điền đủ thì hồ sơ được gửi cho quản trị viên <B>xác minh</B>. Trong lúc chờ, các mục Tin tuyển dụng, Ứng viên đã chốt và Tin nhắn tạm khóa. Dải thông báo đầu trang cho biết hồ sơ đang ở bước nào hoặc bị từ chối vì sao.</>,
      <>Đã xác minh mà đổi tên doanh nghiệp hoặc mã số thuế thì phải chờ xác minh lại.</>,
    ],
    links: [{ to: '/employer/profile', label: 'Mở hồ sơ doanh nghiệp' }],
  },
  {
    id: 'dang-tin', icon: BriefcaseBusiness, title: 'Đăng tin tuyển dụng',
    points: [
      <>Vào <B>Tin tuyển dụng → Đăng tin mới</B>. Điền tên vị trí, ngành nghề, mức lương, ca làm, <B>số giờ mỗi ca</B> (khi trả lương theo giờ), <B>số buổi mỗi tuần</B>, số lượng cần tuyển, hạn nộp, mô tả, yêu cầu và quyền lợi. Form tự tính ước tính thu nhập mỗi tuần để sinh viên dễ so sánh.</>,
      <>Chọn <B>hình thức</B>: bán thời gian (làm lâu dài theo ca) hoặc thời vụ (làm ngắn hạn theo đợt).</>,
      <>Chọn <B>hồ sơ ứng tuyển</B>: không cần CV hoặc yêu cầu CV.</>,
      <>Ghim vị trí làm việc trên bản đồ để tin xuất hiện khi sinh viên tìm "Việc gần tôi".</>,
    ],
    links: [{ to: '/employer/jobs/new', label: 'Đăng tin mới' }],
  },
  {
    id: 'phi', icon: CreditCard, title: 'Loại tin, phí và thanh toán',
    points: [
      <>Phí đăng tin tính theo <B>thời gian tin hiển thị</B> và <B>dung lượng ảnh</B>: phí = đơn giá mỗi ngày × số ngày hiển thị + phí ảnh. Đơn giá mỗi ngày: <B>tin thường 1.000 đ</B>, <B>tin nổi bật 1.500 đ</B>, <B>tin tuyển gấp 2.000 đ</B>. Số ngày hiển thị tính từ lúc thanh toán tới hết hạn nộp hồ sơ (tối đa 90 ngày). Phí thấp nhất 2.000 đ.</>,
      <>Mỗi tin đính kèm được tối đa 5 ảnh. Ảnh được tự thu nhỏ khi tải lên, mỗi ảnh tính 1.000 đ cho mỗi 100 KB, làm tròn lên (ảnh dưới 100 KB tính 1.000 đ). Không đăng ảnh thì không mất phí ảnh. Trang đăng tin hiện <B>phí dự kiến</B> ngay khi bạn chọn hạn nộp, loại tin và ảnh.</>,
      <>Khi sinh viên tìm việc, tin tuyển gấp xếp trên cùng, rồi tới nổi bật, rồi tin thường. Hai loại trả phí cao còn có mục riêng trên trang chủ.</>,
      <>Mỗi tài khoản được <B>miễn phí tin thường đầu tiên</B> nếu tin hiển thị tối đa 7 ngày và không đăng ảnh.</>,
      <>Bạn có thể ghi <B>ngành học phù hợp</B> cho tin. Sinh viên đang học đúng ngành đó được gợi ý tin của bạn trước, và bạn thấy họ ở đầu mục Tìm ứng viên.</>,
      <>Quy trình: đăng tin → quản trị viên duyệt nội dung → tin chuyển sang <B>Chờ thanh toán</B> → bạn quét mã QR chuyển khoản → tin hiển thị. Duyệt trước, thu sau, nên tin bị từ chối thì bạn chưa mất tiền.</>,
      <>Xem lại mọi giao dịch ở <B>Lịch sử thanh toán</B>. Giao dịch đang chờ thì bấm "Thanh toán tiếp" để mở lại mã QR.</>,
    ],
    links: [{ to: '/employer/payments', label: 'Lịch sử thanh toán' }],
  },
  {
    id: 'quan-ly-tin', icon: FileText, title: 'Sửa và đóng tin',
    points: [
      <>Tin còn chờ duyệt, bị từ chối hoặc chờ thanh toán thì bấm <B>Sửa</B> ở trang Tin tuyển dụng để chỉnh nội dung, sửa xong tin quay về chờ duyệt. <B>Tin đã thanh toán thì không sửa được nữa</B>, muốn đổi nội dung thì đóng tin và đăng tin mới.</>,
      <>Tin vi phạm điều khoản sẽ bị quản trị viên đóng hẳn, phí đã thanh toán không được hoàn lại.</>,
      <>Tuyển đủ hoặc không cần nữa thì bấm <B>Đóng tin</B>. Tin quá hạn nộp hiện nhãn "Hết hạn" và không còn hiển thị cho sinh viên.</>,
    ],
    links: [{ to: '/employer/jobs', label: 'Tin tuyển dụng' }],
  },
  {
    id: 'ung-vien', icon: Users, title: 'Xem và duyệt hồ sơ ứng viên',
    points: [
      <>Có hồ sơ mới thì bạn nhận thông báo ở cái chuông. Bấm <B>Ứng viên</B> ở tin tương ứng để xem danh sách.</>,
      <>Mỗi hồ sơ có thông tin học vấn, giới thiệu, kỹ năng, lời nhắn, CV (nếu có) và điểm đánh giá từ các nhà tuyển dụng trước. Bạn mở danh sách là ứng viên được báo "nhà tuyển dụng đã xem hồ sơ".</>,
      <>Gắn trạng thái cho từng hồ sơ: <B>Đã xem xét</B>, <B>Đã phỏng vấn</B>, rồi <B>Tuyển dụng</B> hoặc <B>Từ chối</B> (có thể kèm phản hồi). Danh sách lọc được theo trạng thái. Ứng viên được báo mỗi lần trạng thái đổi.</>,
      <>Muốn phỏng vấn thì bấm <B>Gửi email mời phỏng vấn</B>: ViệcSV điền sẵn một mẫu thư, bạn ghi thời gian, địa điểm rồi gửi. Thư tới email của ứng viên kèm thông tin liên hệ của doanh nghiệp để ứng viên trả lời bạn.</>,
      <>Hệ thống không cho tuyển quá số lượng cần tuyển. Tuyển đủ thì tin tự ngừng nhận hồ sơ.</>,
    ],
  },
  {
    id: 'tim-ung-vien', icon: UserSearch, title: 'Tìm ứng viên và mời ứng tuyển',
    points: [
      <>Mục <B>Tìm ứng viên</B> (miễn phí, cần doanh nghiệp đã xác minh) liệt kê sinh viên đã điền đủ hồ sơ và cho phép nhà tuyển dụng tìm thấy.</>,
      <>Chọn một tin ở ô <B>Phù hợp với tin của tôi</B> để xếp ứng viên theo mức phù hợp: hợp ngành học, kỹ năng (AI so theo nghĩa), cùng thành phố, muốn làm ca của tin.</>,
      <>Danh sách chỉ hiện ngành học, năm học, thành phố, kỹ năng, ca muốn làm và tên viết tắt. Bấm <B>Mở hồ sơ</B> để thấy họ tên, ảnh, trường, đánh giá, số điện thoại, email, CV. Mỗi ngày xem được tối đa 5 hồ sơ mới (mở lại hồ sơ đã xem trong ngày không tính). Cần xem thêm thì bấm <B>Mở khóa 24 giờ</B> và thanh toán 10.000 đ qua mã QR: trong 24 giờ kể từ lúc thanh toán, bạn xem không giới hạn. Hết 24 giờ thì quay về 5 hồ sơ mỗi ngày.</>,
      <>Ở hồ sơ, chọn một tin đang tuyển và bấm <B>Gửi lời mời</B>: ứng viên nhận thông báo và email có liên kết tới tin. Ứng viên ứng tuyển thì hồ sơ hiện ở trang Ứng viên của tin như bình thường.</>,
    ],
    links: [{ to: '/employer/candidates', label: 'Tìm ứng viên' }],
  },
  {
    id: 'nhan-tin', icon: MessageCircle, title: 'Nhắn tin với ứng viên',
    points: [
      <>Sinh viên đã nộp hồ sơ vào tin của bạn có thể nhắn tin cho bạn. Bạn trả lời ở mục <B>Tin nhắn</B>.</>,
      <>Bấm <B>Nhận</B> một hồ sơ thì bạn cũng chủ động nhắn được cho sinh viên đó để hẹn lịch, trao đổi công việc.</>,
      <>Số tin chưa đọc hiện trên thanh đầu trang và trong menu.</>,
    ],
    links: [{ to: '/employer/messages', label: 'Tin nhắn' }],
  },
  {
    id: 'theo-doi', icon: LineChart, title: 'Theo dõi quá trình tuyển dụng',
    points: [
      <>Mục <B>Theo dõi tuyển dụng</B> cho biết số tin đang tuyển, lượt xem, số hồ sơ nhận được và số hồ sơ còn chờ xử lý, kèm biểu đồ hồ sơ trong 30 ngày gần nhất.</>,
      <>Bảng "Tiến độ từng tin" cho thấy tin nào đã nhận được bao nhiêu trên số cần tuyển và còn mấy ngày hết hạn.</>,
    ],
    links: [{ to: '/employer/stats', label: 'Theo dõi tuyển dụng' }],
  },
  {
    id: 'danh-gia', icon: Star, title: 'Xác nhận làm xong và đánh giá',
    points: [
      <>Khi sinh viên đã làm xong hoặc nghỉ việc, vào mục <B>Đánh giá</B> và bấm <B>Đã làm xong</B>. Sinh viên cũng phải bấm, bên nào bấm trước thì bên kia có 7 ngày để bấm theo, quá hạn hệ thống tự xác nhận. Làm bao lâu cũng được, không có hạn. Bấm rồi không rút lại.</>,
      <>Đánh giá gồm số sao chung, hai tiêu chí (đúng giờ, thái độ) và nhận xét. Chấm 1-2 sao phải nêu lý do tối thiểu 30 ký tự và gửi kèm ảnh minh chứng (tối đa 3 ảnh, sinh viên đó, các nhà tuyển dụng và quản trị viên xem được). Sau khi hai bên đã xác nhận, mỗi bên có 7 ngày để đánh giá, gửi rồi không sửa được. Đánh giá ẩn tới khi cả hai cùng đánh giá xong, hết 7 ngày thì hiện đánh giá của bên đã viết.</>,
      <>Sinh viên cũng đánh giá bạn (trả lương đúng hẹn, công việc đúng mô tả), hiện công khai ở trang công ty của bạn, không ghi tên sinh viên. Sinh viên chấm 1-2 sao cũng phải gửi kèm ảnh minh chứng, ảnh hiện công khai cùng đánh giá. Bạn viết được một <B>phản hồi</B> dưới mỗi đánh giá về mình, và <B>báo cáo</B> đánh giá từ 3 sao trở xuống nếu sai sự thật. Quản trị viên xem minh chứng của hai bên rồi gỡ hoặc giữ lại đánh giá.</>,
      <>Phí đăng tin, gói mở khóa xem hồ sơ và trợ lý AI đều có nút <B>Đánh giá dịch vụ</B>. Chấm 1-2 sao thì nêu lý do để chúng tôi cải thiện.</>,
    ],
    links: [{ to: '/employer/reviews', label: 'Mục Đánh giá' }],
  },
  {
    id: 'ho-tro', icon: LifeBuoy, title: 'Góp ý và trợ lý AI',
    points: [
      <>Chưa có ngành nghề hoặc địa điểm bạn cần, hoặc muốn nhắn điều gì cho quản trị viên? Vào <B>Góp ý</B>. Quản trị viên duyệt thì mục mới vào danh mục ngay. Mỗi tài khoản có tối đa 5 góp ý đang chờ.</>,
      <>Bấm hình tròn có logo ở <B>góc dưới bên phải</B> để nhờ trợ lý AI viết tin tuyển dụng hoặc giải đáp cách dùng. Mỗi ngày hỏi được 40 câu. Hãy đọc lại nội dung AI viết trước khi đăng.</>,
      <>Muốn <B>xóa tài khoản</B>: vào mục <B>Xóa tài khoản</B>, nêu lý do rồi nhập mã gửi về email là xóa ngay. Còn công việc đang làm, hoặc còn tin đang hiển thị, chờ duyệt, chờ thanh toán thì chưa xóa được. Email và số điện thoại đã xóa không đăng ký lại được trong 90 ngày.</>,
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
