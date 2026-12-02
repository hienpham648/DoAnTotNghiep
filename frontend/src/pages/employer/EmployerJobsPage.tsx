import { CalendarDays, MapPin, MoreHorizontal, Pencil, Plus, Users, XCircle } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import ConfirmDialog from '../../components/ConfirmDialog'
import { TierTag } from '../../components/JobCard'
import PaymentDialog from '../../components/PaymentDialog'
import { Badge, EmptyState, ErrorBox, Loading, Notice, PageHeader } from '../../components/ui'
import { errorMessage } from '../../lib/api'
import { employerApi } from '../../lib/endpoints'
import { daysLeft, formatDate, formatMoney, formatSalary } from '../../lib/format'
import { JOB_STATUS } from '../../lib/labels'
import { useApi } from '../../lib/useApi'
import { usePaged } from '../../lib/usePaged'
import type { Job, MyJob } from '../../types'

/**
 * Trạng thái hiển thị: tin đã duyệt nhưng quá hạn nộp thì tính là hết hạn, còn hạn mà đã nhận đủ người thì tính là
 * đã đủ người (sinh viên không còn thấy tin). Trong database cả hai vẫn là approved.
 */
type View = Job['status'] | 'expired' | 'filled'

function viewOf({ job, accepted }: MyJob): View {
  if (job.status !== 'approved') return job.status
  if (daysLeft(job.deadline) < 0) return 'expired'
  return accepted >= job.slots ? 'filled' : 'approved'
}

const TABS: { value: View | 'all'; label: string }[] = [
  { value: 'approved', label: 'Đang tuyển' },
  { value: 'pending', label: 'Chờ duyệt' },
  { value: 'awaiting_payment', label: 'Chờ thanh toán' },
  { value: 'filled', label: 'Đã đủ người' },
  { value: 'expired', label: 'Hết hạn' },
  { value: 'closed', label: 'Đã đóng' },
  { value: 'rejected', label: 'Bị từ chối' },
  { value: 'all', label: 'Tất cả' },
]

/** Hạn nộp kèm số ngày còn lại; còn từ 3 ngày thì tô đỏ. */
function Deadline({ job, view }: { job: Job; view: View }) {
  const left = daysLeft(job.deadline)
  const urgent = view === 'approved' && left <= 3
  return (
    <span className={`inline-flex items-center gap-1 ${urgent ? 'font-medium text-red-600' : ''}`}>
      <CalendarDays className="h-3.5 w-3.5" />
      {formatDate(job.deadline)}
      {view === 'approved' && <span>· {left === 0 ? 'hết hạn hôm nay' : `còn ${left} ngày`}</span>}
    </span>
  )
}

/** Menu ⋯ của một tin: sửa, đóng tin (hỏi lại trước khi đóng). Bấm ra ngoài hoặc nhấn Esc thì đóng menu. */
function RowMenu({ job, onClose }: { job: Job; onClose: () => void }) {
  const [open, setOpen] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const onDoc = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  // Tin đã thanh toán (đang tuyển, hết hạn) hoặc đã đóng thì không sửa được nữa
  const canEdit = job.status === 'pending' || job.status === 'rejected' || job.status === 'awaiting_payment'
  const canClose = job.status === 'approved' || job.status === 'awaiting_payment'
  // Không có thao tác nào: giữ chỗ bằng nút ⋯ để nút "Ứng viên" thẳng hàng với các dòng khác
  if (!canEdit && !canClose) return <span className="hidden w-[34px] sm:block" aria-hidden="true" />

  const closeLabel = job.status === 'awaiting_payment' ? 'Hủy tin' : 'Đóng tin'

  return (
    <div ref={ref} className="relative">
      {confirming && (
        <ConfirmDialog
          danger
          title={closeLabel}
          message={`${closeLabel} “${job.title}”? Tin sẽ không còn nhận hồ sơ.`}
          confirmLabel={closeLabel}
          cancelLabel="Giữ lại"
          onConfirm={() => { setConfirming(false); onClose() }}
          onCancel={() => setConfirming(false)}
        />
      )}
      <button type="button" className="btn btn-outline btn-sm px-2" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(o => !o)}>
        <MoreHorizontal className="h-4 w-4" />
        <span className="sr-only">Thao tác khác</span>
      </button>
      {open && (
        <div role="menu" className="absolute right-0 z-20 mt-1 w-40 overflow-hidden rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
          {canEdit && (
            <Link role="menuitem" to={`/employer/jobs/${job.id}/edit`} className="flex items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">
              <Pencil className="h-4 w-4" />Sửa tin
            </Link>
          )}
          {canClose && (
            <button
              role="menuitem"
              type="button"
              className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
              onClick={() => {
                setOpen(false)
                setConfirming(true)
              }}
            >
              <XCircle className="h-4 w-4" />{closeLabel}
            </button>
          )}
        </div>
      )}
    </div>
  )
}

