import { useState, type FormEvent, type ReactNode } from 'react'
import { EvidenceImages, EvidencePicker } from '../../components/ReportEvidence'
import { CRITERIA, CriteriaAverages, RatingText, ReviewItem, StarInput } from '../../components/Stars'
import { EmptyState, ErrorBox, Loading, PageHeader } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { errorMessage } from '../../lib/api'
import { reviewApi } from '../../lib/endpoints'
import { formatDate } from '../../lib/format'
import { useApi } from '../../lib/useApi'
import type { Review, ReviewEngagement } from '../../types'

/** Chấm từ chừng này sao trở xuống thì phải nêu lý do (khớp với review-service). */
const LOW_RATING = 2
const LOW_RATING_MIN_COMMENT = 30

function workRef(item: ReviewEngagement) {
  return { applicationId: item.kind === 'application' ? item.id : null, pickId: item.kind === 'pick' ? item.id : null }
}

/** Form viết đánh giá: số sao chung, hai tiêu chí riêng, nhận xét (bắt buộc khi chấm 1–2 sao). */
function ReviewForm({ item, employer, onDone, onCancel }: {
  item: ReviewEngagement; employer: boolean; onDone: () => void; onCancel: () => void
}) {
  const [rating, setRating] = useState(0)
  const [c1, setC1] = useState(0)
  const [c2, setC2] = useState(0)
  const [comment, setComment] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const labels = CRITERIA[employer ? 'to_student' : 'to_employer']
  const needReason = rating > 0 && rating <= LOW_RATING

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (rating === 0) return setError('Vui lòng chọn số sao.')
    if (c1 === 0 || c2 === 0) return setError('Vui lòng chấm đủ các tiêu chí.')
    if (needReason && comment.trim().length < LOW_RATING_MIN_COMMENT) {
      return setError(`Chấm ${rating} sao thì vui lòng nêu rõ lý do (tối thiểu ${LOW_RATING_MIN_COMMENT} ký tự).`)
    }
    setError('')
    setSaving(true)
    try {
      await reviewApi.submit(employer ? 'employer' : 'student', {
        ...workRef(item), rating, criterion1: c1, criterion2: c2, comment: comment.trim() || null,
      })
      onDone()
    } catch (err) {
      setError(errorMessage(err))
      setSaving(false)
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-4 space-y-3 border-t border-slate-100 pt-4">
      <p className="text-sm text-slate-600">
        Đánh giá chỉ hiện khi hai bên cùng đánh giá xong{item.deadline && `, hoặc sau ngày ${formatDate(item.deadline)}`},
        nên bên kia không đọc được đánh giá của bạn trước khi tự viết. Gửi rồi không sửa được.
      </p>
      <div>
        <span className="label">Đánh giá chung</span>
        <StarInput value={rating} onChange={setRating} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <span className="label">{labels[0]}</span>
          <StarInput value={c1} onChange={setC1} label={labels[0]} small />
        </div>
        <div>
          <span className="label">{labels[1]}</span>
          <StarInput value={c2} onChange={setC2} label={labels[1]} small />
        </div>
      </div>
      <div>
        <label htmlFor={`rv-${item.kind}-${item.id}`} className="label">
          {needReason ? `Nhận xét (bắt buộc khi chấm ${rating} sao, tối thiểu ${LOW_RATING_MIN_COMMENT} ký tự)` : 'Nhận xét (không bắt buộc)'}
        </label>
        <textarea
          id={`rv-${item.kind}-${item.id}`}
          className="input"
          rows={3}
          maxLength={1000}
          value={comment}
          onChange={e => setComment(e.target.value)}
          placeholder={needReason
            ? 'Kể cụ thể chuyện gì đã xảy ra, để đánh giá công bằng và có ích cho người khác.'
            : employer
              ? 'Ví dụ: đi làm đúng giờ, nhanh nhẹn, lịch sự với khách.'
              : 'Ví dụ: trả lương đúng hẹn, công việc đúng như mô tả trong tin.'}
        />
        {needReason && <p className="text-right text-xs text-slate-400">{comment.trim().length}/{LOW_RATING_MIN_COMMENT}</p>}
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex gap-2">
        <button className="btn btn-primary btn-sm" disabled={saving}>{saving ? 'Đang gửi…' : 'Gửi đánh giá'}</button>
        <button type="button" className="btn btn-outline btn-sm" onClick={onCancel}>Hủy</button>
      </div>
    </form>
  )
}

