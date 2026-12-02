import { Flag } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { EvidenceImages } from '../../components/ReportEvidence'
import { Badge, EmptyState, ErrorBox, Loading, PageHeader } from '../../components/ui'
import { errorMessage } from '../../lib/api'
import { adminApi } from '../../lib/endpoints'
import { formatDate } from '../../lib/format'
import { JOB_STATUS, REPORT_STATUS } from '../../lib/labels'
import { useApi } from '../../lib/useApi'
import { usePaged } from '../../lib/usePaged'
import type { JobReport, ReportStatus } from '../../types'

/**
 * Một tin bị báo xấu, gom mọi lượt báo của tin đó (cùng tình trạng) vào một thẻ.
 * Gỡ tin: đóng mọi báo xấu đang chờ của tin. Bỏ qua: bỏ qua lần lượt từng báo xấu đang chờ của tin.
 */
function JobReportCard({ reports, onDone }: { reports: JobReport[]; onDone: () => void }) {
  // Hành động đang chờ xác nhận: gỡ tin hoặc bỏ qua
  const [action, setAction] = useState<'remove' | 'dismiss' | null>(null)
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const { job } = reports[0]
  const pending = reports[0].status === 'pending'
  const handled = reports.find(r => r.handledAt)

  async function confirm() {
    setError('')
    setBusy(true)
    try {
      const text = note.trim() || undefined
      if (action === 'remove') await adminApi.removeReportedJob(reports[0].id, text)
      else for (const r of reports) await adminApi.dismissReport(r.id, text)
      onDone()
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <li className="card p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          {job.status === 'approved' || job.status === 'closed'
            ? <Link to={`/jobs/${job.id}`} className="font-semibold text-slate-900 hover:text-brand-700">{job.title}</Link>
            : <span className="font-semibold text-slate-900">{job.title}</span>}
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-500">
            <Link to={`/companies/${job.companyId}`} className="hover:text-brand-700">{job.companyName}</Link>
            <Badge tone={JOB_STATUS[job.status].tone}>{JOB_STATUS[job.status].label}</Badge>
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700">
          <Flag className="h-3.5 w-3.5" />{reports.length} lượt báo
        </span>
      </div>

      <ul className="mt-4 space-y-3">
        {reports.map(r => (
          <li key={r.id} className="border-l-2 border-red-200 pl-3">
            <p className="text-sm whitespace-pre-line text-slate-800">{r.reason}</p>
            <p className="mt-0.5 text-xs text-slate-500">
              {r.reporterName}{r.reporterEmail && ` · ${r.reporterEmail}`} · {formatDate(r.createdAt)}
            </p>
            <EvidenceImages reviewId={r.id} count={r.images ?? 0} kind="job-report" />
          </li>
        ))}
      </ul>

      {!pending && handled && (
        <p className="mt-4 text-sm text-slate-600">
          Xử lý ngày {formatDate(handled.handledAt!)}
          {handled.adminNote && <>. Ghi chú: {handled.adminNote}</>}
        </p>
      )}

      {pending && (
        <div className="mt-4 border-t border-slate-100 pt-4">
          {action ? (
            <div className="space-y-2">
              <label htmlFor={`note-${job.id}`} className="label">
                {action === 'remove'
                  ? 'Lý do gỡ tin (gửi cho nhà tuyển dụng, không bắt buộc)'
                  : 'Ghi chú cho sinh viên đã báo (không bắt buộc)'}
              </label>
              <input
                id={`note-${job.id}`}
                className="input"
                maxLength={500}
                value={note}
                onChange={e => setNote(e.target.value)}
                placeholder={action === 'remove' ? 'Ví dụ: tin yêu cầu ứng viên đóng phí giữ chỗ' : 'Ví dụ: nội dung tin không vi phạm quy định'}
              />
              <div className="flex gap-2">
                <button type="button" className={`btn btn-sm ${action === 'remove' ? 'btn-danger' : 'btn-primary'}`} disabled={busy} onClick={() => void confirm()}>
                  {action === 'remove' ? 'Xác nhận gỡ tin' : 'Xác nhận bỏ qua'}
                </button>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => { setAction(null); setNote('') }}>Hủy</button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" className="btn btn-danger btn-sm" onClick={() => setAction('remove')}>Gỡ tin</button>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setAction('dismiss')}>Bỏ qua</button>
              <Link to="/admin/users" className="ml-auto text-sm text-slate-500 hover:text-brand-700 hover:underline">Khóa tài khoản</Link>
            </div>
          )}
          {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
        </div>
      )}
    </li>
  )
}

/** Gom báo xấu theo tin, giữ thứ tự xuất hiện đầu tiên của mỗi tin. */
function byJob(list: JobReport[]) {
  const groups = new Map<number, JobReport[]>()
  list.forEach(r => groups.set(r.job.id, [...(groups.get(r.job.id) ?? []), r]))
  return [...groups.values()]
}

const TABS: ReportStatus[] = ['pending', 'resolved', 'dismissed']

export default function AdminReportsPage() {
  const [tab, setTab] = useState<ReportStatus>('pending')
  const list = useApi(() => adminApi.reports(tab), [tab], { live: true })
  const groups = byJob(list.data ?? [])
  const paged = usePaged(groups, 10, tab)

  return (
    <>
      <PageHeader title="Báo xấu tin tuyển dụng" />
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
            {REPORT_STATUS[t].label}
            {tab === t && list.data && <span className="tabular-nums text-slate-400"> ({groups.length})</span>}
          </button>
        ))}
      </div>
      {list.loading && !list.data ? (
        <Loading />
      ) : list.error ? (
        <ErrorBox message={list.error} onRetry={list.reload} />
      ) : list.data?.length ? (
        <ul className="space-y-3">
          {paged.shown.map(g => <JobReportCard key={g[0].job.id} reports={g} onDone={list.reload} />)}
        </ul>
      ) : (
        <EmptyState title="Không có báo xấu nào" />
      )}
      {paged.pager}
    </>
  )
}
