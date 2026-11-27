import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useLocation } from 'react-router-dom'
import { X } from 'lucide-react'

/**
 * Điều khoản sử dụng và Chính sách bảo mật, bản rút gọn. Nội dung viết theo đúng những gì hệ thống đang làm
 * (phí, giới hạn, dữ liệu thu thập, dịch vụ bên ngoài): đổi một quy tắc trong mã thì sửa cả file này,
 * và tăng TERMS_VERSION trong identity-service (AuthService).
 * Dùng ở hai nơi: trang riêng (/dieu-khoan-su-dung, /chinh-sach-bao-mat, liên kết ở chân trang)
 * và hộp thoại LegalDialog (trang đăng ký, hộp thanh toán) để người dùng đọc mà không rời trang.
 */
export type LegalDoc = 'terms' | 'privacy'

const CONTACT = 'viecsv@gmail.com'

type Section = { id: string; title: string; body: ReactNode[] }

const TERMS: Section[] = [
  {
    id: 'chung', title: 'Điều khoản chung',
    body: [
      <>ViệcSV kết nối sinh viên cần việc làm bán thời gian, thời vụ với cửa hàng, doanh nghiệp cần tuyển người. Tạo tài khoản là bạn đồng ý với điều khoản này, Chính sách bảo mật và chính sách không hoàn phí.</>,
      <>ViệcSV chỉ là nơi kết nối. Thỏa thuận về công việc, tiền lương, thời gian làm là giữa sinh viên và nhà tuyển dụng.</>,
    ],
  },
  {
    id: 'tai-khoan', title: 'Tài khoản',
    body: [
      <>Tài khoản dùng được sau khi nhập mã xác thực gửi tới email. Bạn cam kết thông tin là thật và tự giữ bí mật mật khẩu.</>,
      <>Bạn tự xóa tài khoản được ở mục Xóa tài khoản, xác nhận bằng mã gửi về email, khi không còn việc dang dở (đang làm việc, tin đang hiển thị, chờ duyệt, chờ thanh toán). Thông tin cá nhân bị xóa (trừ email, chỉ quản trị viên xem được), đánh giá và giao dịch được giữ nhưng không ghi tên. Không khôi phục được. Email và số điện thoại đó không đăng ký lại được trong 90 ngày.</>,
    ],
  },
  {
    id: 'sinh-vien', title: 'Với sinh viên',
    body: [
      <>Hồ sơ phải đủ các mục bắt buộc mới ứng tuyển được. CV và thông tin phải là của chính bạn, đúng sự thật. Mỗi tin chỉ rút hồ sơ một lần.</>,
      <>ViệcSV không thu bất kỳ khoản phí nào của sinh viên. Không đóng tiền cho ai để được nhận việc.</>,
    ],
  },
  {
    id: 'nha-tuyen-dung', title: 'Với nhà tuyển dụng',
    body: [
      <>Phải được quản trị viên xác minh doanh nghiệp mới đăng tin và xem hồ sơ ứng viên. Tin phải là việc thật, ghi rõ lương, địa điểm, thời gian.</>,
      <>Nghiêm cấm thu tiền của ứng viên (phí giữ chỗ, đồng phục, đặt cọc) hoặc giữ giấy tờ gốc. Thông tin ứng viên chỉ dùng cho việc tuyển dụng trên ViệcSV. Giấy tờ được sinh viên cho xem không được sao chép, lưu giữ hay chuyển cho người khác.</>,
      <>Mỗi ngày xem tối đa 5 hồ sơ mới ở mục Tìm ứng viên và gửi tối đa 30 lời mời ứng tuyển.</>,
    ],
  },
  {
    id: 'phi', title: 'Phí dịch vụ',
    body: [
      <>Phí đăng tin = đơn giá mỗi ngày × số ngày hiển thị (tối đa 90 ngày) + phí ảnh (mỗi ảnh 1.000 đ cho mỗi 100 KB, làm tròn lên, không đăng ảnh thì không tính), thấp nhất 2.000 đ. Đơn giá: tin thường 1.000 đ, nổi bật 1.500 đ, tuyển gấp 2.000 đ mỗi ngày. Tin thường đầu tiên được miễn phí nếu hiển thị tối đa 7 ngày và không đăng ảnh.</>,
      <>Tin được duyệt rồi mới thanh toán, nên tin bị từ chối không mất phí. Gói xem hồ sơ không giới hạn 24 giờ giá 10.000 đ. Thanh toán bằng mã VietQR của payOS, mã có hiệu lực 15 phút.</>,
      <>Tin đã thanh toán thì không sửa được. Muốn đổi thì đóng tin và đăng tin mới.</>,
    ],
  },
  {
    id: 'khong-hoan-phi', title: 'Không hoàn phí',
    body: [
      <>Mọi khoản phí đã thanh toán đều không được hoàn lại, kể cả khi tin bị đóng do vi phạm, nhà tuyển dụng tự đóng tin sớm, tài khoản bị khóa, hoặc gói 24 giờ chưa dùng hết. ViệcSV không xuất hóa đơn.</>,
      <>Chuyển khoản sai nội dung hoặc sau khi mã hết hạn thì gửi biên lai tới {CONTACT} để được đối chiếu.</>,
    ],
  },
  {
    id: 'vi-pham', title: 'Nội dung cấm và xử lý vi phạm',
    body: [
      <>Cấm tin lừa đảo, đa cấp, việc trái pháp luật, thông tin sai sự thật, nội dung xúc phạm, quấy rối, tin nhắn rác và dùng chương trình tự động thu thập dữ liệu.</>,
      <>Mọi tin đều qua kiểm duyệt. Tin vi phạm bị gỡ và đóng hẳn, không hoàn phí. Tài khoản vi phạm có thể bị khóa kèm lý do, người bị khóa được nhắn tin giải trình với quản trị viên.</>,
    ],
  },
  {
    id: 'danh-gia', title: 'Đánh giá',
    body: [
      <>Hai bên cùng xác nhận đã làm xong (bên kia quá 7 ngày không bấm thì tự tính là đã xác nhận) rồi có 7 ngày để đánh giá nhau. Đánh giá ẩn tới khi cả hai cùng viết hoặc hết hạn.</>,
      <>Đánh giá phải trung thực. Chấm 1 hoặc 2 sao phải có nhận xét và ảnh minh chứng. Đánh giá sai sự thật có thể báo cáo cho quản trị viên xem xét.</>,
    ],
  },
  {
    id: 'khac', title: 'AI, thay đổi điều khoản và liên hệ',
    body: [
      <>Trợ lý AI và gợi ý việc làm chỉ để tham khảo, có thể sai. Mỗi người hỏi trợ lý tối đa 40 câu mỗi ngày.</>,
      <>Điều khoản có thể được cập nhật và áp dụng theo pháp luật Việt Nam. Thắc mắc gửi về {CONTACT}.</>,
    ],
  },
]