function JobRow({ item, onPay, onClose }: { item: MyJob; onPay: () => void; onClose: () => void }) {
  const { job, applicants, accepted } = item
  const view = viewOf(item)
  const s = view === 'expired' ? { label: 'Hết hạn', tone: 'slate' as const }
    : view === 'filled' ? { label: 'Đã đủ người', tone: 'blue' as const }
    : JOB_STATUS[job.status]
  const isPublic = job.status === 'approved' || job.status === 'closed'
  const pct = Math.min(100, Math.round((accepted / Math.max(1, job.slots)) * 100))
  // Tin hết hạn, đã đóng thì làm mờ từng phần, không làm mờ cả dòng: làm mờ cả dòng thì hộp thao tác (⋯) bị dòng
  // bên dưới đè lên, bấm không ăn
  const fade = view === 'expired' || view === 'closed' ? 'opacity-75' : ''

  return (
    <li className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:gap-6 sm:px-5">
      <div className={`min-w-0 flex-1 ${fade}`}>
        <div className="flex flex-wrap items-center gap-2">
          {isPublic
            ? <Link to={`/jobs/${job.id}`} className="font-semibold text-slate-900 hover:text-brand-700">{job.title}</Link>
            : <span className="font-semibold text-slate-900">{job.title}</span>}
          {job.tier !== 'standard' && <TierTag tier={job.tier} />}
          <Badge tone={s.tone}>{s.label}</Badge>
        </div>
        <p className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-slate-500">
          <span className="font-medium text-slate-700">{formatSalary(job)}</span>
          <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{job.city}</span>
          <Deadline job={job} view={view} />
          {job.freePost && <span>Tin miễn phí</span>}
        </p>
        {(job.status === 'rejected' || job.status === 'closed') && job.rejectReason && (
          <p className="mt-1.5 text-xs text-red-600">Lý do: {job.rejectReason}</p>
        )}
        {job.status === 'awaiting_payment' && (
          <p className="mt-1.5 text-xs text-brand-700">Đã được duyệt. Thanh toán {formatMoney(job.price)} đ để tin hiển thị.</p>
        )}
      </div>

      {/* Tiến độ tuyển: đã nhận / cần tuyển */}
      <div className={`w-full sm:w-36 ${fade}`}>
        <div className="flex items-baseline justify-between text-xs text-slate-500">
          <span>Đã nhận</span>
          <span className="tabular-nums"><b className="text-slate-800">{accepted}</b>/{job.slots}</span>
        </div>
        <div className="mt-1 h-1.5 overflow-hidden bg-slate-100">
          <div className="h-full bg-brand-600" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div className="flex items-center gap-2 sm:w-44 sm:justify-end">
        {job.status === 'awaiting_payment' ? (
          <button type="button" className="btn btn-primary btn-sm" onClick={onPay}>Thanh toán</button>
        ) : (
          <Link to={`/employer/jobs/${job.id}/applicants`} className={`btn btn-outline btn-sm whitespace-nowrap ${fade}`}>
            <Users className="h-4 w-4" />Ứng viên
            <span className="bg-slate-100 px-1.5 text-xs tabular-nums text-slate-600">{applicants}</span>
          </Link>
        )}
        <RowMenu job={job} onClose={onClose} />
      </div>
    </li>
  )
}

