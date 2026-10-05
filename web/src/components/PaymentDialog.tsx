import { CheckCircle2, ExternalLink } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { useEffect, useState } from 'react'
import { errorMessage } from '../lib/api'
import { employerApi } from '../lib/endpoints'
import { formatMoney } from '../lib/format'
import { JOB_TIER } from '../lib/labels'
import type { PaymentInfo } from '../types'
import { ErrorBox, Loading } from './ui'

// Hỏi server mỗi 4 giây xem tiền đã về chưa
const POLL_MS = 4000

/** Thời gian còn lại dạng phút:giây. */
function remaining(expiresAt: string, now: number) {
  const s = Math.max(0, Math.floor((new Date(expiresAt).getTime() - now) / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-1.5">
      <dt className="shrink-0 text-slate-500">{label}</dt>
      <dd className="min-w-0 text-right font-medium break-words text-slate-900">{children}</dd>
    </div>
  )
}

/**
 * Hộp thoại thanh toán phí đăng tin: hiện mã QR chuyển khoản và tự cập nhật khi tiền về.
 * Mở theo tin (jobId: lấy mã cho tin đang chờ thanh toán) hoặc theo giao dịch
 * (paymentId: khi quay lại từ trang của cổng thanh toán).
 */
export default function PaymentDialog({ jobId, paymentId, onClose, onPaid }: {
  jobId?: number
  paymentId?: number
  onClose: () => void
  onPaid: () => void
}) {
  const [payment, setPayment] = useState<PaymentInfo | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [now, setNow] = useState(() => Date.now())

  async function load(action: () => Promise<PaymentInfo>) {
    setError('')
    setLoading(true)
    try {
      setPayment(await action())
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load(() => (paymentId ? employerApi.payment(paymentId) : employerApi.startPayment(jobId!)))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jobId, paymentId])

  const pendingId = payment?.status === 'pending' ? payment.id : null

  // Đang chờ chuyển khoản: hỏi trạng thái định kỳ và đếm ngược thời gian còn lại
  useEffect(() => {
    if (pendingId == null) return
    const poll = setInterval(() => {
      employerApi.payment(pendingId).then(setPayment).catch(() => { /* lần sau hỏi lại */ })
    }, POLL_MS)
    const tick = setInterval(() => setNow(Date.now()), 1000)
    return () => {
      clearInterval(poll)
      clearInterval(tick)
    }
  }, [pendingId])

  const paid = payment?.status === 'paid'
  useEffect(() => {
    if (paid) onPaid()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paid])

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center overflow-y-auto bg-black/50 p-4"
      onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}
    >
      <div role="dialog" aria-modal="true" aria-labelledby="pay-title" className="card w-full max-w-md space-y-4 p-6 shadow-xl">
        <h2 id="pay-title" className="text-lg font-semibold">Thanh toán phí đăng tin</h2>

        {loading ? (
          <Loading text="Đang tạo mã thanh toán…" />
        ) : error ? (
          <ErrorBox message={error} />
        ) : payment && paid ? (
          <div className="space-y-2 py-4 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
            <p className="font-semibold text-slate-900">Thanh toán thành công</p>
            <p className="text-sm text-slate-600">
              Đã nhận {formatMoney(payment.amount)} đ. Tin "{payment.jobTitle}" đang hiển thị công khai.
            </p>
          </div>
        ) : payment && payment.status !== 'pending' ? (
          <div className="space-y-3 py-2 text-sm text-slate-700">
            <p>
              {payment.status === 'expired' ? 'Mã thanh toán đã hết hạn.' : 'Giao dịch đã bị hủy.'} Chưa có khoản tiền nào được ghi nhận.
            </p>
            <button type="button" className="btn btn-primary" onClick={() => void load(() => employerApi.startPayment(payment.jobId))}>
              Tạo mã mới
            </button>
          </div>
        ) : payment && (
          <>
            <p className="text-sm text-slate-600">
              Mở ứng dụng ngân hàng, quét mã QR bên dưới để chuyển khoản. Trang này tự cập nhật khi tiền về, thường sau vài giây.
            </p>
            {payment.qrCode && (
              // Nền trắng cố định để máy quét đọc được cả khi web ở chế độ tối
              <div className="mx-auto w-fit rounded-lg bg-[#fff] p-3 ring-1 ring-slate-200">
                <QRCodeSVG value={payment.qrCode} size={208} />
              </div>
            )}
            <dl className="divide-y divide-slate-100 text-sm">
              <Row label="Tin tuyển dụng">{payment.jobTitle}</Row>
              <Row label="Loại tin">{JOB_TIER[payment.tier].label}</Row>
              <Row label="Số tiền"><span className="text-base font-bold text-brand-700">{formatMoney(payment.amount)} đ</span></Row>
              {payment.accountNumber && <Row label="Số tài khoản">{payment.accountNumber}</Row>}
              {payment.accountName && <Row label="Chủ tài khoản">{payment.accountName}</Row>}
              <Row label="Nội dung">{payment.description}</Row>
              <Row label="Mã còn hiệu lực"><span className="tabular-nums">{remaining(payment.expiresAt, now)}</span></Row>
            </dl>
            <p className="text-xs text-slate-500">
              Nếu tự nhập tay, hãy nhập đúng số tiền và nội dung chuyển khoản để hệ thống nhận ra giao dịch.
            </p>
            {payment.checkoutUrl && (
              <a href={payment.checkoutUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 hover:underline">
                <ExternalLink className="h-4 w-4" />Mở trang thanh toán của payOS
              </a>
            )}
          </>
        )}

        <div className="flex justify-end">
          <button type="button" className="btn btn-outline" onClick={onClose}>{paid ? 'Xong' : 'Đóng'}</button>
        </div>
      </div>
    </div>
  )
}
