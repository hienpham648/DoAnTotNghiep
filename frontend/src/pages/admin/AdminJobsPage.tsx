import { JobImages } from '../../components/JobImages'
import { PencilLine } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge, Chip, EmptyState, ErrorBox, Loading, PageHeader } from '../../components/ui'
import { errorMessage } from '../../lib/api'
import { adminApi } from '../../lib/endpoints'
import { daysLeft, formatDate, formatMoney, formatSalary } from '../../lib/format'
import { EMPLOYMENT_TYPE_LABEL, JOB_STATUS, JOB_TIER, SALARY_UNIT_LABEL, SHIFT_LABEL } from '../../lib/labels'
import { usePagedApi } from '../../lib/usePaged'
import type { EmploymentType, JobStatus, JobTier, ReviewJob, SalaryUnit, Shift } from '../../types'

// Nhãn của từng mục trong tin, và cách hiện giá trị của mục đó cho dễ đọc
const FIELD_LABEL: Record<string, string> = {
  title: 'Vị trí tuyển dụng', category: 'Ngành nghề', employmentType: 'Hình thức làm việc', cvRequired: 'Hồ sơ ứng tuyển',
  slots: 'Số lượng cần tuyển', city: 'Thành phố', address: 'Địa chỉ làm việc', location: 'Vị trí trên bản đồ',
  salaryMin: 'Lương tối thiểu', salaryMax: 'Lương tối đa', salaryUnit: 'Đơn vị lương', shifts: 'Ca làm việc',
  deadline: 'Hạn nộp hồ sơ', tier: 'Loại tin', description: 'Mô tả công việc', requirements: 'Yêu cầu', benefits: 'Quyền lợi',
  targetMajors: 'Ngành học phù hợp', hoursPerShift: 'Số giờ mỗi ca', daysPerWeek: 'Số buổi mỗi tuần',
}

function showValue(field: string, value: string | null) {
  if (!value) return '(để trống)'
  switch (field) {
    case 'employmentType': return EMPLOYMENT_TYPE_LABEL[value as EmploymentType] ?? value
    case 'cvRequired': return value === 'true' ? 'Yêu cầu CV' : 'Không cần CV'
    case 'salaryMin': case 'salaryMax': return `${formatMoney(Number(value))} đ`
    case 'salaryUnit': return `đ / ${SALARY_UNIT_LABEL[value as SalaryUnit] ?? value}`
    case 'shifts': return value.split(',').map(s => SHIFT_LABEL[s as Shift] ?? s).join(', ')
    case 'deadline': return formatDate(value)
    case 'hoursPerShift': return `${value.replace(/\.0$/, '').replace('.', ',')} giờ`
    case 'daysPerWeek': { const [from, to] = value.split('-'); return from === to ? `${from} buổi` : `${from} đến ${to} buổi` }
    case 'tier': return JOB_TIER[value as JobTier]?.label ?? value
    default: return value
  }
}