/** Sinh viên cho biết chưa đi làm dù nhà tuyển dụng đã xác nhận làm xong. */
function DisputeForm({ item, onDone, onCancel }: { item: ReviewEngagement; onDone: () => void; onCancel: () => void }) {
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await reviewApi.dispute({ ...workRef(item), note: note.trim() })
      onDone()
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-4 space-y-2 border-t border-slate-100 pt-4">
      <label htmlFor={`dp-${item.kind}-${item.id}`} className="label">Vì sao bạn chưa đi làm việc này?</label>
      <textarea
        id={`dp-${item.kind}-${item.id}`}
        className="input"
        rows={3}
        required
        minLength={10}
        maxLength={500}
        value={note}
        onChange={e => setNote(e.target.value)}
        placeholder="Ví dụ: nhà tuyển dụng nhận hồ sơ nhưng sau đó báo hủy, tôi chưa làm buổi nào."
      />
      <p className="text-xs text-slate-500">
        Quản trị viên sẽ xem xét. Trong lúc đó đánh giá của nhà tuyển dụng (nếu có) chưa hiển thị; nếu đúng là bạn chưa đi làm,
        đánh giá đó bị gỡ.
      </p>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex gap-2">
        <button className="btn btn-danger btn-sm" disabled={busy}>{busy ? 'Đang gửi…' : 'Gửi cho quản trị viên'}</button>
        <button type="button" className="btn btn-outline btn-sm" onClick={onCancel}>Hủy</button>
      </div>
    </form>
  )
}

