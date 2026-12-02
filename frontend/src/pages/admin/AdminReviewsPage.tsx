import { ArrowRight, Flag } from 'lucide-react'
import { useState } from 'react'
import { EvidenceImages } from '../../components/ReportEvidence'
import { Stars } from '../../components/Stars'
import { EmptyState, ErrorBox, Loading, PageHeader } from '../../components/ui'
import { errorMessage } from '../../lib/api'
import { adminApi } from '../../lib/endpoints'
import { formatDate } from '../../lib/format'
import { useApi } from '../../lib/useApi'
import { usePaged } from '../../lib/usePaged'
import type { Review } from '../../types'

type State = 'pending' | 'removed' | 'kept'

const TABS: { state: State; label: string }[] = [
  { state: 'pending', label: 'Chờ xử lý' },
  { state: 'removed', label: 'Đã gỡ' },
  { state: 'kept', label: 'Giữ lại' },
]

function ReviewCard({ review, onDone }: { review: Review; onDone: () => void }) {
  // Hành động đang chờ xác nhận: gỡ đánh giá hoặc giữ lại
  const [action, setAction] = useState<'remove' | 'keep' | null>(null)
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const pending = review.reportState === 'pending'
  const toStudent = review.direction === 'to_student'

  async function confirm() {
    setError('')
    setBusy(true)
    try {
      if (action === 'remove') await adminApi.hideReview(review.id, note.trim() || undefined)
      else await adminApi.keepReview(review.id, note.trim() || undefined)
      onDone()
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <li className="card p-5">
      {/* Ai đánh giá ai, cho việc gì */}
      <p className="text-sm text-slate-700">
        <b className="text-slate-900">{review.authorName}</b>
        <span className="text-slate-400"> ({toStudent ? 'nhà tuyển dụng' : 'sinh viên'})</span>
        <ArrowRight className="mx-1.5 inline h-4 w-4 text-slate-400" />
        <b className="text-slate-900">{review.subjectName}</b>
        <span className="text-slate-400"> ({toStudent ? 'sinh viên' : 'nhà tuyển dụng'})</span>
      </p>
      <p className="mt-0.5 text-xs text-slate-500">{review.context}</p>

      <div className="mt-4 grid gap-5 md:grid-cols-2">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-xs font-medium text-slate-500">
            Đánh giá <span className="font-normal">· {formatDate(review.createdAt)}</span>
          </p>
          <div className="mt-1.5 border-l-2 border-amber-300 pl-3">
            <Stars value={review.rating} />
            {review.comment
              ? <p className="mt-1 text-sm whitespace-pre-line break-words text-slate-800">{review.comment}</p>
              : <p className="mt-1 text-sm text-slate-500">Không có nhận xét.</p>}
            <EvidenceImages reviewId={review.id} count={review.evidenceImages} kind="review" />
          </div>
        </div>
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-xs font-medium text-red-600">
            <Flag className="h-3.5 w-3.5" />Báo cáo của {review.subjectName}
            {review.reportedAt && <span className="font-normal text-slate-500">· {formatDate(review.reportedAt)}</span>}
          </p>
          <div className="mt-1.5 border-l-2 border-red-300 pl-3">
            <p className="text-sm whitespace-pre-line break-words text-slate-800">{review.reportReason}</p>
            <EvidenceImages reviewId={review.id} count={review.reportImages} />
          </div>
        </div>
      </div>

      {review.reportState === 'removed' && (
        <p className="mt-4 border-t border-slate-100 pt-3 text-sm text-slate-600">Đã gỡ đánh giá{review.hiddenReason && `. Lý do: ${review.hiddenReason}`}</p>
      )}
      {review.reportState === 'kept' && (
        <p className="mt-4 border-t border-slate-100 pt-3 text-sm text-slate-600">Đã xem xét và giữ lại{review.reportNote && `. Ghi chú: ${review.reportNote}`}</p>
      )}

      {pending && (
        <div className="mt-4 border-t border-slate-100 pt-4">
          {action ? (
            <div className="space-y-2">
              <label htmlFor={`note-${review.id}`} className="label">
                {action === 'remove'
                  ? 'Lý do gỡ (gửi cho người viết đánh giá, không bắt buộc)'
                  : 'Ghi chú cho người báo cáo (không bắt buộc)'}
              </label>
              <input
                id={`note-${review.id}`}
                className="input"
                maxLength={500}
                value={note}
                onChange={e => setNote(e.target.value)}
                placeholder={action === 'remove' ? 'Ví dụ: nội dung xúc phạm, không liên quan tới công việc' : 'Ví dụ: đánh giá phản ánh đúng quá trình làm việc'}
              />
              <div className="flex gap-2">
                <button type="button" className={`btn btn-sm ${action === 'remove' ? 'btn-danger' : 'btn-primary'}`} disabled={busy} onClick={() => void confirm()}>
                  {action === 'remove' ? 'Xác nhận gỡ' : 'Xác nhận giữ lại'}
                </button>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => { setAction(null); setNote('') }}>Hủy</button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn btn-danger btn-sm" onClick={() => setAction('remove')}>Gỡ đánh giá</button>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setAction('keep')}>Giữ lại</button>
            </div>
          )}
          {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
        </div>
      )}
    </li>
  )
}

/**
 * Quản trị viên xử lý các đánh giá bị người bị đánh giá báo cáo: gỡ (không hiển thị, không tính điểm) hoặc giữ lại.
 * Đánh giá không ai báo cáo thì không hiện ở đây.
 */
export default function AdminReviewsPage() {
  const [tab, setTab] = useState<State>('pending')
  const list = useApi<Review[]>(() => adminApi.reviews(tab), [tab], { live: true })
  const paged = usePaged(list.data, 10, tab)

  return (
    <>
      <PageHeader title="Đánh giá bị báo cáo" />
      <div className="mb-4 flex gap-1 overflow-x-auto overflow-y-hidden border-b border-slate-200">
        {TABS.map(t => (
          <button
            key={t.state}
            type="button"
            onClick={() => setTab(t.state)}
            className={`-mb-px shrink-0 border-b-2 px-3 py-2 text-sm font-medium ${
              tab === t.state ? 'border-brand-600 text-brand-700' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            {t.label}
            {tab === t.state && list.data && <span className="tabular-nums text-slate-400"> ({list.data.length})</span>}
          </button>
        ))}
      </div>
      {list.loading && !list.data ? (
        <Loading />
      ) : list.error ? (
        <ErrorBox message={list.error} onRetry={list.reload} />
      ) : list.data?.length ? (
        <ul className="space-y-3">
          {paged.shown.map(item => <ReviewCard key={item.id} review={item} onDone={list.reload} />)}
        </ul>
      ) : (
        <EmptyState title={tab === 'pending' ? 'Không có đánh giá nào đang bị báo cáo' : 'Không có đánh giá nào'} />
      )}
      {paged.pager}
    </>
  )
}