const PRIVACY: Section[] = [
  {
    id: 'thu-thap', title: 'Dữ liệu thu thập',
    body: [
      <>Tài khoản: email, mật khẩu (chỉ lưu dạng mã hóa một chiều), số điện thoại, tên, ảnh đại diện.</>,
      <>Hồ sơ: sinh viên gồm trường, ngành, ngày sinh, thành phố, giới thiệu, kỹ năng, CV. Doanh nghiệp gồm tên, địa chỉ, người phụ trách, liên hệ, mã số thuế hoặc CCCD.</>,
      <>Hồ sơ giấy tờ (không bắt buộc): lý lịch bổ sung, ảnh văn bằng, chứng chỉ, CCCD, giấy khám sức khỏe do chính bạn tải lên để tự xuất hồ sơ giấy hoặc cho nhà tuyển dụng xem khi bạn đồng ý. Số CCCD và ảnh được lưu riêng tư, bạn xóa là xóa hẳn, xóa tài khoản thì xóa toàn bộ.</>,
      <>Hoạt động: tin đã đăng, đơn ứng tuyển, việc đã lưu, tin đã xem, tin nhắn, đánh giá, câu hỏi gửi trợ lý AI, lịch sử thanh toán (không có thông tin thẻ hay tài khoản ngân hàng).</>,
      <>Vị trí: chỉ khi bạn bấm dùng vị trí ở mục Việc gần tôi, và không lưu vào hồ sơ.</>,
    ],
  },
  {
    id: 'muc-dich', title: 'Mục đích sử dụng',
    body: [
      <>Đăng nhập và bảo vệ tài khoản, hiển thị hồ sơ khi bạn ứng tuyển, gợi ý việc làm và ứng viên, gửi thông báo, xử lý thanh toán, kiểm duyệt và thống kê chung.</>,
      <>ViệcSV không bán dữ liệu và không dùng dữ liệu của bạn để quảng cáo.</>,
    ],
  },
  {
    id: 'ai-xem', title: 'Ai xem được thông tin của bạn',
    body: [
      <>Nhà tuyển dụng của tin bạn ứng tuyển xem được hồ sơ, CV, số điện thoại, email. Nhà tuyển dụng đã xác minh tìm thấy hồ sơ đủ thông tin ở mục Tìm ứng viên, bạn tắt được ở trang Hồ sơ và xem được ai đã xem hồ sơ mình.</>,
      <>Hồ sơ giấy tờ (lý lịch bổ sung, văn bằng, CCCD, giấy khám sức khỏe) mặc định chỉ chính bạn xem được. Nhà tuyển dụng đang nhận bạn vào làm có thể gửi yêu cầu, và chỉ xem được đúng phần bạn đồng ý, trong 7 ngày kể từ lần bạn đồng ý gần nhất, bạn thu hồi được bất cứ lúc nào. Quản trị viên không có đường xem. ViệcSV không ngăn được việc người xem chụp màn hình hoặc lưu file, nên chỉ đồng ý với nơi bạn tin tưởng.</>,
      <>Thông tin doanh nghiệp và đánh giá về nhà tuyển dụng hiển thị công khai (không ghi tên sinh viên viết). Đánh giá về sinh viên chỉ sinh viên đó, các nhà tuyển dụng và quản trị viên xem được. Ảnh minh chứng kèm đánh giá thấp hiện cùng đánh giá, ảnh kèm báo cáo chỉ quản trị viên xem được.</>,
    ],
  },
  {
    id: 'ben-ngoai', title: 'Dịch vụ bên ngoài',
    body: [
      <>Brevo gửi email. payOS xử lý thanh toán. Google Gemini trả lời trợ lý AI và tính độ phù hợp, không nhận số điện thoại, email, ngày sinh của bạn. OpenStreetMap và Photon hiển thị bản đồ, tìm địa chỉ.</>,
    ],
  },
  {
    id: 'bao-mat', title: 'Lưu trữ và bảo mật',
    body: [
      <>Kết nối mã hóa HTTPS, truy cập phân quyền theo vai trò. Trình duyệt chỉ lưu phiên đăng nhập và chế độ sáng / tối, không có cookie quảng cáo.</>,
      <>Khi xóa tài khoản, ViệcSV giữ lại địa chỉ email để quản trị viên đối chiếu khi cần, và mã băm một chiều của email, số điện thoại để chặn đăng ký lại trong 90 ngày.</>,
    ],
  },
  {
    id: 'quyen', title: 'Quyền của bạn',
    body: [
      <>Xem, sửa hồ sơ, xóa CV và ảnh, tắt hiển thị hồ sơ, tắt email thông báo, tự xóa tài khoản. Yêu cầu bản sao dữ liệu hoặc khiếu nại gửi về {CONTACT}, theo Nghị định 13/2023/NĐ-CP.</>,
    ],
  },
]

