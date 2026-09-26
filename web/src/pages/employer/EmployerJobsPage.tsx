import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Badge, EmptyState, ErrorBox, Loading, Notice, PageHeader } from '../../components/ui'
import { errorMessage } from '../../lib/api'
import { employerApi } from '../../lib/endpoints'
import { formatDate, formatSalary } from '../../lib/format'
import { JOB_STATUS } from '../../lib/labels'
import { useApi } from '../../lib/useApi'

export default function EmployerJobsPage() {
  const jobs = useApi(() => employerApi.jobs(), [])
  const location = useLocation()
  const justCreated = (location.state as { created?: boolean } | null)?.created
  const [actionError, setActionError] = useState('')

  async function close(id: number) {
    setActionError('')
    try {
      const updated = await employerApi.closeJob(id)
      jobs.setData(list => list?.map(m => (m.job.id === id ? { ...m, job: updated } : m)))
    } catch (err) {
      setActionError(errorMessage(err))
    }
  }

  return (
    <>
      <PageHeader
        title="Tin tuyển dụng"
        description="Tin mới đăng cần quản trị viên duyệt trước khi hiển thị công khai."
        action={<Link to="/employer/jobs/new" className="btn btn-primary"><Plus className="h-4 w-4" />Đăng tin mới</Link>}
      />
      {justCreated && <div className="mb-4"><Notice>Đã gửi tin tuyển dụng. Tin sẽ hiển thị sau khi quản trị viên duyệt.</Notice></div>}
      {actionError && <div className="mb-4"><ErrorBox message={actionError} /></div>}

      {jobs.loading ? (
        <Loading />
      ) : jobs.error ? (
        <ErrorBox message={jobs.error} onRetry={jobs.reload} />
      ) : !jobs.data?.length ? (
        <EmptyState title="Bạn chưa đăng tin nào" action={<Link to="/employer/jobs/new" className="btn btn-primary">Đăng tin đầu tiên</Link>} />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-left text-xs text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3 font-semibold">Vị trí</th>
                <th className="px-4 py-3 font-semibold">Trạng thái</th>
                <th className="px-4 py-3 text-right font-semibold">Ứng viên</th>
                <th className="px-4 py-3 font-semibold">Hạn nộp</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {jobs.data.map(({ job, applicants, accepted }) => {
                const s = JOB_STATUS[job.status]
                const isPublic = job.status === 'approved' || job.status === 'closed'
                return (
                  <tr key={job.id} className="align-top">
                    <td className="px-4 py-3">
                      {isPublic
                        ? <Link to={`/jobs/${job.id}`} className="font-medium text-slate-900 hover:text-brand-700">{job.title}</Link>
                        : <span className="font-medium text-slate-900">{job.title}</span>}
                      <div className="text-xs text-slate-500">{formatSalary(job)}</div>
                      {job.status === 'rejected' && job.rejectReason && (
                        <div className="mt-1 text-xs text-red-600">Lý do: {job.rejectReason}</div>
                      )}
                    </td>
                    <td className="px-4 py-3"><Badge tone={s.tone}>{s.label}</Badge></td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {applicants}
                      <div className="text-xs text-slate-500">đã nhận {accepted}/{job.slots}</div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">{formatDate(job.deadline)}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <Link to={`/employer/jobs/${job.id}/applicants`} className="btn btn-outline btn-sm">Ứng viên</Link>
                        {job.status === 'approved' && (
                          <button type="button" className="btn btn-danger btn-sm" onClick={() => void close(job.id)}>Đóng tin</button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
