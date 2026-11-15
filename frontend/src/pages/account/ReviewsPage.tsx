import { useState, type FormEvent, type ReactNode } from 'react'
import { EvidenceImages, EvidencePicker } from '../../components/ReportEvidence'
import { CRITERIA, ReviewItem, StarInput } from '../../components/Stars'
import { EmptyState, ErrorBox, Loading, PageHeader } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { errorMessage } from '../../lib/api'
import { reviewApi } from '../../lib/endpoints'
import { formatDate } from '../../lib/format'
import { useApi } from '../../lib/useApi'
import type { Review, ReviewEngagement } from '../../types'

/** Chấm từ chừng này sao trở xuống thì phải nêu lý do và kèm ảnh (khớp với review-service). */
const LOW_RATING = 2
const LOW_RATING_MIN_COMMENT = 30
/** Người bị đánh giá báo cáo được đánh giá từ chừng này sao trở xuống. */
const REPORT_MAX_RATING = 3

function workRef(item: ReviewEngagement) {
  return { applicationId: item.kind === 'application' ? item.id : null, pickId: item.kind === 'pick' ? item.id : null }
}

/**
 * Form đánh giá bên kia của một lần làm việc (nhà tuyển dụng đánh giá sinh viên, sinh viên đánh giá nhà tuyển dụng):
 * số sao chung, hai tiêu chí, nhận xét. Chấm 1-2 sao thì nhận xét tối thiểu 30 ký tự và phải kèm ảnh minh chứng.
 */
function ReviewForm({ item, employer, onDone, onCancel }: { item: ReviewEngagement; employer: boolean; onDone: () => void; onCancel: () => void }) {
  const [rating, setRating] = useState(0)
  const [c1, setC1] = useState(0)
  const [c2, setC2] = useState(0)
  const [comment, setComment] = useState('')
  const [images, setImages] = useState<File[]>([])
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const labels = CRITERIA[employer ? 'to_student' : 'to_employer']
  const low = rating > 0 && rating <= LOW_RATING

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (rating === 0) return setError('Vui lòng chọn số sao.')
    if (c1 === 0 || c2 === 0) return setError('Vui lòng chấm đủ các tiêu chí.')
    if (low && comment.trim().length < LOW_RATING_MIN_COMMENT) {
      return setError(`Chấm ${rating} sao thì vui lòng nêu rõ lý do (tối thiểu ${LOW_RATING_MIN_COMMENT} ký tự).`)
    }
    if (low && images.length === 0) return setError(`Chấm ${rating} sao thì vui lòng gửi kèm ảnh minh chứng.`)
    setError('')
    setSaving(true)
    try {
      await reviewApi.submit(employer ? 'employer' : 'student', {
        ...workRef(item), rating, criterion1: c1, criterion2: c2, comment: comment.trim() || null,
      }, low ? images : [])
      onDone()
    } catch (err) {
      setError(errorMessage(err))
      setSaving(false)
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-4 space-y-3 border-t border-slate-100 pt-4">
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
          {low ? `Nhận xét (bắt buộc khi chấm ${rating} sao, tối thiểu ${LOW_RATING_MIN_COMMENT} ký tự)` : 'Nhận xét (không bắt buộc)'}
        </label>
        <textarea
          id={`rv-${item.kind}-${item.id}`}
          className="input"
          rows={3}
          maxLength={1000}
          value={comment}
          onChange={e => setComment(e.target.value)}
          placeholder={low
            ? 'Kể cụ thể chuyện gì đã xảy ra, để đánh giá công bằng và có ích cho người khác.'
            : employer ? 'Ví dụ: đi làm đúng giờ, nhanh nhẹn, lịch sự với khách.' : 'Ví dụ: trả lương đúng hẹn, công việc đúng như mô tả, quản lý thân thiện.'}
        />
        {low && <p className="text-right text-xs text-slate-400">{comment.trim().length}/{LOW_RATING_MIN_COMMENT}</p>}
      </div>
      {low && (
        <div>
          <span className="label">Ảnh minh chứng (bắt buộc khi chấm {rating} sao)</span>
          <EvidencePicker
            files={images}
            onChange={setImages}
            note={`Tối đa 3 ảnh, ví dụ ảnh chụp tin nhắn, bảng chấm công. Chỉ ${employer ? 'sinh viên này' : 'nhà tuyển dụng này'} và quản trị viên xem được.`}
          />
        </div>
      )}
      <p className="text-xs text-slate-500">Đánh giá hiện ngay cho {employer ? 'sinh viên' : 'nhà tuyển dụng'}. Gửi rồi không sửa được.</p>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex gap-2">
        <button className="btn btn-primary btn-sm" disabled={saving}>{saving ? 'Đang gửi…' : 'Gửi đánh giá'}</button>
        <button type="button" className="btn btn-outline btn-sm" onClick={onCancel}>Hủy</button>
      </div>
    </form>
  )
}

