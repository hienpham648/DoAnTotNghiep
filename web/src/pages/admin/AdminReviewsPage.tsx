import { Flag, UserX } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { EvidenceImages } from '../../components/ReportEvidence'
import { Stars } from '../../components/Stars'
import { EmptyState, ErrorBox, Loading, PageHeader } from '../../components/ui'
import { errorMessage } from '../../lib/api'
import { adminApi } from '../../lib/endpoints'
import { formatDate } from '../../lib/format'
import { useApi } from '../../lib/useApi'
import { usePaged } from '../../lib/usePaged'
import type { Review, WorkDispute } from '../../types'

type State = 'pending' | 'removed' | 'kept'
type Tab = State | 'disputes' | 'resolved'

const TABS: { state: Tab; label: string }[] = [
  { state: 'pending', label: 'Chờ xử lý' },
  { state: 'removed', label: 'Đã gỡ' },
  { state: 'kept', label: 'Giữ lại' },
  { state: 'disputes', label: 'Tranh chấp "đã làm xong"' },
  { state: 'resolved', label: 'Tranh chấp đã xử lý' },
]

/**
 * Một tranh chấp: nhà tuyển dụng xác nhận sinh viên đã làm xong nhưng sinh viên cho biết chưa đi làm.
 * Quản trị viên xem lời giải thích, đánh giá nhà tuyển dụng đã viết (đang tạm giữ), rồi kết luận.
 */
