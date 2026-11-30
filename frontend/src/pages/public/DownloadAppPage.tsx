import { Download } from 'lucide-react'
import logo from '../../assets/logo.png'
import { AppQr } from '../../components/AppDownload'
import { APP_FILE_URL, device } from '../../lib/appDownload'

const STEPS = [
  'Bấm Tải app Android. Trình duyệt hỏi lại thì chọn Vẫn tải xuống.',
  'Mở file vừa tải về.',
  'Điện thoại hỏi quyền thì cho phép cài ứng dụng từ trình duyệt, rồi bấm Cài đặt.',
]

/** Trang tải app Android (đích của mã QR ở cuối trang web). */
export default function DownloadAppPage() {
  const kind = device()
  return (
    <div className="mx-auto max-w-md px-4 py-10 text-center">
      <img src={logo} alt="" className="mx-auto h-20 w-20 rounded-2xl" />
      <h1 className="mt-4 text-2xl font-bold text-slate-900">Ứng dụng ViệcSV</h1>
      <p className="mt-1 text-slate-600">Dành cho điện thoại Android</p>

      {kind === 'ios' ? (
        <p className="card mt-6 p-4 text-slate-700">App hiện chỉ có cho Android. Trên iPhone, bạn dùng ViệcSV ngay trên trình duyệt.</p>
      ) : (
        <>
          {kind === 'computer' && (
            <div className="mt-6">
              <AppQr size={168} />
              <p className="mt-2 text-sm text-slate-600">Quét mã bằng điện thoại Android</p>
            </div>
          )}
          <a href={APP_FILE_URL} className="btn btn-primary mt-6 w-full justify-center py-3 text-base">
            <Download className="h-5 w-5" />Tải app Android
          </a>
          {kind === 'android' && <p className="mt-2 text-sm text-slate-500">Không tải được thì mở trang này bằng Chrome.</p>}

          <section className="card mt-8 p-5 text-left">
            <h2 className="font-semibold text-slate-900">Cách cài đặt</h2>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-slate-700">
              {STEPS.map(step => <li key={step}>{step}</li>)}
            </ol>
          </section>
        </>
      )}
    </div>
  )
}