/** Nhãn trạng thái nhỏ của một lần làm việc. */
function Chip({ tone, children }: { tone: 'green' | 'slate'; children: ReactNode }) {
  const cls = tone === 'green' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
  return <span className={`inline-flex px-2.5 py-0.5 text-xs font-medium ${cls}`}>{children}</span>
}

/**
 * Một lần làm việc chờ mình đánh giá. Cả hai bên bấm "Đã làm xong" (bên kia quá 7 ngày không bấm thì tự tính),
 * rồi có 7 ngày để đánh giá nhau. Đánh giá ẩn tới khi cả hai cùng viết, hoặc hết hạn.
 */
function PendingCard({ item, employer, onDone }: { item: ReviewEngagement; employer: boolean; onDone: () => void }) {
  const [writing, setWriting] = useState(false)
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

  let chip: ReactNode
  let hint = ''
  let action: ReactNode = null
  const partner = employer ? 'Sinh viên' : 'Nhà tuyển dụng'
  if (!item.ready && !item.confirmed) {
    // Mình chưa bấm. Bên kia đã bấm thì mình có hạn bấm theo
    chip = item.partnerConfirmed
      ? <Chip tone="green">{partner} đã xác nhận làm xong</Chip>
      : <Chip tone="slate">Đang làm việc</Chip>
    hint = item.partnerConfirmed && item.doneAt ? `Bấm trước ${formatDate(item.doneAt)}, quá hạn tự xác nhận` : ''
    action = <button type="button" className="btn btn-primary btn-sm" disabled={saving} onClick={() => void confirmDone()}>Đã làm xong</button>
  } else if (!item.ready) {
    chip = <Chip tone="slate">Chờ {partner.toLowerCase()} xác nhận</Chip>
    hint = item.doneAt ? `Mở đánh giá chậm nhất ngày ${formatDate(item.doneAt)}` : ''
  } else {
    chip = <Chip tone="green">Đánh giá trước {item.deadline ? formatDate(item.deadline) : ''}</Chip>
    if (item.partnerReviewed) hint = `${partner} đã đánh giá bạn, đánh giá sẽ hiện khi bạn đánh giá lại`
    if (!writing) {
      action = <button type="button" className="btn btn-primary btn-sm" onClick={() => setWriting(true)}>{employer ? 'Đánh giá sinh viên' : 'Đánh giá nhà tuyển dụng'}</button>
    }
  }

  return (
    <li className="card p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="font-semibold text-slate-900">{item.partnerName}</p>
          <p className="text-sm text-slate-500">{item.context} · nhận ngày {formatDate(item.since)}</p>
          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
            {chip}
            {hint && <span className="text-xs text-slate-500">{hint}</span>}
          </div>
        </div>
        {action}
      </div>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      {writing && <ReviewForm item={item} employer={employer} onDone={onDone} onCancel={() => setWriting(false)} />}
    </li>
  )
}