function DisputeCard({ dispute, onDone }: { dispute: WorkDispute; onDone: () => void }) {
  const [action, setAction] = useState<'worked' | 'not_worked' | null>(null)
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const pending = dispute.result === null
  const review = dispute.employerReview

  async function confirm() {
    setError('')
    setBusy(true)
    try {
      await adminApi.resolveDispute(dispute.workId, action === 'worked', note.trim() || undefined)
      onDone()
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <li className={`card p-5 ${pending ? 'border-amber-300 ring-1 ring-amber-200' : ''}`}>
      <div className={`rounded-lg px-3 py-2 text-sm ${pending ? 'bg-amber-50 text-amber-800' : 'bg-slate-50 text-slate-700'}`}>
        <p className="flex items-center gap-1.5 font-semibold">
          <UserX className="h-4 w-4" />
          {dispute.studentName} cho biết chưa đi làm
          <span className="font-normal"> · {formatDate(dispute.disputedAt)}</span>
        </p>
        <p className="mt-1 whitespace-pre-line break-words">{dispute.disputeNote}</p>
      </div>
      <dl className="mt-3 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
        <div><dt className="inline text-slate-500">Nhà tuyển dụng: </dt><dd className="inline font-medium">{dispute.companyName}</dd></div>
        <div><dt className="inline text-slate-500">Công việc: </dt><dd className="inline">{dispute.context}</dd></div>
        <div><dt className="inline text-slate-500">Nhận hồ sơ: </dt><dd className="inline">{formatDate(dispute.since)}</dd></div>
        {dispute.employerDoneAt && (
          <div><dt className="inline text-slate-500">Xác nhận làm xong: </dt><dd className="inline">{formatDate(dispute.employerDoneAt)}</dd></div>
        )}
      </dl>
      {review ? (
        <div className="mt-3 rounded-lg bg-slate-50 px-3 py-2">
          <p className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            Đánh giá nhà tuyển dụng đã viết{pending && ' (đang tạm giữ)'}: <Stars value={review.rating} />
          </p>
          {review.comment && <p className="mt-1 text-sm whitespace-pre-line text-slate-800">{review.comment}</p>}
        </div>
      ) : (
        <p className="mt-3 text-sm text-slate-500">Nhà tuyển dụng chưa viết đánh giá cho lần làm việc này.</p>
      )}

      {!pending && (
        <p className="mt-3 text-sm text-slate-600">
          {dispute.result === 'worked' ? 'Kết luận: sinh viên có đi làm.' : 'Kết luận: sinh viên chưa đi làm, đánh giá của nhà tuyển dụng đã bị gỡ.'}
          {dispute.resolvedAt && ` (${formatDate(dispute.resolvedAt)})`}
          {dispute.adminNote && ` Ghi chú: ${dispute.adminNote}`}
        </p>
      )}

      {pending && (
        <div className="mt-4 border-t border-slate-100 pt-4">
          {action ? (
            <div className="space-y-2">
              <label htmlFor={`dnote-${dispute.workId}`} className="label">Ghi chú gửi cho hai bên (không bắt buộc)</label>
              <input
                id={`dnote-${dispute.workId}`}
                className="input"
                maxLength={500}
                value={note}
                onChange={e => setNote(e.target.value)}
                placeholder="Ví dụ: đã đối chiếu tin nhắn của hai bên"
              />
              <div className="flex gap-2">
                <button type="button" className={`btn btn-sm ${action === 'not_worked' ? 'btn-danger' : 'btn-primary'}`} disabled={busy} onClick={() => void confirm()}>
                  {action === 'worked' ? 'Xác nhận: sinh viên có đi làm' : 'Xác nhận: sinh viên chưa đi làm'}
                </button>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => { setAction(null); setNote('') }}>Hủy</button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn btn-danger btn-sm" onClick={() => setAction('not_worked')}>Sinh viên chưa đi làm (gỡ đánh giá)</button>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setAction('worked')}>Sinh viên có đi làm</button>
            </div>
          )}
          {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
        </div>
      )}
    </li>
  )
}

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
    <li className={`card p-5 ${pending ? 'border-red-300 ring-1 ring-red-200' : ''}`}>
      {/* Lý do báo cáo: phần quản trị viên cần đọc trước, tô đỏ khi còn chờ xử lý */}
      <div className={`rounded-lg px-3 py-2 text-sm ${pending ? 'bg-red-50 text-red-800' : 'bg-slate-50 text-slate-700'}`}>
        <p className="flex items-center gap-1.5 font-semibold">
          <Flag className="h-4 w-4" />
          {review.subjectName} ({toStudent ? 'sinh viên' : 'nhà tuyển dụng'}) báo cáo đánh giá này
          {review.reportedAt && <span className="font-normal"> · {formatDate(review.reportedAt)}</span>}
        </p>
        <p className="mt-1 whitespace-pre-line break-words">{review.reportReason}</p>
        <EvidenceImages reviewId={review.id} count={review.reportImages} />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1">
        <Stars value={review.rating} />
        <span className="text-sm text-slate-900">
          <b>{review.authorName}</b>
          {toStudent ? ' (nhà tuyển dụng) đánh giá sinh viên ' : ' (sinh viên) đánh giá nhà tuyển dụng '}
          <b>{review.subjectName}</b>
        </span>
        <span className="text-xs text-slate-500">{formatDate(review.createdAt)}</span>
      </div>
      <p className="mt-1 text-xs text-slate-500">{review.context}</p>
      {review.comment
        ? <p className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-sm whitespace-pre-line text-slate-800">{review.comment}</p>
        : <p className="mt-2 text-sm text-slate-500">Không có nhận xét.</p>}

      {review.reportState === 'removed' && (
        <p className="mt-2 text-sm text-slate-600">Đã gỡ đánh giá{review.hiddenReason && `. Lý do: ${review.hiddenReason}`}</p>
      )}
      {review.reportState === 'kept' && (
        <p className="mt-2 text-sm text-slate-600">Đã xem xét và giữ lại{review.reportNote && `. Ghi chú: ${review.reportNote}`}</p>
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
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setAction('keep')}>Giữ lại đánh giá</button>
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
  const [params] = useSearchParams()
  const [tab, setTab] = useState<Tab>(params.get('tab') === 'disputes' ? 'disputes' : 'pending')
  const isDispute = tab === 'disputes' || tab === 'resolved'
  const list = useApi<(Review | WorkDispute)[]>(
    () => (isDispute ? adminApi.disputes(tab === 'disputes' ? 'pending' : 'resolved') : adminApi.reviews(tab as State)),
    [tab],
  )
  const paged = usePaged(list.data, 10, tab)

  return (
    <>
      <PageHeader
        title="Đánh giá bị báo cáo, tranh chấp"
        description={'Đánh giá bị người bị đánh giá báo là không đúng: gỡ thì không còn hiển thị và không tính điểm, giữ lại thì như cũ. '
          + 'Tranh chấp "đã làm xong": nhà tuyển dụng xác nhận nhưng sinh viên nói chưa đi làm; đánh giá của nhà tuyển dụng tạm giữ tới khi bạn kết luận.'}
      />
      <div className="mb-4 flex gap-1 overflow-x-auto border-b border-slate-200">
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
          {paged.shown.map(item => ('workId' in item
            ? <DisputeCard key={`d-${item.workId}`} dispute={item} onDone={list.reload} />
            : <ReviewCard key={item.id} review={item} onDone={list.reload} />))}
        </ul>
      ) : (
        <EmptyState title={tab === 'pending' ? 'Không có đánh giá nào đang bị báo cáo'
          : tab === 'disputes' ? 'Không có tranh chấp nào đang chờ'
            : isDispute ? 'Chưa có tranh chấp nào' : 'Không có đánh giá nào'} />
      )}
      {paged.pager}
    </>
  )
}
