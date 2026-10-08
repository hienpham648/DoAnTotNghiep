import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { TierTag } from '../../components/JobCard'
import PaymentDialog from '../../components/PaymentDialog'
import { Badge, EmptyState, ErrorBox, Loading, Notice, PageHeader } from '../../components/ui'
import { errorMessage } from '../../lib/api'
import { employerApi } from '../../lib/endpoints'
import { daysLeft, formatDate, formatMoney, formatSalary } from '../../lib/format'
import { JOB_STATUS } from '../../lib/labels'
import { useApi } from '../../lib/useApi'
import { usePaged } from '../../lib/usePaged'

export default function EmployerJobsPage() {
  const jobs = useApi(() => employerApi.jobs(), [])
  const paged = usePaged(jobs.data)
  const location = useLocation()
  const justCreated = (location.state as { created?: boolean } | null)?.created
  const justUpdated = (location.state as { updated?: boolean } | null)?.updated
  const [actionError, setActionError] = useState('')
  // Tin đang mở hộp thoại thanh toán
  const [payingJobId, setPayingJobId] = useState<number | null>(null)
  // Quay lại từ trang của cổng thanh toán: đường dẫn có ?payment=<mã giao dịch>
  const [params, setParams] = useSearchParams()
  const returnedPaymentId = Number(params.get('payment')) || null

  async function close(id: number) {
    setActionError('')
    try {
      const updated = await employerApi.closeJob(id)
      jobs.setData(list => list?.map(m => (m.job.id === id ? { ...m, job: updated } : m)))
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
        description="Tin mới đăng được quản trị viên duyệt, sau đó bạn thanh toán phí đăng tin để tin hiển thị công khai."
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
              {paged.shown.map(({ job, applicants, accepted }) => {
                // Tin đã duyệt nhưng quá hạn nộp thì không còn hiển thị cho sinh viên: ghi rõ là hết hạn
                const expired = job.status === 'approved' && daysLeft(job.deadline) < 0
                const s = expired ? { label: 'Hết hạn', tone: 'slate' as const } : JOB_STATUS[job.status]
                const isPublic = job.status === 'approved' || job.status === 'closed'
                const awaiting = job.status === 'awaiting_payment'
                return (
                  <tr key={job.id} className="align-top">
                    <td className="px-4 py-3">
                      {isPublic
                        ? <Link to={`/jobs/${job.id}`} className="font-medium text-slate-900 hover:text-brand-700">{job.title}</Link>
                        : <span className="font-medium text-slate-900">{job.title}</span>}
                      {job.tier !== 'standard' && <span className="ml-2"><TierTag tier={job.tier} /></span>}
                      <div className="text-xs text-slate-500">{formatSalary(job)}</div>
                      {job.status === 'rejected' && job.rejectReason && (
                        <div className="mt-1 text-xs text-red-600">Lý do: {job.rejectReason}</div>
                      )}
                      {awaiting && (
                        <div className="mt-1 text-xs text-brand-700">Đã được duyệt. Thanh toán {formatMoney(job.price)} đ để tin hiển thị.</div>
                      )}
                      {job.freePost && <div className="mt-1 text-xs text-slate-500">Tin miễn phí của tài khoản</div>}
                    </td>
                    <td className="px-4 py-3"><Badge tone={s.tone}>{s.label}</Badge></td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {applicants}
                      <div className="text-xs text-slate-500">đã nhận {accepted}/{job.slots}</div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">{formatDate(job.deadline)}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap justify-end gap-2 *:whitespace-nowrap">
                        {awaiting ? (
                          <>
                            <button type="button" className="btn btn-primary btn-sm" onClick={() => setPayingJobId(job.id)}>Thanh toán</button>
                            <Link to={`/employer/jobs/${job.id}/edit`} className="btn btn-outline btn-sm">Sửa</Link>
                            <button type="button" className="btn btn-outline btn-sm" onClick={() => void close(job.id)}>Hủy tin</button>
                          </>
                        ) : (
                          <>
                            <Link to={`/employer/jobs/${job.id}/applicants`} className="btn btn-outline btn-sm">Ứng viên</Link>
                            {job.status !== 'closed' && <Link to={`/employer/jobs/${job.id}/edit`} className="btn btn-outline btn-sm">Sửa</Link>}
                            {job.status === 'approved' && (
                              <button type="button" className="btn btn-danger btn-sm" onClick={() => void close(job.id)}>Đóng tin</button>
                            )}
                          </>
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
