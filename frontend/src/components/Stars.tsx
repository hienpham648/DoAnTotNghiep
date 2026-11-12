import { Star } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { errorMessage } from '../lib/api'
import { reviewApi } from '../lib/endpoints'
import { formatDate } from '../lib/format'
import { useApi } from '../lib/useApi'
import type { Review, ReviewSummary } from '../types'
import { EvidenceImages } from './ReportEvidence'
import { Loading } from './ui'

/** Tên hai tiêu chí chấm riêng theo chiều đánh giá (giống Airbnb chấm từng mặt). */
export const CRITERIA: Record<Review['direction'], [string, string]> = {
  to_student: ['Đúng giờ', 'Thái độ'],
  to_employer: ['Trả lương đúng hẹn', 'Công việc đúng mô tả'],
}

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
export function StarInput({ value, onChange, label = 'Số sao', small = false }: {
  value: number; onChange: (value: number) => void; label?: string; small?: boolean
}) {
  return (
    <span className="inline-flex gap-1" role="radiogroup" aria-label={label}>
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
          <Star className={small ? 'h-5 w-5' : 'h-7 w-7'} fill={n <= value ? 'currentColor' : 'none'} />
        </button>
      ))}
    </span>
  )
}

/**
 * Một đánh giá trong danh sách: số sao, người viết (nếu được hiện), ngày; việc đã làm; nhận xét; điểm hai tiêu chí;
 * ảnh minh chứng (nếu người xem được phép); phản hồi của người bị đánh giá.
 * card: hiện thành thẻ riêng (trang Đánh giá), không thì là một dòng trong danh sách.
 * children: nội dung thêm ở cuối (ví dụ nút phản hồi, báo cáo đánh giá).
 */
export function ReviewItem({ review, showSubject = false, card = false, children }: {
  review: Review; showSubject?: boolean; card?: boolean; children?: ReactNode
}) {
  return (
    <li className={card ? 'card p-5' : 'py-4'}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Stars value={review.rating} />
          <p className="mt-1 font-medium text-slate-900">
            {showSubject ? review.subjectName : review.authorName ?? 'Sinh viên đã làm việc tại đây'}
          </p>
          <p className="text-xs text-slate-500">{review.context}</p>
        </div>
        <span className="shrink-0 text-xs text-slate-400">{formatDate(review.createdAt)}</span>
      </div>
      {review.comment && <p className="mt-3 text-sm leading-relaxed whitespace-pre-line text-slate-700">{review.comment}</p>}
      {review.criterion1 != null && review.criterion2 != null && (
        <div className="mt-3 flex flex-wrap gap-1.5 text-xs">
          {[review.criterion1, review.criterion2].map((v, k) => (
            <span key={k} className="rounded-md bg-slate-100 px-2 py-0.5 text-slate-600">
              {CRITERIA[review.direction][k]} <b className="tabular-nums text-slate-900">{v}/5</b>
            </span>
          ))}
        </div>
      )}
      <EvidenceImages reviewId={review.id} count={review.evidenceImages} kind="review" />
      {review.reply && (
        <div className="mt-3 rounded-lg bg-slate-50 px-3 py-2">
          <p className="text-xs font-medium text-slate-700">
            Phản hồi của {review.direction === 'to_employer' ? 'nhà tuyển dụng' : 'sinh viên'}
            {review.repliedAt && <span className="font-normal text-slate-500"> · {formatDate(review.repliedAt)}</span>}
          </p>
          <p className="mt-0.5 text-sm whitespace-pre-line text-slate-700">{review.reply}</p>
        </div>
      )}
      {review.hidden && (
        <p className="mt-2 text-xs text-red-600">
          Đã bị quản trị viên gỡ{review.hiddenReason && `: ${review.hiddenReason}`}
        </p>
      )}
      {children}
    </li>
  )
}

/**
 * Điểm trung bình kèm số lượt đánh giá, ví dụ "4.5 (12 đánh giá)". Chưa có đánh giá thì ghi rõ.
 */
export function RatingText({ average, count }: { average: number | null; count: number }) {
  if (count === 0 || average == null) return <span className="text-sm text-slate-500">Chưa có đánh giá</span>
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

/** Điểm đánh giá của một nhà tuyển dụng (do sinh viên chấm), bấm vào thì sang trang công ty đọc nhận xét. */
export function CompanyRating({ companyId }: { companyId: number }) {
  const summary = useApi(() => reviewApi.ofCompany(companyId), [companyId])
  if (!summary.data) return null
  return (
    <Link to={`/companies/${companyId}`} className="mt-1 inline-flex hover:underline" aria-label="Xem đánh giá về nhà tuyển dụng">
      <RatingText average={summary.data.average} count={summary.data.count} />
    </Link>
  )
}

/**
 * Khối đánh giá về một người: điểm trung bình và danh sách nhận xét. Dùng ở trang công ty (đánh giá của sinh viên,
 * công khai) và trang chi tiết ứng viên (đánh giá của các nhà tuyển dụng, chỉ nhà tuyển dụng và quản trị viên xem).
 */
export function ReviewsSection({ title, load, emptyText, direction }: {
  title: string; load: () => Promise<ReviewSummary>; emptyText: string; direction: Review['direction']
}) {
  const reviews = useApi(load, [])
  return (
    <section className="card p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">{title}</h2>
        {reviews.data && <RatingText average={reviews.data.average} count={reviews.data.count} />}
      </div>
      {reviews.data && <CriteriaAverages summary={reviews.data} direction={direction} />}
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

/** Điểm trung bình của hai tiêu chí, ví dụ "Đúng giờ 4.5 · Thái độ 4.8". Chưa có điểm tiêu chí thì không hiện. */
export function CriteriaAverages({ summary, direction }: { summary: ReviewSummary; direction: Review['direction'] }) {
  if (summary.criterion1 == null || summary.criterion2 == null) return null
  return (
    <p className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-sm text-slate-600">
      <span>{CRITERIA[direction][0]}: <b className="tabular-nums text-slate-900">{summary.criterion1.toFixed(1)}</b></span>
      <span>{CRITERIA[direction][1]}: <b className="tabular-nums text-slate-900">{summary.criterion2.toFixed(1)}</b></span>
    </p>
  )
}
