import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

/**
 * Điều khoản sử dụng và Chính sách bảo mật. Nội dung viết theo đúng những gì hệ thống đang làm
 * (phí, giới hạn, dữ liệu thu thập, dịch vụ bên ngoài): đổi một quy tắc trong mã thì sửa cả trang này,
 * và tăng TERMS_VERSION trong identity-service (AuthService).
 */
const CONTACT = 'viecsv@gmail.com'

type Section = { id: string; title: string; body: ReactNode[] }

const B = ({ children }: { children: ReactNode }) => <strong className="font-semibold text-slate-900">{children}</strong>

const TERMS: Section[] = [
  {
    id: 'gioi-thieu', title: 'Giới thiệu và chấp nhận điều khoản',
    body: [
      <>ViệcSV là nền tảng web kết nối sinh viên cần việc làm bán thời gian, thời vụ với cửa hàng, doanh nghiệp cần tuyển người. ViệcSV là sản phẩm đồ án tốt nghiệp của nhóm sinh viên Khoa Công nghệ Thông tin, Trường Đại học Công nghiệp TP. Hồ Chí Minh.</>,
      <>Khi tạo tài khoản và tick ô <B>"Tôi đã đọc và đồng ý"</B>, bạn đồng ý tuân theo các điều khoản này và <Link to="/chinh-sach-bao-mat" className="text-brand-700 underline">Chính sách bảo mật</Link>. Không đồng ý thì bạn không tạo được tài khoản, nhưng vẫn xem được các tin tuyển dụng công khai.</>,
    ],
  },
  {
    id: 'tai-khoan', title: 'Tài khoản',
    body: [
      <>Bạn đăng ký bằng email và mật khẩu, chọn một trong hai loại tài khoản: <B>Sinh viên</B> hoặc <B>Nhà tuyển dụng</B>. Tài khoản chỉ dùng được sau khi bạn nhập mã xác thực (OTP) gửi tới email.</>,
      <>Bạn cam kết thông tin đăng ký và hồ sơ là đúng sự thật, tự giữ bí mật mật khẩu và chịu trách nhiệm về mọi hoạt động trên tài khoản của mình. Thấy tài khoản bị dùng trái phép, hãy đổi mật khẩu ngay. Đổi mật khẩu sẽ đăng xuất các thiết bị khác.</>,
      <>Số điện thoại chỉ dùng để nhà tuyển dụng hoặc ứng viên liên hệ với nhau, không dùng để đăng nhập.</>,
    ],
  },
  {
    id: 'sinh-vien', title: 'Quy định với sinh viên',
    body: [
      <>Để ứng tuyển, hồ sơ cần đủ năm mục: số điện thoại, trường, ngành học, năm học, thành phố đang ở. Tin ghi "Yêu cầu CV" thì phải có CV trong hồ sơ.</>,
      <>CV và thông tin ứng tuyển phải là của chính bạn và đúng sự thật. Không ứng tuyển hàng loạt cho có, không dùng hồ sơ của người khác.</>,
      <>Bạn rút được hồ sơ khi chưa có kết quả và phải nêu lý do. Mỗi tin chỉ rút một lần (hồ sơ nộp lại thì không rút nữa).</>,
    ],
  },
  {
    id: 'nha-tuyen-dung', title: 'Quy định với nhà tuyển dụng',
    body: [
      <>Nhà tuyển dụng phải điền đủ hồ sơ doanh nghiệp, kể cả mã số thuế (hoặc số CCCD của chủ cửa hàng), và được quản trị viên xác minh thì mới đăng tin, xem hồ sơ ứng viên và nhắn tin. Đổi tên hoặc mã số thuế sau khi xác minh thì phải xác minh lại.</>,
      <>Tin tuyển dụng phải là việc có thật, ghi rõ công việc, mức lương, địa điểm, thời gian làm việc. <B>Nghiêm cấm thu bất kỳ khoản tiền nào của ứng viên</B> (phí giữ chỗ, phí đồng phục, tiền đặt cọc...) và giữ giấy tờ gốc của ứng viên.</>,
      <>Thông tin của ứng viên (hồ sơ, CV, số điện thoại, email) chỉ được dùng cho việc tuyển dụng trên ViệcSV, không được chia sẻ, bán hay dùng cho mục đích khác.</>,
      <>Ở mục Tìm ứng viên, mỗi nhà tuyển dụng xem tối đa 10 hồ sơ mới mỗi ngày và gửi tối đa 30 lời mời ứng tuyển mỗi ngày. Thư mời phỏng vấn gửi lại cho cùng một hồ sơ phải cách nhau ít nhất 10 phút.</>,
    ],
  },
  {
    id: 'phi', title: 'Phí dịch vụ và thanh toán',
    body: [
      <>Phí đăng tin tính theo thời gian tin hiển thị và dung lượng ảnh đính kèm: phí = đơn giá mỗi ngày × số ngày hiển thị + phí ảnh vượt mức miễn phí. Đơn giá mỗi ngày: <B>tin thường 1.000 đ</B>, <B>tin nổi bật 1.500 đ</B>, <B>tin tuyển gấp 2.000 đ</B>. Số ngày hiển thị tính từ lúc thanh toán tới hết hạn nộp hồ sơ, tối đa 90 ngày. Ảnh miễn phí tới 2 MB, vượt thì 1.000 đ mỗi MB. Phí thấp nhất 2.000 đ. Mỗi tài khoản nhà tuyển dụng được miễn phí tin thường đầu tiên được duyệt nếu tin hiển thị tối đa 7 ngày và ảnh trong mức miễn phí.</>,
      <>Tin được quản trị viên duyệt trước rồi mới thanh toán. Thanh toán xong tin mới hiển thị. Gói <B>mở khóa xem hồ sơ ứng viên không giới hạn trong 24 giờ</B> giá 10.000 đ.</>,
      <>Thanh toán bằng chuyển khoản qua mã VietQR do payOS cung cấp. Mã có hiệu lực 15 phút. ViệcSV không thu tiền của sinh viên.</>,
      <>Tin đã thanh toán mà bị gỡ vì vi phạm điều khoản thì không được hoàn phí. Sửa tin và được duyệt lại thì tin hiển thị tiếp mà không phải trả phí lần nữa.</>,
    ],
  },
  {
    id: 'noi-dung-cam', title: 'Nội dung và hành vi bị cấm',
    body: [
      <>Đăng tin hoặc nội dung lừa đảo, đa cấp, việc làm trái pháp luật. Thông tin sai sự thật về công việc, mức lương, doanh nghiệp.</>,
      <>Nội dung phân biệt đối xử, xúc phạm, quấy rối, khiêu dâm, bạo lực. Tiết lộ thông tin cá nhân của người khác.</>,
      <>Gửi tin nhắn rác, quảng cáo không liên quan tới tuyển dụng. Dùng chương trình tự động để thu thập dữ liệu trên ViệcSV. Tìm cách vượt qua các giới hạn hoặc tấn công hệ thống.</>,
    ],
  },
  {
    id: 'kiem-duyet', title: 'Kiểm duyệt và xử lý vi phạm',
    body: [
      <>Mọi tin tuyển dụng (kể cả tin vừa sửa) đều qua quản trị viên duyệt trước khi hiển thị. Quản trị viên có quyền từ chối hoặc gỡ tin vi phạm và ghi rõ lý do.</>,
      <>Người dùng báo cáo tin vi phạm bằng nút <B>Báo xấu</B> ở trang tin. Nhà tuyển dụng không biết ai đã báo.</>,
      <>Tài khoản vi phạm có thể bị <B>khóa</B> kèm lý do. Tài khoản bị khóa vẫn đăng nhập được để đọc lý do và nhắn tin giải trình với quản trị viên. Quản trị viên xem xét và mở khóa nếu hợp lý.</>,
    ],
  },
  {
    id: 'danh-gia', title: 'Đánh giá sau khi làm việc',
    body: [
      <>Sau khi sinh viên được nhận và làm xong việc (nhà tuyển dụng xác nhận, hoặc tự tính là xong sau 14 ngày kể từ lúc nhận), hai bên có 14 ngày để đánh giá nhau: nhà tuyển dụng đánh giá sinh viên và sinh viên đánh giá nhà tuyển dụng.</>,
      <>Đánh giá phải trung thực, dựa trên trải nghiệm thật. Chấm 1 hoặc 2 sao thì phải nêu lý do (từ 30 ký tự) và kèm ảnh minh chứng, chấm từ 3 sao thì không cần ảnh.</>,
      <>Người bị đánh giá viết được một phản hồi, và báo cáo cho quản trị viên nếu đánh giá từ 3 sao trở xuống sai sự thật, kèm tường thuật và ảnh minh chứng. Quản trị viên quyết định gỡ hoặc giữ đánh giá.</>,
      <>Người dùng cũng được đánh giá các dịch vụ của ViệcSV (đăng tin trả phí, mở khóa xem hồ sơ, trợ lý AI, gợi ý việc làm). Chấm 1 hoặc 2 sao thì cần nêu lý do.</>,
    ],
  },
  {
    id: 'ai', title: 'Trợ lý AI và gợi ý việc làm',
    body: [
      <>Trợ lý AI và phần gợi ý việc làm, gợi ý ứng viên dùng Google Gemini. Kết quả chỉ để tham khảo và có thể sai. Hãy kiểm tra lại thông tin quan trọng trong tin tuyển dụng. Mỗi người hỏi trợ lý tối đa 40 câu mỗi ngày.</>,
    ],
  },
  {
    id: 'trach-nhiem', title: 'Giới hạn trách nhiệm',
    body: [
      <>ViệcSV là nơi kết nối, không phải bên tuyển dụng hay bên lao động. Thỏa thuận về công việc, tiền lương, thời gian làm là giữa sinh viên và nhà tuyển dụng. ViệcSV không bảo đảm sinh viên có việc hay nhà tuyển dụng tuyển đủ người.</>,
      <>ViệcSV kiểm duyệt tin và xác minh nhà tuyển dụng nhưng không thể kiểm chứng mọi thông tin. Hãy cẩn trọng: không đóng tiền để được nhận việc, gặp nhà tuyển dụng ở nơi công khai, và báo xấu khi thấy dấu hiệu lừa đảo.</>,
      <>Hệ thống có thể tạm ngừng để bảo trì hoặc gặp sự cố ngoài ý muốn.</>,
    ],
  },
  {
    id: 'thay-doi', title: 'Thay đổi điều khoản và liên hệ',
    body: [
      <>Điều khoản có thể được cập nhật. Thay đổi quan trọng sẽ được thông báo trên ViệcSV. Tiếp tục dùng ViệcSV sau khi cập nhật nghĩa là bạn đồng ý với bản mới. Điều khoản áp dụng theo pháp luật Việt Nam.</>,
      <>Mọi câu hỏi về điều khoản, gửi email tới <B>{CONTACT}</B>.</>,
    ],
  },
]

