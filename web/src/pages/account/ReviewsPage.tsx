import { useState, type FormEvent } from 'react'
import { EvidenceImages, EvidencePicker } from '../../components/ReportEvidence'
import { RatingText, ReviewItem, StarInput } from '../../components/Stars'
import { EmptyState, ErrorBox, Loading, PageHeader } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { errorMessage } from '../../lib/api'
import { reviewApi } from '../../lib/endpoints'
import { formatDate } from '../../lib/format'
import { useApi } from '../../lib/useApi'
import type { Review, ReviewEngagement } from '../../types'

/**
 * Một lần làm việc chưa đánh giá: nút xác nhận đã làm xong (chỉ nhà tuyển dụng), và sau khi đã xác nhận thì
 * có form chọn số sao và viết nhận xét.
 */
function PendingCard({ item, employer, onDone }: { item: ReviewEngagement; employer: boolean; onDone: () => void }) {
  const [open, setOpen] = useState(false)
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function confirmDone() {
    setError('')
    setSaving(true)
    try {
      await reviewApi.confirm({
        applicationId: item.kind === 'application' ? item.id : null,
        pickId: item.kind === 'pick' ? item.id : null,
      })
      onDone()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (rating === 0) return setError('Vui lòng chọn số sao.')
    setError('')
    setSaving(true)
    try {
      await reviewApi.submit(employer ? 'employer' : 'student', {
        applicationId: item.kind === 'application' ? item.id : null,
        pickId: item.kind === 'pick' ? item.id : null,
        rating,
        comment: comment.trim() || null,
      })
      onDone()
    } catch (err) {
      setError(errorMessage(err))
      setSaving(false)
    }
  }

  return (
    <li className="card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-semibold text-slate-900">{item.partnerName}</p>
          <p className="text-sm text-slate-500">{item.context}</p>
          <p className="text-xs text-slate-500">{employer ? 'Nhận' : 'Được nhận'} ngày {formatDate(item.since)}</p>
        </div>
        {item.ready && !open && (
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setOpen(true)}>
            {employer ? 'Đánh giá sinh viên' : 'Đánh giá nhà tuyển dụng'}
          </button>
        )}
        {employer && !item.ready && (
          <button type="button" className="btn btn-primary btn-sm" disabled={saving} onClick={() => void confirmDone()}>
            Xác nhận đã làm xong
          </button>
        )}
      </div>

      {/* Nhà tuyển dụng xác nhận đã làm xong thì hai bên mới đánh giá được */}
      {!item.ready && (
        <p className="mt-3 text-sm text-slate-600">
          {employer
            ? 'Khi sinh viên làm xong, bấm "Xác nhận đã làm xong" để hai bên đánh giá nhau được.'
            : `Bạn đánh giá được sau khi ${item.partnerName} xác nhận bạn đã làm xong công việc.`}
        </p>
      )}
      {!open && error && <p className="mt-2 text-sm text-red-600">{error}</p>}

      {open && (
        <form onSubmit={onSubmit} className="mt-4 space-y-3 border-t border-slate-100 pt-4">
          <p className="text-sm text-slate-600">Đánh giá gửi rồi không sửa được.</p>
          <div>
            <span className="label">Số sao</span>
            <StarInput value={rating} onChange={setRating} />
          </div>
          <div>
            <label htmlFor={`rv-${item.kind}-${item.id}`} className="label">Nhận xét (không bắt buộc)</label>
            <textarea
              id={`rv-${item.kind}-${item.id}`}
              className="input"
              rows={3}
              maxLength={1000}
              value={comment}
              onChange={e => setComment(e.target.value)}
              placeholder={employer
                ? 'Ví dụ: đi làm đúng giờ, nhanh nhẹn, lịch sự với khách.'
                : 'Ví dụ: trả lương đúng hẹn, công việc đúng như mô tả trong tin.'}
            />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <div className="flex gap-2">
            <button className="btn btn-primary btn-sm" disabled={saving}>{saving ? 'Đang gửi…' : 'Gửi đánh giá'}</button>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setOpen(false)}>Hủy</button>
          </div>
        </form>
      )}
    </li>
  )
}

/**
 * Phần báo cáo dưới một đánh giá mình nhận được: nút "Báo cáo đánh giá này" kèm ô nhập lý do,
 * hoặc tình trạng báo cáo nếu đã gửi (chờ xem xét / quản trị viên giữ lại).
 */
