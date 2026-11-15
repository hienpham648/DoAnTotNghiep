import { CheckCircle2 } from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { errorMessage } from '../lib/api'
import { ratingApi } from '../lib/endpoints'
import { useApi } from '../lib/useApi'
import type { ServiceKey } from '../types'
import { Stars, StarInput } from './Stars'

/** Chấm từ chừng này sao trở xuống thì phải nêu lý do (khớp với moderation-service). */
const LOW_RATING = 2
const MIN_COMMENT = 10

/** Ngày hôm nay dạng yyyy-MM-dd, khóa đánh giá của các dịch vụ dùng hằng ngày (mỗi ngày đánh giá một lần). */
function today() {
  const d = new Date()
  const two = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`
}

/**
 * Hộp "Đánh giá dịch vụ": số sao và nhận xét về một dịch vụ của hệ thống. Chấm 1-2 sao thì phải nêu lý do.
 * Dịch vụ trả phí đánh giá theo từng giao dịch (refKey là mã giao dịch), dịch vụ dùng hằng ngày mỗi ngày một lần.
 * Đã đánh giá rồi thì hiện lời cảm ơn thay cho form.
 */
export function ServiceRatingBox({ service, refKey, title = 'Bạn thấy dịch vụ này thế nào?', onDone }: {
  service: ServiceKey
  refKey?: string
  title?: string
  onDone?: () => void
}) {
  const { user } = useAuth()
  const role = user?.role === 'employer' ? 'employer' : 'student'
  const mine = useApi(() => ratingApi.mine(role), [role])
  const key = refKey ?? today()
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [sent, setSent] = useState<number | null>(null)

  const already = mine.data?.find(m => m.service === service && m.refKey === key)
  const done = sent ?? already?.rating ?? null
  const low = rating > 0 && rating <= LOW_RATING

  if (mine.loading && !mine.data) return null
  if (done != null) {
    return (
      <p className="flex items-center justify-center gap-2 text-sm text-slate-600">
        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
        Cảm ơn bạn đã đánh giá <Stars value={done} />
      </p>
    )
  }

  // Không dùng thẻ <form>: hộp này hay được đặt bên trong form khác (khung chat trợ lý AI), form lồng nhau
  // làm trình duyệt gửi form ngoài và tải lại cả trang. Nút Gửi xử lý bằng sự kiện bấm.
  async function onSubmit() {
    if (rating === 0) return setError('Vui lòng chọn số sao.')
    if (low && comment.trim().length < MIN_COMMENT) return setError(`Chấm ${rating} sao thì vui lòng nêu lý do (tối thiểu ${MIN_COMMENT} ký tự).`)
    setError('')
    setSaving(true)
    try {
      await ratingApi.submit(role, { service, refKey: refKey ?? null, rating, comment: comment.trim() || null })
      setSent(rating)
      onDone?.()
    } catch (err) {
      setError(errorMessage(err))
      setSaving(false)
    }
  }

  return (
    <div className="space-y-2 text-left">
      <p className="text-sm font-medium text-slate-800">{title}</p>
      <StarInput value={rating} onChange={setRating} label="Đánh giá dịch vụ" small />
      {rating > 0 && (
        <>
          <textarea
            className="input"
            rows={2}
            maxLength={1000}
            value={comment}
            onChange={e => setComment(e.target.value)}
            aria-label="Nhận xét về dịch vụ"
            placeholder={low ? `Cho chúng tôi biết điều chưa tốt (bắt buộc, tối thiểu ${MIN_COMMENT} ký tự)` : 'Nhận xét thêm (không bắt buộc)'}
          />
          <button type="button" className="btn btn-primary btn-sm" disabled={saving} onClick={() => void onSubmit()}>{saving ? 'Đang gửi…' : 'Gửi đánh giá'}</button>
        </>
      )}
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  )
}

/** Nút "Đánh giá dịch vụ" mở hộp đánh giá ngay bên dưới, dùng ở các trang có chỗ hạn chế. */
export function ServiceRatingButton({ service, refKey, label = 'Đánh giá dịch vụ', title }: {
  service: ServiceKey
  refKey?: string
  label?: string
  title?: string
}) {
  const [open, setOpen] = useState(false)
  return (
    <div className="text-left">
      <button type="button" className="text-sm font-medium text-brand-700 hover:underline" onClick={() => setOpen(o => !o)}>
        {open ? 'Đóng' : label}
      </button>
      {open && (
        <div className="mt-2 border border-slate-200 bg-white p-3">
          <ServiceRatingBox service={service} refKey={refKey} title={title} />
        </div>
      )}
    </div>
  )
}