/** Người bị đánh giá phản hồi công khai dưới một đánh giá về mình, viết một lần, không sửa. */
function ReplyControl({ review, role, onDone }: { review: Review; role: 'student' | 'employer'; onDone: () => void }) {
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
      await reviewApi.reply(role, review.id, content.trim())
      onDone()
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  if (!open) {
    return (
      <button type="button" className="mt-2 mr-4 text-xs font-medium text-brand-700 hover:underline" onClick={() => setOpen(true)}>
        Phản hồi
      </button>
    )
  }
  return (
    <form onSubmit={onSubmit} className="mt-3 space-y-2">
      <label htmlFor={`reply-${review.id}`} className="label">Phản hồi của bạn (hiện ngay dưới đánh giá)</label>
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
 * Báo cáo đánh giá sai sự thật: chỉ với đánh giá từ 3 sao trở xuống. Người bị đánh giá gửi tường thuật và tối đa 3 ảnh
 * minh chứng, quản trị viên xem xét rồi gỡ hoặc giữ lại. Đã gửi thì hiện tình trạng.
 */
function ReportControl({ review, role, onDone }: { review: Review; role: 'student' | 'employer'; onDone: () => void }) {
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
  if (review.hidden || review.rating > REPORT_MAX_RATING) return null

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await reviewApi.report(role, review.id, reason.trim(), images)
      onDone()
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  if (!open) {
    return (
      <button type="button" className="mt-2 text-xs font-medium text-slate-500 hover:text-red-600 hover:underline" onClick={() => setOpen(true)}>
        Báo cáo sai sự thật
      </button>
    )
  }
  return (
    <form onSubmit={onSubmit} className="mt-3 space-y-2">
      <label htmlFor={`report-${review.id}`} className="label">Vì sao đánh giá này không đúng sự thật?</label>
      <textarea
        id={`report-${review.id}`}
        className="input"
        rows={4}
        required
        minLength={10}
        maxLength={1000}
        value={reason}
        onChange={e => setReason(e.target.value)}
        placeholder="Kể lại sự việc cụ thể: thời gian, công việc, điều gì trong đánh giá là sai. Đánh giá vẫn hiển thị cho tới khi quản trị viên quyết định."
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

/** Danh sách đánh giá người khác viết về mình, kèm phản hồi và báo cáo. */
function ReceivedReviews({ items, role, reload }: { items: Review[]; role: 'student' | 'employer'; reload: () => void }) {
  if (!items.length) {
    return (
      <EmptyState
        title="Chưa có đánh giá nào"
        description={role === 'student'
          ? 'Nhà tuyển dụng đánh giá bạn sau khi làm việc, đánh giá sẽ hiện ở đây.'
          : 'Sinh viên đánh giá bạn sau khi làm việc, đánh giá sẽ hiện ở đây.'}
      />
    )
  }
  return (
    <ul className="space-y-3">
      {items.map(r => (
        <ReviewItem key={r.id} review={r} card>
          {/* Hai thao tác tách xuống một hàng riêng, mở form nào thì form đó chiếm cả hàng */}
          <div className="mt-4 flex flex-wrap items-center gap-x-5 border-t border-slate-100 pt-1 empty:hidden [&>form]:w-full">
            <ReplyControl review={r} role={role} onDone={reload} />
            <ReportControl review={r} role={role} onDone={reload} />
          </div>
        </ReviewItem>
      ))}
    </ul>
  )
}

/**
 * Trang "Đánh giá", hai chiều, dùng chung cho sinh viên và nhà tuyển dụng: các lần làm việc chờ mình đánh giá,
 * các đánh giá mình đã viết, các đánh giá về mình (kèm phản hồi và báo cáo).
 */
export default function ReviewsPage() {
  const { user } = useAuth()
  const employer = user?.role === 'employer'
  const role = employer ? 'employer' : 'student'
  const board = useApi(() => reviewApi.board(role), [role])
  const [tab, setTab] = useState<'pending' | 'given' | 'received' | null>(null)

  if (board.loading && !board.data) return <Loading />
  if (board.error || !board.data) return <ErrorBox message={board.error} onRetry={board.reload} />
  const { received, pending, given } = board.data

  const current = tab ?? (pending.length ? 'pending' : received.items.length ? 'received' : given.length ? 'given' : 'pending')
  const tabs = [
    { value: 'pending' as const, label: 'Chờ đánh giá', count: pending.length },
    { value: 'given' as const, label: 'Bạn đã đánh giá', count: given.length },
    { value: 'received' as const, label: 'Đánh giá về bạn', count: received.items.length },
  ]

  return (
    <>
      <PageHeader title="Đánh giá" />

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
          title={employer ? 'Không có ứng viên nào đang chờ' : 'Chưa có việc nào chờ bạn đánh giá'}
          description={employer
            ? 'Ứng viên bạn tuyển dụng sẽ hiện ở đây để xác nhận làm xong và đánh giá.'
            : 'Sau khi được nhận và làm xong một công việc, bạn đánh giá nhà tuyển dụng ở đây.'}
        />
      ))}

      {current === 'given' && (given.length ? (
        <ul className="space-y-3">
          {given.map(r => (
            <ReviewItem key={r.id} review={r} showSubject card>
              {!r.published && (
                <p className="mt-2 text-xs text-slate-500">
                  Chưa hiện cho bên kia: hiện khi bên kia đánh giá lại{r.publishAt ? `, hoặc ngày ${formatDate(r.publishAt)}` : ''}
                </p>
              )}
            </ReviewItem>
          ))}
        </ul>
      ) : (
        <EmptyState title="Bạn chưa viết đánh giá nào" />
      ))}

      {current === 'received' && <ReceivedReviews items={received.items} role={role} reload={board.reload} />}
    </>
  )
}