/** Khối "nhà tuyển dụng đã sửa những gì" trên thẻ kiểm duyệt: mỗi mục một dòng, bản cũ bên trên, bản mới bên dưới. */
function Changes({ changes }: { changes: ReviewJob['changes'] }) {
  return (
    <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm">
      <p className="flex items-center gap-1.5 font-semibold text-amber-800">
        <PencilLine className="h-4 w-4" />
        {changes.length
          ? `Nhà tuyển dụng đã sửa ${changes.length} mục so với bản bạn xem lần trước`
          : 'Nhà tuyển dụng gửi lại tin, không đổi mục nào'}
      </p>
      {changes.length > 0 && (
        <dl className="mt-2 space-y-2">
          {changes.map(c => (
            <div key={c.field}>
              <dt className="text-xs font-semibold text-slate-600">{FIELD_LABEL[c.field] ?? c.field}</dt>
              <dd className="mt-0.5 space-y-0.5">
                <p className="whitespace-pre-line text-slate-500 line-through decoration-slate-400"><span className="sr-only">Trước: </span>{showValue(c.field, c.before)}</p>
                <p className="whitespace-pre-line font-medium text-slate-900"><span className="sr-only">Sau: </span>{showValue(c.field, c.after)}</p>
              </dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  )
}

function ReviewCard({ review, onDone }: { review: ReviewJob; onDone: () => void }) {
  const { job, description } = review
  const [rejecting, setRejecting] = useState(false)
  const [removing, setRemoving] = useState(false)
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  // Tin đã duyệt nhưng quá hạn nộp thì sinh viên không còn thấy: ghi rõ là hết hạn
  const s = job.status === 'approved' && daysLeft(job.deadline) < 0 ? { label: 'Hết hạn', tone: 'slate' as const } : JOB_STATUS[job.status]
  const isPublic = job.status === 'approved' || job.status === 'closed'

  async function run(action: () => Promise<unknown>) {
    setError('')
    setBusy(true)
    try {
      await action()
      onDone()
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <li className="card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          {isPublic
            ? <Link to={`/jobs/${job.id}`} className="font-semibold text-slate-900 hover:text-brand-700">{job.title}</Link>
            : <span className="font-semibold text-slate-900">{job.title}</span>}
          <p className="text-sm text-slate-500">
            <Link to={`/companies/${job.companyId}`} className="hover:text-brand-700">{job.companyName}</Link>
            {!job.companyVerified && <span className="text-amber-700"> · chưa xác minh</span>}
          </p>
        </div>
        <Badge tone={s.tone}>{s.label}</Badge>
      </div>
      {review.edited && <Changes changes={review.changes} />}
      <p className="mt-3 text-sm whitespace-pre-line text-slate-700">{description}</p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        <Chip>{formatSalary(job)}</Chip>
        <Chip>{job.city}</Chip>
        <Chip>{job.category}</Chip>
        <Chip>Đăng {formatDate(job.postedAt)}</Chip>
        <Chip>{JOB_TIER[job.tier].label} · {job.freePost ? 'miễn phí' : `${formatMoney(job.price)} đ`}</Chip>
        {review.targetMajors && <Chip>Ngành phù hợp: {review.targetMajors}</Chip>}
      </div>
      {review.imageCount > 0 && <div className="mt-3"><JobImages jobId={job.id} count={review.imageCount} size="sm" /></div>}
      {job.rejectReason && <p className="mt-2 text-sm text-red-600">{job.status === 'closed' ? 'Lý do gỡ' : 'Lý do từ chối'}: {job.rejectReason}</p>}

      {/* Tin đang hiển thị: quản trị viên gỡ được ngay khi thấy vi phạm, không cần chờ có người báo xấu */}
      {job.status === 'approved' && (
        <div className="mt-4 border-t border-slate-100 pt-4">
          {removing ? (
            <div className="space-y-2">
              <label htmlFor={`remove-${job.id}`} className="label">Lý do gỡ tin (gửi cho nhà tuyển dụng)</label>
              <input id={`remove-${job.id}`} className="input" maxLength={500} value={reason} onChange={e => setReason(e.target.value)} placeholder="Ví dụ: tin yêu cầu ứng viên đóng phí giữ chỗ" />
              <div className="flex gap-2">
                <button type="button" className="btn btn-danger btn-sm" disabled={busy || reason.trim().length < 5} onClick={() => void run(() => adminApi.removeJob(job.id, reason.trim()))}>
                  Xác nhận gỡ tin
                </button>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => { setRemoving(false); setReason('') }}>Hủy</button>
              </div>
              <p className="text-xs text-slate-500">Tin bị đóng hẳn, nhà tuyển dụng nhận lý do. Phí đã thanh toán không được hoàn lại.</p>
            </div>
          ) : (
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setRemoving(true)}>Gỡ tin</button>
          )}
          {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
        </div>
      )}

      {job.status === 'pending' && (
        <div className="mt-4 border-t border-slate-100 pt-4">
          {rejecting ? (
            <div className="space-y-2">
              <label htmlFor={`reason-${job.id}`} className="label">Lý do từ chối (gửi cho nhà tuyển dụng)</label>
              <input id={`reason-${job.id}`} className="input" maxLength={500} value={reason} onChange={e => setReason(e.target.value)} placeholder="Ví dụ: mức lương thấp hơn lương tối thiểu vùng" />
              <div className="flex gap-2">
                <button type="button" className="btn btn-danger btn-sm" disabled={busy || !reason.trim()} onClick={() => void run(() => adminApi.rejectJob(job.id, reason.trim()))}>
                  Xác nhận từ chối
                </button>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setRejecting(false)}>Hủy</button>
              </div>
            </div>
          ) : (
            <div className="flex gap-2">
              <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={() => void run(() => adminApi.approveJob(job.id))}>Duyệt tin</button>
              <button type="button" className="btn btn-danger btn-sm" disabled={busy} onClick={() => setRejecting(true)}>Từ chối</button>
            </div>
          )}
          {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
        </div>
      )}
    </li>
  )
}

const TABS: JobStatus[] = ['pending', 'awaiting_payment', 'approved', 'rejected', 'closed']

export default function AdminJobsPage() {
  const [tab, setTab] = useState<JobStatus>('pending')
  const list = usePagedApi((page, size) => adminApi.jobsPage(tab, page, size), [tab], undefined, true)

  return (
    <>
      <PageHeader title="Kiểm duyệt tin tuyển dụng" description="Tin được duyệt sẽ chờ nhà tuyển dụng thanh toán phí đăng tin rồi mới hiển thị. Tin thường đầu tiên của mỗi tài khoản được miễn phí." />
      <div className="mb-4 flex gap-1 overflow-x-auto overflow-y-hidden border-b border-slate-200">
        {TABS.map(t => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`-mb-px shrink-0 border-b-2 px-3 py-2 text-sm font-medium ${
              tab === t ? 'border-brand-600 text-brand-700' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            {JOB_STATUS[t].label}
            {tab === t && list.data && <span className="tabular-nums text-slate-400"> ({list.total})</span>}
          </button>
        ))}
      </div>
      {list.loading && !list.data ? (
        <Loading />
      ) : list.error ? (
        <ErrorBox message={list.error} onRetry={list.reload} />
      ) : list.data?.length ? (
        <ul className="space-y-3">
          {list.data.map(r => <ReviewCard key={r.job.id} review={r} onDone={list.reload} />)}
        </ul>
      ) : (
        <EmptyState title="Không có tin nào" />
      )}
      {list.pager}
    </>
  )
}