const PRIVACY: Section[] = [
  {
    id: 'pham-vi', title: 'Phạm vi',
    body: [
      <>Chính sách này cho biết ViệcSV thu thập dữ liệu cá nhân nào, dùng vào việc gì, chia sẻ với ai và bạn có những quyền gì, theo Nghị định 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân. Chính sách áp dụng cho mọi người dùng: sinh viên, nhà tuyển dụng và quản trị viên.</>,
    ],
  },
  {
    id: 'thu-thap', title: 'Dữ liệu chúng tôi thu thập',
    body: [
      <><B>Tài khoản:</B> email, mật khẩu (chỉ lưu dạng đã mã hóa một chiều bằng BCrypt, không ai xem được mật khẩu gốc), loại tài khoản, số điện thoại, tên, ảnh đại diện, thời điểm đăng ký, đăng nhập gần nhất, thời điểm bạn đồng ý điều khoản.</>,
      <><B>Hồ sơ sinh viên:</B> trường, ngành học, năm học, thành phố đang ở, ngày sinh, giới thiệu, kỹ năng, ca muốn làm, file CV (PDF) và bản nháp CV tạo trực tuyến.</>,
      <><B>Hồ sơ doanh nghiệp:</B> tên, lĩnh vực, quy mô, địa chỉ, thành phố, người phụ trách, số điện thoại, email liên hệ, website, mã số thuế hoặc số CCCD của chủ cửa hàng.</>,
      <><B>Hoạt động trên ViệcSV:</B> tin đã đăng, đơn ứng tuyển (kèm bản chụp CV lúc nộp), việc đã lưu, tin đã xem, tin bạn bấm "Không quan tâm", tin nhắn, thông báo, đánh giá, báo cáo và ảnh minh chứng kèm theo, câu hỏi gửi trợ lý AI, lịch sử thanh toán (mã đơn, số tiền, trạng thái. <B>không có thông tin thẻ hay tài khoản ngân hàng của bạn</B>).</>,
      <><B>Vị trí:</B> chỉ khi bạn bấm "Dùng vị trí hiện tại" ở mục Việc gần tôi, trình duyệt sẽ hỏi bạn trước. Tọa độ dùng để tìm việc quanh bạn và không lưu vào hồ sơ.</>,
    ],
  },
  {
    id: 'muc-dich', title: 'Mục đích sử dụng',
    body: [
      <>Tạo và bảo vệ tài khoản (xác thực email, đăng nhập, quên mật khẩu). Hiển thị hồ sơ cho nhà tuyển dụng khi bạn ứng tuyển hoặc cho phép tìm thấy hồ sơ.</>,
      <>Gợi ý việc làm phù hợp (theo ngành học, kỹ năng, thành phố, ca muốn làm và các tin bạn đã quan tâm) và gợi ý ứng viên cho nhà tuyển dụng.</>,
      <>Gửi thông báo ở cái chuông và qua email. Xử lý thanh toán phí đăng tin. Kiểm duyệt nội dung, xử lý báo cáo vi phạm. Thống kê hoạt động chung của hệ thống.</>,
      <>ViệcSV <B>không bán dữ liệu cá nhân</B> và không dùng dữ liệu của bạn để quảng cáo.</>,
    ],
  },
  {
    id: 'ai-xem', title: 'Ai xem được thông tin của bạn',
    body: [
      <><B>Hồ sơ sinh viên:</B> nhà tuyển dụng của tin bạn ứng tuyển xem được hồ sơ, CV đã nộp, số điện thoại và email. Hồ sơ đủ năm mục bắt buộc thì nhà tuyển dụng <B>đã xác minh</B> tìm thấy bạn ở mục Tìm ứng viên (xem được hồ sơ, CV, số điện thoại, email). Bạn tắt việc này bất cứ lúc nào ở ô "Cho phép nhà tuyển dụng tìm thấy hồ sơ" trong trang Hồ sơ. Bạn xem được công ty nào đã xem hồ sơ mình ở mục Lượt xem hồ sơ.</>,
      <><B>Doanh nghiệp:</B> tên, địa chỉ, thông tin liên hệ và tin tuyển dụng hiển thị công khai trên trang công ty.</>,
      <><B>Đánh giá:</B> đánh giá về sinh viên chỉ chính sinh viên đó, các nhà tuyển dụng và quản trị viên xem được. Đánh giá về nhà tuyển dụng hiển thị công khai ở trang công ty và không ghi tên sinh viên viết. Ảnh minh chứng chỉ người liên quan và quản trị viên xem được.</>,
      <><B>Quản trị viên</B> xem được dữ liệu cần cho việc quản lý, xác minh và xử lý vi phạm.</>,
    ],
  },
  {
    id: 'ben-thu-ba', title: 'Dịch vụ bên ngoài nhận dữ liệu',
    body: [
      <><B>Brevo</B> (gửi email): nhận địa chỉ email và nội dung thư (mã OTP, thông báo, thư mời phỏng vấn).</>,
      <><B>payOS</B> (thanh toán): nhận mã đơn, số tiền và nội dung chuyển khoản. Bạn thanh toán trong ứng dụng ngân hàng của mình.</>,
      <><B>Google Gemini</B> (AI): nhận câu hỏi bạn gửi trợ lý và thông tin cần để trả lời (nội dung tin tuyển dụng, hồ sơ của chính sinh viên đang hỏi, <B>không gồm số điện thoại, email, ngày sinh</B>). Nhận ngành học, kỹ năng và nội dung tin để tính độ phù hợp. Dịch vụ dùng gói miễn phí nên Google có thể dùng nội dung này để cải thiện mô hình của họ.</>,
      <><B>OpenStreetMap France và Photon</B> (bản đồ, tìm địa chỉ): trình duyệt của bạn tải bản đồ và gửi chữ tìm địa chỉ trực tiếp tới các dịch vụ này.</>,
    ],
  },
  {
    id: 'luu-tru', title: 'Lưu trữ và bảo mật',
    body: [
      <>Dữ liệu lưu trên máy chủ của ViệcSV (cơ sở dữ liệu PostgreSQL và thư mục lưu file). Kết nối được mã hóa HTTPS khi chạy trên máy chủ thật. Truy cập được phân quyền theo vai trò, mỗi yêu cầu đều kiểm tra phiên đăng nhập.</>,
      <>Trình duyệt của bạn chỉ lưu phiên đăng nhập và lựa chọn giao diện sáng / tối. ViệcSV không dùng cookie quảng cáo hay công cụ theo dõi.</>,
      <>Một số dữ liệu tạm có hạn: cuộc trò chuyện với trợ lý AI được nhớ 2 giờ. Dấu ghi nhận lượt xem tin (để không đếm trùng) giữ 30 phút. Bản chụp CV của đơn bị xóa khi bạn rút hồ sơ.</>,
      <>Không hệ thống nào an toàn tuyệt đối. Nếu phát hiện sự cố lộ dữ liệu, chúng tôi sẽ thông báo cho người dùng bị ảnh hưởng.</>,
    ],
  },
  {
    id: 'quyen', title: 'Quyền của bạn',
    body: [
      <>Xem và sửa thông tin của mình ở trang Hồ sơ (sinh viên) hoặc Hồ sơ doanh nghiệp. Thay, xóa CV và ảnh đại diện. Tắt việc hiện hồ sơ cho nhà tuyển dụng. Tắt nhận email thông báo trong cái chuông.</>,
      <>Rút lại sự đồng ý, yêu cầu cung cấp bản sao hoặc <B>xóa tài khoản và dữ liệu</B>: gửi email tới <B>{CONTACT}</B> từ email đã đăng ký. Lịch sử thanh toán có thể được giữ lại để đối soát.</>,
      <>Khiếu nại về việc xử lý dữ liệu cá nhân cũng gửi về email trên.</>,
    ],
  },
  {
    id: 'cap-nhat', title: 'Cập nhật chính sách',
    body: [
      <>Chính sách có thể được cập nhật. Thay đổi quan trọng sẽ được thông báo trên ViệcSV.</>,
    ],
  },
]