/** Nhãn trạng thái nhỏ của một lần làm việc. */
function Chip({ tone, children }: { tone: 'green' | 'amber' | 'slate'; children: ReactNode }) {
  const cls = tone === 'green' ? 'bg-emerald-50 text-emerald-700' : tone === 'amber' ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-600'
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${cls}`}>{children}</span>
}

/**
 * Một lần làm việc chưa đánh giá, gọn trên một khối: tên, việc, một nhãn trạng thái kèm gợi ý ngắn, nút thao tác.
 * Tùy tình trạng: xác nhận đã làm xong (nhà tuyển dụng, hoặc sinh viên sau 14 ngày), sinh viên trả lời
 * "có đi làm không", chờ quản trị viên xem tranh chấp, hoặc viết đánh giá.
 */
function PendingCard({ item, employer, onDone }: { item: ReviewEngagement; employer: boolean; onDone: () => void }) {
  const [mode, setMode] = useState<'review' | 'dispute' | null>(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function confirmDone() {
    setError('')
    setSaving(true)
    try {
      await reviewApi.confirm(employer ? 'employer' : 'student', workRef(item))
      onDone()
    } catch (err) {
      setError(errorMessage(err))
      setSaving(false)
    }
  }

  const partner = item.partnerName
  let chip: ReactNode
  const hints: string[] = []
  let actions: ReactNode = null
  const primary = (label: string, onClick: () => void) => (
    <button type="button" className="btn btn-primary btn-sm" disabled={saving} onClick={onClick}>{label}</button>
  )

  if (item.disputeState === 'pending') {
    chip = <Chip tone="amber">Chờ quản trị viên xem xét</Chip>
    hints.push(employer ? `Sinh viên báo chưa đi làm${item.disputeNote ? `: “${item.disputeNote}”` : ''}` : 'Bạn đã báo chưa đi làm việc này')
  } else if (!item.doneBy) {
    if (employer) {
      chip = <Chip tone="slate">Chưa xác nhận làm xong</Chip>
      if (item.selfConfirmFrom && new Date(item.selfConfirmFrom) <= new Date()) hints.push('Đã quá 14 ngày, sinh viên tự xác nhận được')
      actions = primary('Xác nhận đã làm xong', () => void confirmDone())
    } else if (item.canSelfConfirm) {
      chip = <Chip tone="slate">Nhà tuyển dụng chưa xác nhận</Chip>
      hints.push('Đã quá 14 ngày, bạn tự xác nhận được')
      actions = primary('Tôi đã làm xong', () => void confirmDone())
    } else {
      chip = <Chip tone="slate">Chờ nhà tuyển dụng xác nhận làm xong</Chip>
      if (item.selfConfirmFrom) hints.push(`Tự xác nhận được từ ${formatDate(item.selfConfirmFrom)}`)
    }
  } else {
    chip = <Chip tone="green">Đánh giá trước {item.deadline ? formatDate(item.deadline) : ''}</Chip>
    if (item.partnerReviewed) hints.push(`${employer ? 'Sinh viên' : 'Nhà tuyển dụng'} đã đánh giá bạn`)
    if (item.doneBy === 'student') hints.push(employer ? 'Sinh viên tự xác nhận làm xong' : 'Bạn đã tự xác nhận làm xong')
    if (item.disputeState === 'worked') hints.push('Quản trị viên xác định có đi làm')
    if (!mode) {
      actions = !employer && item.canDispute ? (
        // Nhà tuyển dụng đã xác nhận: hỏi sinh viên có đúng là đã đi làm không
        <div className="flex flex-col items-start gap-1.5 sm:items-end">
          <span className="text-xs text-slate-500">Bạn có đi làm việc này không?</span>
          <div className="flex gap-2">
            {primary('Có, đánh giá', () => setMode('review'))}
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setMode('dispute')}>Tôi chưa đi làm</button>
          </div>
        </div>
      ) : primary(employer ? 'Đánh giá sinh viên' : 'Đánh giá nhà tuyển dụng', () => setMode('review'))
    }
  }

  return (
    <li className="card p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="font-semibold text-slate-900">{partner}</p>
          <p className="text-sm text-slate-500">{item.context} · {employer ? 'nhận' : 'được nhận'} ngày {formatDate(item.since)}</p>
          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
            {chip}
            {hints.length > 0 && <span className="text-xs text-slate-500">{hints.join(' · ')}</span>}
          </div>
        </div>
        {actions}
      </div>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      {mode === 'review' && <ReviewForm item={item} employer={employer} onDone={onDone} onCancel={() => setMode(null)} />}
      {mode === 'dispute' && <DisputeForm item={item} onDone={onDone} onCancel={() => setMode(null)} />}
    </li>
  )
}

/** Phản hồi công khai dưới một đánh giá về mình (giống Glassdoor), viết một lần, không sửa. */
function ReplyControl({ review, employer, onDone }: { review: Review; employer: boolean; onDone: () => void }) {
  const [open, setOpen] = useState(false)
  const [content, setContent] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  if (review.reply || review.hidden) return null

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await reviewApi.reply(employer ? 'employer' : 'student', review.id, content.trim())
      onDone()
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  if (!open) {
    return (
      <button type="button" className="mt-2 mr-4 text-xs font-medium text-brand-700 hover:underline" onClick={() => setOpen(true)}>
        Phản hồi công khai
      </button>
    )
  }
  return (
    <form onSubmit={onSubmit} className="mt-3 space-y-2">
      <label htmlFor={`reply-${review.id}`} className="label">Phản hồi của bạn (hiện ngay dưới đánh giá, ai xem đánh giá cũng thấy)</label>
      <textarea
        id={`reply-${review.id}`}
        className="input"
        rows={3}
        required
        minLength={5}
        maxLength={500}
        value={content}
        onChange={e => setContent(e.target.value)}
        placeholder="Trình bày lịch sự, đúng sự việc. Mỗi đánh giá chỉ phản hồi một lần và không sửa được."
      />
      <p className="text-right text-xs text-slate-400">{content.length}/500</p>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex gap-2">
        <button className="btn btn-primary btn-sm" disabled={busy}>{busy ? 'Đang gửi…' : 'Gửi phản hồi'}</button>
        <button type="button" className="btn btn-outline btn-sm" onClick={() => setOpen(false)}>Hủy</button>
      </div>
    </form>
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
        placeholder="Dùng khi đánh giá bịa đặt hoặc lăng mạ. Kể lại sự việc cụ thể (thời gian, công việc, điều gì trong đánh giá là sai) để quản trị viên xem xét. Đánh giá vẫn hiển thị cho tới khi quản trị viên quyết định."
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

/** Tình trạng một đánh giá mình đã viết: tạm giữ, chờ bên kia, hoặc đã công bố. */
function GivenStatus({ review }: { review: Review }) {
  if (review.hidden) return null
  if (review.held) {
    return <p className="mt-1 text-xs text-amber-700">Tạm chưa hiển thị: sinh viên cho biết chưa đi làm, quản trị viên đang xem xét.</p>
  }
  if (!review.published) {
    return (
      <p className="mt-1 text-xs text-slate-500">
        Chưa công bố: hiện khi bên kia đánh giá lại{review.publishAt && `, hoặc ngày ${formatDate(review.publishAt)}`}.
      </p>
    )
  }
  return null
}

/**
 * Trang "Đánh giá", dùng chung cho sinh viên và nhà tuyển dụng, chia ba tab: các lần làm việc đang chờ xác nhận /
 * đánh giá, đánh giá nhận được (kèm điểm trung bình, phản hồi, báo cáo), và các đánh giá mình đã viết.
 */
export default function ReviewsPage() {
  const { user } = useAuth()
  const employer = user?.role === 'employer'
  const board = useApi(() => reviewApi.board(employer ? 'employer' : 'student'), [employer])
  const [tab, setTab] = useState<'pending' | 'received' | 'given' | null>(null)

  if (board.loading && !board.data) return <Loading />
  if (board.error || !board.data) return <ErrorBox message={board.error} onRetry={board.reload} />
  const { received, pending, given } = board.data
  // Mặc định mở tab còn việc phải làm; không còn gì chờ thì mở đánh giá nhận được
  const current = tab ?? (pending.length ? 'pending' : 'received')
  const tabs = [
    { value: 'pending' as const, label: 'Chờ đánh giá', count: pending.length },
    { value: 'received' as const, label: employer ? 'Đánh giá về doanh nghiệp' : 'Đánh giá về bạn', count: received.count },
    { value: 'given' as const, label: 'Bạn đã đánh giá', count: given.length },
  ]

  return (
    <>
      <PageHeader
        title="Đánh giá"
        description="Hai bên đánh giá nhau sau khi làm xong. Đánh giá chỉ hiện khi cả hai cùng gửi, hoặc sau 14 ngày."
      />

      <div className="mb-4 flex gap-1 overflow-x-auto border-b border-slate-200">
        {tabs.map(t => (
          <button key={t.value} type="button" onClick={() => setTab(t.value)}
            className={`-mb-px shrink-0 border-b-2 px-3 py-2 text-sm font-medium ${
              current === t.value ? 'border-brand-600 text-brand-700' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>
            {t.label} <span className="tabular-nums text-slate-400">({t.count})</span>
          </button>
        ))}
      </div>

      {current === 'pending' && (pending.length ? (
        <ul className="space-y-3">
          {pending.map(p => <PendingCard key={`${p.kind}-${p.id}`} item={p} employer={employer} onDone={board.reload} />)}
        </ul>
      ) : (
        <EmptyState
          title="Không có công việc nào đang chờ"
          description={employer ? 'Ứng viên bạn tuyển dụng sẽ hiện ở đây để xác nhận làm xong và đánh giá.' : 'Nơi bạn được nhận vào làm sẽ hiện ở đây.'}
        />
      ))}

      {current === 'received' && (
        <>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <RatingText average={received.average} count={received.count} />
            <CriteriaAverages summary={received} direction={employer ? 'to_employer' : 'to_student'} />
          </div>
          {received.items.length ? (
            <ul className="card divide-y divide-slate-100 px-5">
              {received.items.map(r => (
                <ReviewItem key={r.id} review={r}>
                  <ReplyControl review={r} employer={employer} onDone={board.reload} />
                  <ReportControl review={r} employer={employer} onDone={board.reload} />
                </ReviewItem>
              ))}
            </ul>
          ) : (
            <EmptyState title="Chưa có đánh giá nào" />
          )}
          <p className="mt-2 text-xs text-slate-500">
            {employer ? 'Hiện công khai trên trang doanh nghiệp, không kèm tên sinh viên.' : 'Nhà tuyển dụng xem được khi bạn ứng tuyển.'}
            {' '}Điểm trung bình tính khi có từ 3 đánh giá.
          </p>
        </>
      )}

      {current === 'given' && (given.length ? (
        <ul className="card divide-y divide-slate-100 px-5">
          {given.map(r => (
            <ReviewItem key={r.id} review={r} showSubject>
              <GivenStatus review={r} />
            </ReviewItem>
          ))}
        </ul>
      ) : (
        <EmptyState title="Bạn chưa viết đánh giá nào" />
      ))}
    </>
  )
}
