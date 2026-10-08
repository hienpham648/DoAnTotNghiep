import {
  Bell, BriefcaseBusiness, Building2, CreditCard, FileText, Flag, GraduationCap, LifeBuoy, LineChart, MapPinned,
  Megaphone, MessageCircle, Search, Send, Sparkles, Star, UserCheck, UserPlus, UserRound, Users, type LucideIcon,
} from 'lucide-react'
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
      <>ViệcSV gửi một mã xác thực (OTP) tới email của bạn. Nhập mã để kích hoạt tài khoản; chưa thấy thư thì xem mục Thư rác hoặc bấm gửi lại sau 60 giây.</>,
      <>Quên mật khẩu: ở trang đăng nhập bấm <B>Quên mật khẩu?</B>, nhập email, nhập mã nhận được rồi đặt mật khẩu mới.</>,
    ],
    links: [{ to: '/register', label: 'Đăng ký' }, { to: '/login', label: 'Đăng nhập' }],
  },
  {
    id: 'ho-so', icon: UserRound, title: 'Hoàn thiện hồ sơ',
    points: [
      <>Vào <B>Hồ sơ của tôi</B> và điền đủ năm mục bắt buộc: <B>số điện thoại, trường, ngành học, năm học, thành phố đang ở</B>. Thiếu một mục là chưa ứng tuyển và chưa đăng tin tìm việc được.</>,
      <>Giới thiệu bản thân, kỹ năng, ngày sinh không bắt buộc nhưng giúp nhà tuyển dụng hiểu bạn hơn.</>,
      <>Tải <B>CV dạng PDF</B> (tối đa 5 MB). Tin nào ghi "Yêu cầu CV" thì phải có CV trong hồ sơ mới ứng tuyển được.</>,
      <>Khi đăng ký, bạn được gán ngẫu nhiên một hình đại diện có sẵn. Muốn dùng ảnh của riêng mình thì tải lên ở đây (JPG, PNG hoặc WebP).</>,
    ],
    links: [{ to: '/student/profile', label: 'Mở hồ sơ của tôi' }],
  },
  {
    id: 'tim-viec', icon: Search, title: 'Tìm việc phù hợp',
    points: [
      <>Vào <B>Việc làm → Tìm việc làm</B>, hoặc gõ từ khóa ở ô tìm kiếm trên trang chủ.</>,
      <>Lọc theo <B>khu vực, ngành nghề, hình thức</B> (bán thời gian hoặc thời vụ), <B>yêu cầu CV</B>, loại tin và mức lương theo giờ.</>,
      <>Tin <B>Tuyển gấp</B> và <B>Nổi bật</B> được xếp trước tin thường.</>,
      <>Bấm biểu tượng trái tim để lưu tin, xem lại ở <B>Việc làm đã lưu</B>.</>,
    ],
    links: [{ to: '/jobs', label: 'Tìm việc làm' }, { to: '/jobs?cv=none', label: 'Việc không cần CV' }],
  },
  {
    id: 'viec-gan-toi', icon: MapPinned, title: 'Tìm việc gần chỗ bạn',
    points: [
      <>Bấm <B>Việc gần tôi</B>, cho phép trình duyệt dùng vị trí hiện tại hoặc tự chọn một điểm trên bản đồ (ví dụ cổng trường).</>,
      <>Chọn bán kính từ 1 đến 20 km. Kết quả xếp từ gần đến xa; nhiều việc ở cùng một địa điểm được gom thành một ghim có ghi số việc.</>,
      <>Trong trang chi tiết tin có bản đồ và nút <B>Chỉ đường</B> mở Google Maps.</>,
    ],
    links: [{ to: '/jobs', label: 'Mở trang tìm việc' }],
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
    id: 'theo-doi', icon: Bell, title: 'Theo dõi kết quả',
    points: [
      <>Vào <B>Việc đã ứng tuyển</B> để xem từng hồ sơ đang <B>chờ xử lý</B>, <B>được nhận</B> hay <B>không phù hợp</B>, kèm phản hồi của nhà tuyển dụng nếu có.</>,
      <>Khi có kết quả, bạn nhận thông báo ở <B>cái chuông</B> trên thanh đầu trang và một <B>email</B>. Không muốn nhận email thì tắt ở ô "Gửi email khi có việc quan trọng" ngay trong cái chuông.</>,
    ],
    links: [{ to: '/student/applications', label: 'Việc đã ứng tuyển' }],
  },
  {
    id: 'nhan-tin', icon: MessageCircle, title: 'Nhắn tin với nhà tuyển dụng',
    points: [
      <>Sau khi nộp hồ sơ vào một tin, bạn nhắn được cho nhà tuyển dụng của tin đó để hỏi thêm về công việc.</>,
      <>Mọi cuộc trò chuyện nằm ở mục <B>Tin nhắn</B>; có tin mới thì biểu tượng tin nhắn trên thanh đầu trang hiện số chưa đọc.</>,
    ],
    links: [{ to: '/student/messages', label: 'Mở tin nhắn' }],
  },
  {
    id: 'tin-tim-viec', icon: Megaphone, title: 'Đăng tin tìm việc',
    points: [
      <>Ngoài việc tự ứng tuyển, bạn có thể đăng <B>tin tìm việc</B> để nhà tuyển dụng chủ động liên hệ: nêu công việc muốn làm, khu vực, ca làm được, mức lương mong muốn.</>,
      <>Tin được quản trị viên duyệt rồi mới hiển thị ở <B>Danh sách ứng viên</B>. Mỗi sinh viên có tối đa 3 tin đang hiển thị hoặc chờ duyệt.</>,
      <>Sửa tin thì tin quay về chờ duyệt (tin đang hiển thị sẽ tạm ẩn). Không cần nữa thì bấm <B>Đóng tin</B>.</>,
      <><B>Lưu ý:</B> số điện thoại, email và CV trong tin tìm việc hiện công khai cho mọi người xem tin.</>,
    ],
    links: [{ to: '/student/posts', label: 'Tin tìm việc của tôi' }],
  },
  {
    id: 'danh-gia', icon: Star, title: 'Đánh giá sau khi làm việc',
    points: [
      <>Khi nhà tuyển dụng bấm xác nhận bạn đã làm xong, bạn nhận thông báo và đánh giá được nhà tuyển dụng: chấm 1 đến 5 sao kèm nhận xét. Đánh giá gửi rồi không sửa được.</>,
      <>Đánh giá của bạn hiện trên trang công ty và không ghi tên bạn. Nhà tuyển dụng cũng đánh giá lại bạn; các nhà tuyển dụng khác xem được điểm này.</>,
      <>Thấy đánh giá về mình không đúng, bấm <B>Báo cáo đánh giá này</B>, tường thuật lại sự việc và gửi kèm tối đa 3 ảnh minh chứng (ảnh chụp tin nhắn, bảng chấm công) để quản trị viên xem xét. Ảnh chỉ quản trị viên xem được.</>,
    ],
    links: [{ to: '/student/reviews', label: 'Mục Đánh giá' }],
  },
  {
    id: 'an-toan', icon: Flag, title: 'Giữ an toàn khi tìm việc',
    points: [
      <><B>Không đóng bất kỳ khoản tiền nào</B> để được nhận việc (phí giữ chỗ, đồng phục, đặt cọc), và không giao giấy tờ gốc cho nơi tuyển dụng.</>,
      <>Ưu tiên công ty có nhãn <B>Đã xác minh</B>, và xem điểm đánh giá của công ty ở trang chi tiết tin.</>,
      <>Thấy tin có dấu hiệu lừa đảo, bấm <B>Báo xấu</B> ở cuối trang tin và nêu lý do; đây là cách báo cho quản trị viên. Nhà tuyển dụng không biết ai báo.</>,
    ],
  },
  {
    id: 'ho-tro', icon: Sparkles, title: 'Trợ lý AI',
    points: [
      <>Bấm hình tròn có logo ở <B>góc dưới bên phải</B> để hỏi trợ lý AI, ví dụ "tìm việc phục vụ buổi tối" hay "hồ sơ của tôi còn thiếu gì". Mỗi ngày hỏi được 40 câu; AI có thể trả lời sai nên hãy kiểm tra lại thông tin quan trọng.</>,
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
      <>Điền đủ thì hồ sơ được gửi cho quản trị viên <B>xác minh</B>. Trong lúc chờ, các mục Tin tuyển dụng, Ứng viên đã chốt và Tin nhắn tạm khóa; dải thông báo đầu trang cho biết hồ sơ đang ở bước nào hoặc bị từ chối vì sao.</>,
      <>Đã xác minh mà đổi tên doanh nghiệp hoặc mã số thuế thì phải chờ xác minh lại.</>,
    ],
    links: [{ to: '/employer/profile', label: 'Mở hồ sơ doanh nghiệp' }],
  },
  {
    id: 'dang-tin', icon: BriefcaseBusiness, title: 'Đăng tin tuyển dụng',
    points: [
      <>Vào <B>Tin tuyển dụng → Đăng tin mới</B>. Điền tên vị trí, ngành nghề, mức lương, ca làm, số lượng cần tuyển, hạn nộp, mô tả, yêu cầu và quyền lợi.</>,
      <>Chọn <B>hình thức</B>: bán thời gian (làm lâu dài theo ca) hoặc thời vụ (làm ngắn hạn theo đợt).</>,
      <>Chọn <B>hồ sơ ứng tuyển</B>: không cần CV hoặc yêu cầu CV.</>,
      <>Ghim vị trí làm việc trên bản đồ để tin xuất hiện khi sinh viên tìm "Việc gần tôi".</>,
    ],
    links: [{ to: '/employer/jobs/new', label: 'Đăng tin mới' }],
  },
  {
    id: 'phi', icon: CreditCard, title: 'Loại tin, phí và thanh toán',
    points: [
      <>Ba loại tin: <B>tin thường 10.000 đ</B>, <B>tin nổi bật 15.000 đ</B>, <B>tin tuyển gấp 20.000 đ</B>. Khi sinh viên tìm việc, tin tuyển gấp xếp trên cùng, rồi tới nổi bật, rồi tin thường; hai loại trả phí cao còn có mục riêng trên trang chủ.</>,
      <>Mỗi tài khoản được <B>miễn phí tin thường đầu tiên</B>.</>,
      <>Quy trình: đăng tin → quản trị viên duyệt nội dung → tin chuyển sang <B>Chờ thanh toán</B> → bạn quét mã QR chuyển khoản → tin hiển thị. Duyệt trước, thu sau, nên tin bị từ chối thì bạn chưa mất tiền.</>,
      <>Xem lại mọi giao dịch ở <B>Lịch sử thanh toán</B>; giao dịch đang chờ thì bấm "Thanh toán tiếp" để mở lại mã QR.</>,
    ],
    links: [{ to: '/employer/payments', label: 'Lịch sử thanh toán' }],
  },
  {
    id: 'quan-ly-tin', icon: FileText, title: 'Sửa và đóng tin',
    points: [
      <>Bấm <B>Sửa</B> ở trang Tin tuyển dụng để chỉnh nội dung. Sửa xong tin quay về chờ duyệt; tin đang hiển thị sẽ tạm ẩn tới khi được duyệt lại, các hồ sơ đã nộp vẫn giữ nguyên.</>,
      <>Tin đã tính phí thì không đổi được loại tin và hạn nộp, và khi duyệt lại không phải trả thêm.</>,
      <>Tuyển đủ hoặc không cần nữa thì bấm <B>Đóng tin</B>. Tin quá hạn nộp hiện nhãn "Hết hạn" và không còn hiển thị cho sinh viên.</>,
    ],
    links: [{ to: '/employer/jobs', label: 'Tin tuyển dụng' }],
  },
  {
    id: 'ung-vien', icon: Users, title: 'Xem và duyệt hồ sơ ứng viên',
    points: [
      <>Có hồ sơ mới thì bạn nhận thông báo ở cái chuông và email. Bấm <B>Ứng viên</B> ở tin tương ứng để xem danh sách.</>,
      <>Mỗi hồ sơ có thông tin học vấn, lời nhắn, CV (nếu có) và điểm đánh giá từ các nhà tuyển dụng trước.</>,
      <>Bấm <B>Nhận</B> hoặc <B>Từ chối</B>, có thể kèm phản hồi. Hệ thống không cho nhận quá số lượng cần tuyển; nhận đủ thì tin tự ngừng nhận hồ sơ.</>,
    ],
  },
  {
    id: 'chot-ung-vien', icon: UserCheck, title: 'Chủ động tìm ứng viên và nhắn tin',
    points: [
      <>Vào <B>Danh sách ứng viên</B> để xem tin tìm việc do sinh viên đăng, lọc theo từ khóa, thành phố, ngành nghề, ca làm.</>,
      <>Thấy người phù hợp, bấm <B>Chốt ứng viên</B>: sinh viên được báo ngay và hai bên có cuộc trò chuyện riêng. Những người đã chốt nằm ở mục <B>Ứng viên đã chốt</B>.</>,
      <>Với hồ sơ ứng tuyển, bạn nhắn tin được với sinh viên ở mục <B>Tin nhắn</B>.</>,
    ],
    links: [{ to: '/candidates', label: 'Danh sách ứng viên' }, { to: '/employer/messages', label: 'Tin nhắn' }],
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
      <>Khi sinh viên đã làm xong, vào mục <B>Đánh giá</B> và bấm <B>Xác nhận đã làm xong</B>. Sau bước này hai bên mới đánh giá nhau được; xác nhận rồi không rút lại.</>,
      <>Chấm 1 đến 5 sao kèm nhận xét cho sinh viên. Sinh viên cũng đánh giá lại doanh nghiệp, điểm này hiện công khai trên trang công ty và trang chi tiết tin.</>,
      <>Thấy đánh giá về doanh nghiệp không đúng, bấm <B>Báo cáo đánh giá này</B>, tường thuật lại sự việc và gửi kèm tối đa 3 ảnh minh chứng để quản trị viên xem xét.</>,
    ],
    links: [{ to: '/employer/reviews', label: 'Mục Đánh giá' }],
  },
  {
    id: 'ho-tro', icon: LifeBuoy, title: 'Góp ý và trợ lý AI',
    points: [
      <>Chưa có ngành nghề hoặc địa điểm bạn cần, hoặc muốn nhắn điều gì cho quản trị viên? Vào <B>Góp ý</B>; quản trị viên duyệt thì mục mới vào danh mục ngay. Mỗi tài khoản có tối đa 5 góp ý đang chờ.</>,
      <>Bấm hình tròn có logo ở <B>góc dưới bên phải</B> để nhờ trợ lý AI viết tin tuyển dụng hoặc giải đáp cách dùng. Mỗi ngày hỏi được 40 câu; hãy đọc lại nội dung AI viết trước khi đăng.</>,
    ],
    links: [{ to: '/employer/feedback', label: 'Góp ý' }],
  },
]

const GUIDES = {
  student: {
    icon: GraduationCap,
    title: 'Hướng dẫn cho sinh viên',
    intro: 'Từ lúc tạo tài khoản tới khi nhận việc và đánh giá nơi làm, theo đúng thứ tự bạn sẽ dùng trên ViệcSV.',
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
    `rounded-full px-4 py-2 text-sm font-semibold whitespace-nowrap ${active ? 'bg-brand-600 text-white' : 'border border-slate-200 text-slate-700 hover:bg-slate-100'}`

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