export default function LegalPage({ doc }: { doc: 'terms' | 'privacy' }) {
  const terms = doc === 'terms'
  const sections = terms ? TERMS : PRIVACY
  const title = terms ? 'Điều khoản sử dụng' : 'Chính sách bảo mật'
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-2xl font-bold md:text-3xl">{title}</h1>

      <nav aria-label="Mục lục" className="card mt-5 p-4">
        <ol className="list-decimal space-y-1 pl-5 text-sm">
          {sections.map(s => (
            <li key={s.id}><a href={`#${s.id}`} className="text-slate-700 hover:text-brand-700 hover:underline">{s.title}</a></li>
          ))}
        </ol>
      </nav>

      <div className="mt-6 space-y-6">
        {sections.map((s, i) => (
          <section key={s.id} id={s.id} className="scroll-mt-20">
            <h2 className="text-lg font-bold">{i + 1}. {s.title}</h2>
            <div className="mt-2 space-y-2 leading-relaxed text-slate-700">
              {s.body.map((p, k) => <p key={k}>{p}</p>)}
            </div>
          </section>
        ))}
      </div>

      <p className="mt-10 border-t border-slate-200 pt-4 text-sm text-slate-500">
        Xem thêm: {terms
          ? <Link to="/chinh-sach-bao-mat" className="text-brand-700 hover:underline">Chính sách bảo mật</Link>
          : <Link to="/dieu-khoan-su-dung" className="text-brand-700 hover:underline">Điều khoản sử dụng</Link>}
      </p>
    </div>
  )
}