function ReportControl({ review, employer, onDone }: { review: Review; employer: boolean; onDone: () => void }) {
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [images, setImages] = useState<File[]>([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (review.reportState === 'pending') {
    return (
      <div className="mt-2 text-xs text-amber-700">
        <p>Bạn đã báo cáo đánh giá này. Quản trị viên đang xem xét.</p>
        <EvidenceImages reviewId={review.id} count={review.reportImages} />
      </div>
    )
  }
  if (review.reportState === 'kept') {
    return (
      <p className="mt-2 text-xs text-slate-500">
        Quản trị viên đã xem báo cáo của bạn và giữ lại đánh giá này{review.reportNote && `. Ghi chú: ${review.reportNote}`}
      </p>
    )
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await reviewApi.report(employer ? 'employer' : 'student', review.id, reason.trim(), images)
      onDone()
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  if (!open) {
    return (
      <button type="button" className="mt-2 text-xs font-medium text-slate-500 hover:text-red-600 hover:underline" onClick={() => setOpen(true)}>
        Báo cáo đánh giá này
      </button>
    )
  }
  return (
    <form onSubmit={onSubmit} className="mt-3 space-y-2">
      <label htmlFor={`report-${review.id}`} className="label">Tường thuật: vì sao đánh giá này không đúng?</label>
      <textarea
        id={`report-${review.id}`}
        className="input"
        rows={4}
        required
        minLength={10}
        maxLength={1000}
        value={reason}
        onChange={e => setReason(e.target.value)}
        placeholder="Kể lại sự việc cụ thể (thời gian, công việc, điều gì trong đánh giá là sai) để quản trị viên xem xét. Đánh giá vẫn hiển thị cho tới khi quản trị viên quyết định."
      />
      <p className="text-right text-xs text-slate-400">{reason.length}/1000</p>
      <EvidencePicker files={images} onChange={setImages} />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex gap-2">
        <button className="btn btn-danger btn-sm" disabled={busy}>{busy ? 'Đang gửi…' : 'Gửi báo cáo'}</button>
        <button type="button" className="btn btn-outline btn-sm" onClick={() => setOpen(false)}>Hủy</button>
      </div>
    </form>
  )
}

/**
 * Trang "Đánh giá", dùng chung cho sinh viên và nhà tuyển dụng: đánh giá nhận được (kèm điểm trung bình),
 * các lần làm việc đang chờ mình đánh giá, và các đánh giá mình đã viết.
 */
export default function ReviewsPage() {
  const { user } = useAuth()
  const employer = user?.role === 'employer'
  const board = useApi(() => reviewApi.board(employer ? 'employer' : 'student'), [employer])

  if (board.loading && !board.data) return <Loading />
  if (board.error || !board.data) return <ErrorBox message={board.error} onRetry={board.reload} />
  const { received, pending, given } = board.data

  return (
    <>
      <PageHeader
        title="Đánh giá"
        description={employer
          ? 'Xác nhận sinh viên đã làm xong rồi đánh giá họ. Xem sinh viên đánh giá doanh nghiệp của bạn ở bên dưới.'
          : 'Đánh giá nơi bạn đã làm sau khi nhà tuyển dụng xác nhận bạn làm xong. Xem nhà tuyển dụng đánh giá bạn ở bên dưới.'}
      />

      <section>
        <h2 className="mb-3 text-lg font-semibold">Công việc chờ xác nhận và đánh giá <span className="text-slate-400">({pending.length})</span></h2>
        {pending.length ? (
          <ul className="space-y-3">
            {pending.map(p => <PendingCard key={`${p.kind}-${p.id}`} item={p} employer={employer} onDone={board.reload} />)}
          </ul>
        ) : (
          <EmptyState
            title="Không có công việc nào đang chờ"
            description={employer
              ? 'Ứng viên bạn nhận hoặc chốt sẽ hiện ở đây để bạn xác nhận làm xong và đánh giá.'
              : 'Nơi bạn được nhận vào làm sẽ hiện ở đây.'}
          />
        )}
      </section>

      <section className="mt-8">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">{employer ? 'Sinh viên đánh giá doanh nghiệp' : 'Nhà tuyển dụng đánh giá bạn'}</h2>
          <RatingText average={received.average} count={received.count} />
        </div>
        {received.items.length ? (
          <ul className="card divide-y divide-slate-100 px-5">
            {received.items.map(r => (
              <ReviewItem key={r.id} review={r}>
                <ReportControl review={r} employer={employer} onDone={board.reload} />
              </ReviewItem>
            ))}
          </ul>
        ) : (
          <EmptyState title="Chưa có đánh giá nào" />
        )}
        <p className="mt-2 text-xs text-slate-500">
          {employer
            ? 'Các đánh giá này hiện công khai trên trang doanh nghiệp, không kèm tên sinh viên.'
            : 'Nhà tuyển dụng khác xem được các đánh giá này khi bạn ứng tuyển.'}
          {' '}Thấy đánh giá không đúng, bấm "Báo cáo đánh giá này" để quản trị viên xem xét.
        </p>
      </section>

      {given.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 text-lg font-semibold">Bạn đã đánh giá <span className="text-slate-400">({given.length})</span></h2>
          <ul className="card divide-y divide-slate-100 px-5">
            {given.map(r => <ReviewItem key={r.id} review={r} showSubject />)}
          </ul>
        </section>
      )}
    </>
  )
}
