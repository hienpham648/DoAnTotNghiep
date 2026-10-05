import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge, Chip, EmptyState, ErrorBox, Loading, PageHeader } from '../../components/ui'
import { errorMessage } from '../../lib/api'
import { adminApi } from '../../lib/endpoints'
import { formatDate, formatMoney, formatSalary } from '../../lib/format'
import { JOB_STATUS, JOB_TIER } from '../../lib/labels'
import { useApi } from '../../lib/useApi'
import type { Job, JobStatus } from '../../types'

function ReviewCard({ job, description, onDone }: { job: Job; description: string; onDone: () => void }) {
  const [rejecting, setRejecting] = useState(false)
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const s = JOB_STATUS[job.status]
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
      <p className="mt-3 text-sm whitespace-pre-line text-slate-700">{description}</p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        <Chip>{formatSalary(job)}</Chip>
        <Chip>{job.city}</Chip>
        <Chip>{job.category}</Chip>
        <Chip>Đăng {formatDate(job.postedAt)}</Chip>
        <Chip>{JOB_TIER[job.tier].label} · {job.freePost ? 'miễn phí' : `${formatMoney(job.price)} đ`}</Chip>
      </div>
      {job.rejectReason && <p className="mt-2 text-sm text-red-600">Lý do từ chối: {job.rejectReason}</p>}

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
  const list = useApi(() => adminApi.jobs(tab), [tab])

  return (
    <>
      <PageHeader title="Kiểm duyệt tin tuyển dụng" description="Tin được duyệt sẽ chờ nhà tuyển dụng thanh toán phí đăng tin rồi mới hiển thị; tin thường đầu tiên của mỗi tài khoản được miễn phí." />
      <div className="mb-4 flex gap-1 overflow-x-auto border-b border-slate-200">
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
            {tab === t && list.data && <span className="tabular-nums text-slate-400"> ({list.data.length})</span>}
          </button>
        ))}
      </div>
      {list.loading && !list.data ? (
        <Loading />
      ) : list.error ? (
        <ErrorBox message={list.error} onRetry={list.reload} />
      ) : list.data?.length ? (
        <ul className="space-y-3">
          {list.data.map(r => <ReviewCard key={r.job.id} job={r.job} description={r.description} onDone={list.reload} />)}
        </ul>
      ) : (
        <EmptyState title="Không có tin nào" />
      )}
    </>
  )
}
