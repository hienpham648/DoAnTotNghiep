import { Star } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { errorMessage } from '../lib/api'
import { reviewApi } from '../lib/endpoints'
import { formatDate } from '../lib/format'
import { useApi } from '../lib/useApi'
import type { Review, ReviewSummary } from '../types'
import { Loading } from './ui'

/** Hàng 5 ngôi sao chỉ để xem; value có thể lẻ (ví dụ 4.3 tô 4 sao). */
export function Stars({ value, size = 'sm' }: { value: number; size?: 'sm' | 'md' }) {
  const cls = size === 'md' ? 'h-5 w-5' : 'h-4 w-4'
  return (
    <span className="inline-flex gap-0.5 text-amber-500" role="img" aria-label={`${value} trên 5 sao`}>
      {[1, 2, 3, 4, 5].map(n => (
        <Star key={n} className={cls} fill={n <= Math.round(value) ? 'currentColor' : 'none'} />
      ))}
    </span>
  )
}

/** Hàng 5 ngôi sao bấm được, để chọn số sao khi viết đánh giá. */
export function StarInput({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  return (
    <span className="inline-flex gap-1" role="radiogroup" aria-label="Số sao">
      {[1, 2, 3, 4, 5].map(n => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} sao`}
          onClick={() => onChange(n)}
          className="rounded p-0.5 text-amber-500 hover:scale-110"
        >
          <Star className="h-7 w-7" fill={n <= value ? 'currentColor' : 'none'} />
        </button>
      ))}
    </span>
  )
}

/**
 * Một đánh giá trong danh sách: số sao, việc đã làm, người viết (nếu được hiện), nhận xét.
 * children: nội dung thêm ở cuối (ví dụ nút báo cáo đánh giá).
 */
export function ReviewItem({ review, showSubject = false, children }: { review: Review; showSubject?: boolean; children?: ReactNode }) {
  return (
    <li className="py-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Stars value={review.rating} />
        <span className="text-sm font-medium text-slate-900">
          {showSubject ? review.subjectName : review.authorName ?? 'Sinh viên đã làm việc tại đây'}
        </span>
        <span className="text-xs text-slate-500">{formatDate(review.createdAt)}</span>
      </div>
      <p className="mt-0.5 text-xs text-slate-500">{review.context}</p>
      {review.comment && <p className="mt-1 text-sm whitespace-pre-line text-slate-700">{review.comment}</p>}
      {review.hidden && (
        <p className="mt-1 text-xs text-red-600">
          Đã bị quản trị viên gỡ{review.hiddenReason && `: ${review.hiddenReason}`}
        </p>
      )}
      {children}
    </li>
  )
}

/** Điểm trung bình kèm số lượt đánh giá, ví dụ "4.5 (12 đánh giá)". Chưa có đánh giá thì ghi rõ. */
export function RatingText({ average, count }: { average: number; count: number }) {
  if (count === 0) return <span className="text-sm text-slate-500">Chưa có đánh giá</span>
  return (
    <span className="inline-flex items-center gap-1.5 text-sm">
      <Stars value={average} />
      <b className="tabular-nums text-slate-900">{average.toFixed(1)}</b>
      <span className="text-slate-500">({count} đánh giá)</span>
    </span>
  )
}

/**
 * Điểm đánh giá của một sinh viên, hiện cạnh tên trong danh sách ứng viên. Bấm vào thì mở các nhận xét
 * (tải khi bấm, để danh sách dài không phải gọi server cho từng người).
 */
export function StudentRating({ studentId, average, count }: { studentId: number; average: number | null; count: number }) {
  const [open, setOpen] = useState(false)
  const [data, setData] = useState<ReviewSummary | null>(null)
  const [error, setError] = useState('')
  if (!count || average == null) return <span className="text-xs text-slate-500">Chưa có đánh giá</span>

  function toggle() {
    setOpen(o => !o)
    if (!data) reviewApi.ofStudent(studentId).then(setData).catch(e => setError(errorMessage(e)))
  }

  return (
    <div>
      <button type="button" onClick={toggle} aria-expanded={open} className="inline-flex items-center gap-1.5 text-sm hover:underline">
        <Stars value={average} />
        <b className="tabular-nums text-slate-900">{average.toFixed(1)}</b>
        <span className="text-slate-500">({count} đánh giá)</span>
      </button>
      {open && (
        <div className="mt-2 rounded-lg border border-slate-200 bg-slate-50 px-3">
          {error ? <p className="py-2 text-sm text-red-600">{error}</p>
            : !data ? <Loading />
            : <ul className="divide-y divide-slate-200">{data.items.map(r => <ReviewItem key={r.id} review={r} />)}</ul>}
        </div>
      )}
    </div>
  )
}

/**
 * Khối đánh giá về một người: điểm trung bình và danh sách nhận xét. Dùng ở trang công ty (đánh giá của sinh viên,
 * công khai) và trang chi tiết ứng viên (đánh giá của các nhà tuyển dụng, chỉ nhà tuyển dụng và quản trị viên xem).
 */
export function ReviewsSection({ title, load, emptyText }: { title: string; load: () => Promise<ReviewSummary>; emptyText: string }) {
  const reviews = useApi(load, [])
  return (
    <section className="card p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">{title}</h2>
        {reviews.data && <RatingText average={reviews.data.average} count={reviews.data.count} />}
      </div>
      {reviews.loading ? (
        <Loading />
      ) : reviews.error ? (
        <p className="mt-2 text-sm text-red-600">{reviews.error}</p>
      ) : reviews.data?.items.length ? (
        <ul className="mt-2 divide-y divide-slate-100">
          {reviews.data.items.map(r => <ReviewItem key={r.id} review={r} />)}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-slate-500">{emptyText}</p>
      )}
    </section>
  )
}

/**
 * Điểm đánh giá của một nhà tuyển dụng (do sinh viên đã làm việc chấm), hiện ở thẻ công ty trong trang chi tiết tin.
 * Bấm vào thì sang trang công ty để đọc các nhận xét.
 */
export function CompanyRating({ companyId }: { companyId: number }) {
  const reviews = useApi(() => reviewApi.ofCompany(companyId), [companyId])
  if (!reviews.data) return null
  return (
    <Link to={`/companies/${companyId}`} className="mt-2 inline-flex hover:underline" title="Xem đánh giá của sinh viên đã làm việc">
      <RatingText average={reviews.data.average} count={reviews.data.count} />
    </Link>
  )
}