export default function EmployerJobsPage() {
  const jobs = useApi(() => employerApi.jobs(), [], { live: true })
  const location = useLocation()
  const justCreated = (location.state as { created?: boolean } | null)?.created
  const justUpdated = (location.state as { updated?: boolean } | null)?.updated
  const [params, setParams] = useSearchParams()
  // Đường dẫn có ?tab=<trạng thái> (bấm từ thông báo, việc cần làm) thì mở đúng mục đó
  const asked = TABS.find(t => t.value === params.get('tab'))?.value
  // Mặc định mở "Đang tuyển". Vừa gửi hoặc sửa tin thì mở "Chờ duyệt" để thấy ngay tin đó
  const [tab, setTab] = useState<View | 'all'>(() => asked ?? (justCreated || justUpdated ? 'pending' : 'approved'))
  // Đang ở sẵn trang này mà bấm thông báo khác thì cũng chuyển mục theo
  useEffect(() => { if (asked) setTab(asked) }, [asked, location.key])
  const list = jobs.data ?? []
  const countOf = (value: View | 'all') => (value === 'all' ? list.length : list.filter(m => viewOf(m) === value).length)
  // Mục đang chọn không còn tin nào (mục đó bị ẩn) thì về "Đang tuyển"
  const current = tab !== 'all' && countOf(tab) === 0 ? 'approved' : tab
  const shown = current === 'all' ? list : list.filter(m => viewOf(m) === current)
  const paged = usePaged(shown, 10, current)
  const [actionError, setActionError] = useState('')
  // Tin đang mở hộp thoại thanh toán
  const [payingJobId, setPayingJobId] = useState<number | null>(null)
  // Quay lại từ trang của cổng thanh toán: đường dẫn có ?payment=<mã giao dịch>
  const returnedPaymentId = Number(params.get('payment')) || null

  async function close(id: number) {
    setActionError('')
    try {
      const updated = await employerApi.closeJob(id)
      jobs.setData(all => all?.map(m => (m.job.id === id ? { ...m, job: updated } : m)))
    } catch (err) {
      setActionError(errorMessage(err))
    }
  }

  function closePayment() {
    setPayingJobId(null)
    if (returnedPaymentId) setParams({}, { replace: true })
  }

  return (
    <>
      <PageHeader
        title="Tin tuyển dụng"
        action={<Link to="/employer/jobs/new" className="btn btn-primary"><Plus className="h-4 w-4" />Đăng tin mới</Link>}
      />
      {justCreated && (
        <div className="mb-4">
          <Notice>Đã gửi tin tuyển dụng. Khi quản trị viên duyệt xong, bạn sẽ nhận thông báo để thanh toán phí đăng tin (tin miễn phí thì hiển thị ngay).</Notice>
        </div>
      )}
      {justUpdated && (
        <div className="mb-4"><Notice>Đã lưu thay đổi. Tin đang chờ quản trị viên duyệt lại.</Notice></div>
      )}
      {actionError && <div className="mb-4"><ErrorBox message={actionError} /></div>}

      {jobs.loading ? (
        <Loading />
      ) : jobs.error ? (
        <ErrorBox message={jobs.error} onRetry={jobs.reload} />
      ) : !list.length ? (
        <EmptyState title="Bạn chưa đăng tin nào" action={<Link to="/employer/jobs/new" className="btn btn-primary">Đăng tin đầu tiên</Link>} />
      ) : (
        <>
          <div className="mb-4 flex gap-1 overflow-x-auto overflow-y-hidden border-b border-slate-200">
            {TABS.map(t => {
              const count = countOf(t.value)
              // "Đang tuyển" và "Tất cả" luôn hiện, mục khác chỉ hiện khi có tin
              if (t.value !== 'all' && t.value !== 'approved' && count === 0) return null
              return (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setTab(t.value)}
                  className={`-mb-px shrink-0 border-b-2 px-3 py-2 text-sm font-medium ${
                    current === t.value ?'border-brand-600 text-brand-700' : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {t.label} <span className="tabular-nums text-slate-400">({count})</span>
                </button>
              )
            })}
          </div>
          {shown.length === 0 ? (
            <EmptyState title={current === 'approved' ? 'Không có tin nào đang tuyển' : 'Không có tin nào'} />
          ) : (
            <ul className="card divide-y divide-slate-100">
              {paged.shown.map(item => (
                <JobRow key={item.job.id} item={item} onPay={() => setPayingJobId(item.job.id)} onClose={() => void close(item.job.id)} />
              ))}
            </ul>
          )}
        </>
      )}

      {(payingJobId != null || returnedPaymentId != null) && (
        <PaymentDialog
          jobId={payingJobId ?? undefined}
          paymentId={payingJobId == null ? returnedPaymentId ?? undefined : undefined}
          onClose={closePayment}
          onPaid={jobs.reload}
        />
      )}
      {paged.pager}
    </>
  )
}
