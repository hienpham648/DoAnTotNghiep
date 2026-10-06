import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge, EmptyState, ErrorBox, Loading, PageHeader } from '../../components/ui'
import { errorMessage } from '../../lib/api'
import { adminApi } from '../../lib/endpoints'
import { formatDate } from '../../lib/format'
import { JOB_STATUS, REPORT_STATUS } from '../../lib/labels'
import { useApi } from '../../lib/useApi'
import { usePaged } from '../../lib/usePaged'
import type { JobReport, ReportStatus } from '../../types'

function ReportCard({ report, onDone }: { report: JobReport; onDone: () => void }) {
  // Hành động đang chờ xác nhận: gỡ tin hoặc bỏ qua
  const [action, setAction] = useState<'remove' | 'dismiss' | null>(null)
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const { job } = report
  const status = REPORT_STATUS[report.status]
  const jobStatus = JOB_STATUS[job.status]

  async function confirm() {
    setError('')
    setBusy(true)
    try {
      if (action === 'remove') await adminApi.removeReportedJob(report.id, note.trim() || undefined)
      else await adminApi.dismissReport(report.id, note.trim() || undefined)
      onDone()
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <li className="card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          {job.status === 'approved' || job.status === 'closed'
            ? <Link to={`/jobs/${job.id}`} className="font-semibold text-slate-900 hover:text-brand-700">{job.title}</Link>
            : <span className="font-semibold text-slate-900">{job.title}</span>}
          <p className="text-sm text-slate-500">
            <Link to={`/companies/${job.companyId}`} className="hover:text-brand-700">{job.companyName}</Link>
            {' · '}Tin đang ở trạng thái: {jobStatus.label.toLowerCase()}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {report.reportsOnJob > 1 && <Badge tone="red">{report.reportsOnJob} lượt báo xấu</Badge>}
          <Badge tone={status.tone}>{status.label}</Badge>
        </div>
      </div>

      <div className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-sm">
        <p className="text-xs text-slate-500">
          {report.reporterName}{report.reporterEmail && ` (${report.reporterEmail})`} báo ngày {formatDate(report.createdAt)}
        </p>
        <p className="mt-1 whitespace-pre-line text-slate-800">{report.reason}</p>
      </div>

      {report.status !== 'pending' && (
        <p className="mt-2 text-sm text-slate-600">
          Xử lý ngày {report.handledAt ? formatDate(report.handledAt) : '—'}
          {report.adminNote && <>. Ghi chú: {report.adminNote}</>}
        </p>
      )}

      {report.status === 'pending' && (
        <div className="mt-4 border-t border-slate-100 pt-4">
          {action ? (
            <div className="space-y-2">
              <label htmlFor={`note-${report.id}`} className="label">
                {action === 'remove'
                  ? 'Lý do gỡ tin (gửi cho nhà tuyển dụng, không bắt buộc)'
                  : 'Ghi chú cho sinh viên đã báo (không bắt buộc)'}
              </label>
              <input
                id={`note-${report.id}`}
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
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn btn-danger btn-sm" onClick={() => setAction('remove')}>Gỡ tin</button>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setAction('dismiss')}>Bỏ qua báo xấu</button>
              <Link to="/admin/users" className="btn btn-outline btn-sm">Tới trang Người dùng để khóa tài khoản</Link>
            </div>
          )}
          {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
        </div>
      )}
    </li>
  )
}

const TABS: ReportStatus[] = ['pending', 'resolved', 'dismissed']

export default function AdminReportsPage() {
  const [tab, setTab] = useState<ReportStatus>('pending')
  const list = useApi(() => adminApi.reports(tab), [tab])
  const paged = usePaged(list.data, 10, tab)

  return (
    <>
      <PageHeader
        title="Báo xấu tin tuyển dụng"
        description="Sinh viên báo tin có dấu hiệu lừa đảo. Gỡ tin thì tin không còn hiển thị và nhà tuyển dụng được báo lý do."
      />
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
            {REPORT_STATUS[t].label}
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
          {paged.shown.map(r => <ReportCard key={r.id} report={r} onDone={list.reload} />)}
        </ul>
      ) : (
        <EmptyState title="Không có báo xấu nào" />
      )}
      {paged.pager}
    </>
  )
}
