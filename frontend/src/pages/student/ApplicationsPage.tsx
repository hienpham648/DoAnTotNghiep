import { CheckCheck, Mail, MapPin, PartyPopper, Phone, UserRound } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import ChatButton from '../../components/ChatButton'
import { Avatar, Badge, EmptyState, ErrorBox, Loading, PageHeader } from '../../components/ui'
import { errorMessage } from '../../lib/api'
import { reviewApi, studentApi } from '../../lib/endpoints'
import { formatDate, formatSalary } from '../../lib/format'
import { applicationLabel } from '../../lib/labels'
import { useApi } from '../../lib/useApi'
import { usePaged } from '../../lib/usePaged'
import type { ApplicationStatus, MyApplication } from '../../types'

/** Được nhận: lời nhắc chú ý liên lạc, kèm cách liên hệ nhà tuyển dụng. */
function AcceptedBlock({ app }: { app: MyApplication }) {
  const c = app.contact
  return (
    <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-3 text-sm text-emerald-800">
      <p className="inline-flex items-center gap-1.5 font-semibold"><PartyPopper className="h-4 w-4" />Chúc mừng, bạn đã được nhận!</p>
      <p className="mt-1">
        Hãy chú ý <b>email</b>, <b>điện thoại</b> và <b>tin nhắn trên ViệcSV</b> để nhà tuyển dụng liên hệ trao đổi lịch làm việc.
        Bạn cũng có thể chủ động liên hệ:
      </p>
      {c && (
        <ul className="mt-2 grid gap-1 text-emerald-800 sm:grid-cols-2">
          {c.contactName && <li className="inline-flex items-center gap-1.5"><UserRound className="h-4 w-4 text-emerald-700" />{c.contactName}</li>}
          {c.phone && <li className="inline-flex items-center gap-1.5"><Phone className="h-4 w-4 text-emerald-700" /><a href={`tel:${c.phone}`} className="hover:underline">{c.phone}</a></li>}
          {c.email && <li className="inline-flex min-w-0 items-center gap-1.5"><Mail className="h-4 w-4 shrink-0 text-emerald-700" /><a href={`mailto:${c.email}`} className="truncate hover:underline">{c.email}</a></li>}
          {c.address && <li className="inline-flex items-start gap-1.5 sm:col-span-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />{c.address}</li>}
        </ul>
      )}
    </div>
  )
}

const REASONS = [
  'Tôi đã nhận được việc khác',
  'Lịch học thay đổi, không sắp xếp được thời gian',
  'Công việc không như tôi mong đợi',
  'Tôi nộp nhầm tin',
]
const OTHER = 'other'

/** Hộp xác nhận rút hồ sơ: bắt buộc chọn lý do, lý do được gửi cho nhà tuyển dụng. */
function WithdrawDialog({ app, onClose, onDone }: {
  app: MyApplication
  onClose: () => void
  onDone: (updated: MyApplication) => void
}) {
  const [choice, setChoice] = useState('')
  const [other, setOther] = useState('')
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const reason = choice === OTHER ? other.trim() : choice

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setSending(true)
    try {
      onDone(await studentApi.cancel(app.id, reason))
    } catch (err) {
      setError(errorMessage(err))
      setSending(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4"
      onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}
    >
      <form onSubmit={onSubmit} role="dialog" aria-modal="true" aria-labelledby="withdraw-title" className="card w-full max-w-lg space-y-4 p-6 shadow-xl">
        <div>
          <h2 id="withdraw-title" className="text-lg font-semibold">Rút hồ sơ ứng tuyển</h2>
          <p className="mt-1 text-sm text-slate-600">
            <b>{app.job.title}</b> · {app.job.companyName}
          </p>
        </div>
        <fieldset className="space-y-2">
          <legend className="label">Lý do rút hồ sơ <span className="text-red-500">*</span></legend>
          {[...REASONS, OTHER].map(r => (
            <label key={r} className="flex cursor-pointer items-start gap-2 text-sm text-slate-700">
              <input type="radio" name="withdraw-reason" className="mt-0.5" checked={choice === r} onChange={() => setChoice(r)} />
              {r === OTHER ? 'Lý do khác' : r}
            </label>
          ))}
          {choice === OTHER && (
            <input
              className="input"
              maxLength={200}
              autoFocus
              value={other}
              onChange={e => setOther(e.target.value)}
              placeholder="Ghi ngắn lý do của bạn"
            />
          )}
        </fieldset>
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Nhà tuyển dụng sẽ nhận được thông báo kèm lý do. Bạn vẫn ứng tuyển lại tin này được một lần,
          nhưng hồ sơ nộp lại thì không rút được nữa.
        </p>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="flex flex-col gap-2 sm:flex-row-reverse">
          <button className="btn btn-danger sm:flex-1" disabled={sending || !reason}>
            {sending ? 'Đang rút…' : 'Rút hồ sơ'}
          </button>
          <button type="button" className="btn btn-outline sm:flex-1" onClick={onClose}>Giữ hồ sơ</button>
        </div>
      </form>
    </div>
  )
}

/** Nút "Đã làm xong" của sinh viên cho một việc đã được nhận. Bấm rồi không rút lại; nhà tuyển dụng cũng phải bấm thì việc mới hoàn thành. */
function DoneButton({ appId, confirmed, onDone }: { appId: number; confirmed: boolean; onDone: () => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  if (confirmed) {
    return <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-600"><CheckCheck className="h-4 w-4" />Bạn đã xác nhận làm xong, chờ nhà tuyển dụng</span>
  }
  async function press() {
    if (!window.confirm('Xác nhận bạn đã làm xong việc này? Bấm rồi không rút lại được.')) return
    setError('')
    setBusy(true)
    try {
      await reviewApi.confirm('student', { applicationId: appId })
      onDone()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <button type="button" className="btn btn-outline btn-sm" disabled={busy} onClick={() => void press()}>
        <CheckCheck className="h-4 w-4" />{busy ? 'Đang gửi…' : 'Đã làm xong'}
      </button>
      {error && <span className="text-sm text-red-600">{error}</span>}
    </>
  )
}

type Tab = ApplicationStatus | 'completed' | 'all'

const TABS: { value: Tab; label: string }[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'pending', label: 'Đang chờ' },
  { value: 'accepted', label: 'Được nhận' },
  { value: 'completed', label: 'Đã hoàn thành' },
  { value: 'rejected', label: 'Không phù hợp' },
  { value: 'cancelled', label: 'Đã rút' },
]

/** Đơn thuộc mục nào: được nhận mà đã làm xong thì nằm ở "Đã hoàn thành", không còn ở "Được nhận". */
function inTab(a: MyApplication, tab: Tab) {
  if (tab === 'all') return true
  if (tab === 'completed') return a.status === 'accepted' && !!a.completedAt
  if (tab === 'accepted') return a.status === 'accepted' && !a.completedAt
  return a.status === tab
}

export default function ApplicationsPage() {
  const apps = useApi(() => studentApi.applications(), [], { live: true })
  // Việc nào mình đã bấm "Đã làm xong" rồi (lấy từ trang Đánh giá)
  const board = useApi(() => reviewApi.board('student'), [], { live: true })
  const confirmedIds = new Set((board.data?.pending ?? []).filter(e => e.confirmed).map(e => e.id))
  const [tab, setTab] = useState<Tab>('all')
  const [withdrawing, setWithdrawing] = useState<MyApplication | null>(null)

  const mine = apps.data ?? []
  const shown = mine.filter(a => inTab(a, tab))
  const paged = usePaged(shown, 10, tab)

  return (
    <>
      <PageHeader title="Việc đã ứng tuyển" description="Theo dõi trạng thái các hồ sơ bạn đã gửi." />

      <div className="mb-4 flex gap-1 overflow-x-auto overflow-y-hidden border-b border-slate-200">
        {TABS.map(t => {
          const count = mine.filter(a => inTab(a, t.value)).length
          return (
            <button
              key={t.value}
              type="button"
              onClick={() => setTab(t.value)}
              className={`-mb-px shrink-0 border-b-2 px-3 py-2 text-sm font-medium ${
                tab === t.value ? 'border-brand-600 text-brand-700' : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              {t.label} <span className="tabular-nums text-slate-400">({count})</span>
            </button>
          )
        })}
      </div>

      {apps.loading ? (
        <Loading />
      ) : apps.error ? (
        <ErrorBox message={apps.error} onRetry={apps.reload} />
      ) : shown.length === 0 ? (
        <EmptyState
          title="Chưa có hồ sơ nào"
          description="Tìm một công việc phù hợp với lịch học và ứng tuyển ngay."
          action={<Link to="/jobs" className="btn btn-primary">Tìm việc</Link>}
        />
      ) : (
        <ul className="space-y-3">
          {paged.shown.map(app => {
            const status = applicationLabel(app, 'student')
            return (
              <li key={app.id} className="card p-4 sm:p-5">
                <div className="flex gap-4">
                  <Avatar role="employer" userId={app.job.companyId} name={app.job.companyName} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <Link to={`/jobs/${app.job.id}`} className="font-semibold text-slate-900 hover:text-brand-700">{app.job.title}</Link>
                        <p className="text-sm text-slate-500">{app.job.companyName} · {formatSalary(app.job)}</p>
                      </div>
                      <Badge tone={status.tone}>{status.label}</Badge>
                    </div>
                    <p className="mt-2 text-xs text-slate-500">
                      Ứng tuyển ngày {formatDate(app.appliedAt)} · {app.cvFileName ? `CV đã gửi: ${app.cvFileName}` : 'Không gửi kèm CV'}
                      {app.viewedAt && app.status === 'pending' && ` · Nhà tuyển dụng đã xem ngày ${formatDate(app.viewedAt)}`}
                    </p>
                    {app.interviewInvitedAt && app.status === 'pending' && (
                      <p className="mt-3 inline-flex items-start gap-1.5 rounded-lg bg-sky-50 px-3 py-2 text-sm text-sky-800">
                        <Mail className="mt-0.5 h-4 w-4 shrink-0" />
                        Nhà tuyển dụng đã gửi lời mời phỏng vấn tới email của bạn ngày {formatDate(app.interviewInvitedAt)}.
                        Hãy kiểm tra hộp thư (cả mục Thư rác) và trả lời nhà tuyển dụng.
                      </p>
                    )}
                    {app.status === 'accepted' && !app.completedAt && <AcceptedBlock app={app} />}
                    {app.status === 'accepted' && app.completedAt && (
                      <p className="mt-3 rounded-lg bg-sky-50 px-3 py-2 text-sm text-sky-800">
                        Công việc đã hoàn thành ngày {formatDate(app.completedAt)}. Bạn vẫn nhắn tin được với nhà tuyển dụng, và xem đánh giá ở mục Đánh giá.
                      </p>
                    )}
                    {app.status === 'cancelled' && app.cancelledAt && (
                      <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">
                        Bạn đã rút hồ sơ ngày {formatDate(app.cancelledAt)}{app.cancelReason && <>. Lý do: {app.cancelReason}</>}
                      </p>
                    )}
                    {app.feedback && (
                      <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">
                        <span className="font-medium">Phản hồi: </span>{app.feedback}
                      </p>
                    )}
                    {app.status !== 'cancelled' && (
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <ChatButton applicationId={app.id} label="Nhắn tin với nhà tuyển dụng" />
                        {app.status === 'accepted' && !app.completedAt && (
                          <DoneButton appId={app.id} confirmed={confirmedIds.has(app.id)} onDone={() => { apps.reload(); board.reload() }} />
                        )}
                        {app.withdrawable && (
                          <button type="button" className="btn btn-outline btn-sm" onClick={() => setWithdrawing(app)}>
                            Rút hồ sơ
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}
      {paged.pager}
      {withdrawing && (
        <WithdrawDialog
          app={withdrawing}
          onClose={() => setWithdrawing(null)}
          onDone={updated => {
            apps.setData(list => list?.map(a => (a.id === updated.id ? updated : a)))
            setWithdrawing(null)
          }}
        />
      )}
    </>
  )
}
