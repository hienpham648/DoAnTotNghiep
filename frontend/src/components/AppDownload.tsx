import { Download } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { Link, useLocation } from 'react-router-dom'
import { APP_PAGE, device } from '../lib/appDownload'

/** Mã QR mở trang tải app. Luôn nằm trên nền trắng để quét được cả khi web đang ở giao diện tối. */
export function AppQr({ size }: { size: number }) {
  return (
    <span className="inline-block shrink-0 rounded-lg border border-slate-200 p-2" style={{ background: '#fff' }}>
      <QRCodeSVG value={`${window.location.origin}${APP_PAGE}`} size={size} bgColor="#ffffff" fgColor="#000000" title="Mã QR tải app ViệcSV" />
    </span>
  )
}

/** Góc trái cuối trang: máy tính hiện mã QR, điện thoại Android hiện nút tải (không tự quét màn hình của mình được). */
export function FooterAppDownload() {
  const { pathname } = useLocation()
  const kind = device()
  // Trang tải app đã có sẵn mã và nút, không lặp lại ở cuối trang (giữ chỗ trống để các liên kết vẫn nằm bên phải)
  if (pathname === APP_PAGE) return <span />

  if (kind === 'ios') return <span>App ViệcSV hiện chỉ có cho Android</span>
  if (kind === 'android') {
    return <Link to={APP_PAGE} className="btn btn-primary"><Download className="h-4 w-4" />Tải app Android</Link>
  }
  return (
    <div className="flex items-center gap-4">
      <Link to={APP_PAGE} aria-label="Trang tải app ViệcSV"><AppQr size={80} /></Link>
      <div>
        <div className="font-semibold text-slate-900">Tải app ViệcSV</div>
        <div>Quét mã bằng điện thoại Android</div>
      </div>
    </div>
  )
}