export function legalTitle(doc: LegalDoc) {
  return doc === 'terms' ? 'Điều khoản sử dụng' : 'Chính sách bảo mật'
}

/** Nội dung văn bản, không có tiêu đề. focus: id của mục cần cuộn tới (ví dụ 'khong-hoan-phi'). */
function LegalContent({ doc, focus }: { doc: LegalDoc; focus?: string }) {
  const sections = doc === 'terms' ? TERMS : PRIVACY
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (focus) root.current?.querySelector(`#${CSS.escape(focus)}`)?.scrollIntoView({ block: 'start' })
  }, [focus, doc])
  return (
    <div ref={root} className="space-y-5">
      {sections.map((s, i) => (
        <section key={s.id} id={s.id} className="scroll-mt-4">
          <h2 className="font-bold">{i + 1}. {s.title}</h2>
          <div className="mt-1.5 space-y-1.5 text-sm leading-relaxed text-slate-700">
            {s.body.map((p, k) => <p key={k}>{p}</p>)}
          </div>
        </section>
      ))}
    </div>
  )
}

/** Hộp thoại đọc điều khoản ngay trên trang đang mở. Có nút chuyển qua lại giữa hai văn bản. */
export function LegalDialog({ doc, focus, onClose }: { doc: LegalDoc; focus?: string; onClose: () => void }) {
  const [current, setCurrent] = useState<LegalDoc>(doc)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  const other: LegalDoc = current === 'terms' ? 'privacy' : 'terms'
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}
    >
      <div role="dialog" aria-modal="true" aria-labelledby="legal-title" className="card flex max-h-[85vh] w-full max-w-2xl flex-col shadow-xl">
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-3">
          <h2 id="legal-title" className="text-lg font-bold">{legalTitle(current)}</h2>
          <button type="button" onClick={onClose} aria-label="Đóng" className="p-1 text-slate-500 hover:text-slate-900">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4">
          <LegalContent doc={current} focus={current === doc ? focus : undefined} />
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-slate-200 px-5 py-3">
          <button type="button" onClick={() => setCurrent(other)} className="text-sm font-semibold text-brand-700 hover:underline">
            Xem {legalTitle(other)}
          </button>
          <button type="button" onClick={onClose} className="btn btn-primary">Đã hiểu</button>
        </div>
      </div>
    </div>
  )
}

/** Liên kết mở LegalDialog thay cho mở trang mới. */
export function LegalLink({ doc, focus, className, children }: { doc: LegalDoc; focus?: string; className?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>{children}</button>
      {/* Đưa ra ngoài body: liên kết thường nằm trong <label> của ô đồng ý, bấm vào chữ trong hộp thoại không được làm đổi ô tick */}
      {open && createPortal(<LegalDialog doc={doc} focus={focus} onClose={() => setOpen(false)} />, document.body)}
    </>
  )
}

/** Trang riêng, mở từ chân trang. Liên kết có #mục (ví dụ #khong-hoan-phi) thì cuộn tới mục đó. */
export default function LegalPage({ doc }: { doc: LegalDoc }) {
  const { hash } = useLocation()
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-bold md:text-3xl">{legalTitle(doc)}</h1>
      <LegalContent doc={doc} focus={hash ? decodeURIComponent(hash.slice(1)) : undefined} />
    </div>
  )
}
