import { Mail } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Avatar, Badge, EmptyState, ErrorBox, Loading, PageHeader } from '../../components/ui'
import { studentApi } from '../../lib/endpoints'
import { useApi } from '../../lib/useApi'
import { usePaged } from '../../lib/usePaged'

/** Thời điểm xem, ví dụ "14:30 ngày 23/10/2026". */
function viewedText(at: string) {
  const d = new Date(at)
  return `${d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} ngày ${d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })}`
}

/** Lời mời ứng tuyển nhà tuyển dụng gửi sau khi tìm thấy hồ sơ ở mục Tìm ứng viên. */
function Invites() {
  const list = useApi(() => studentApi.invites(), [], { live: true })
  if (!list.data?.length) return null
  return (
    <section className="mb-6">
      <h2 className="mb-3 inline-flex items-center gap-2 font-semibold text-slate-900"><Mail className="h-4 w-4 text-brand-600" />Lời mời ứng tuyển</h2>
      <ul className="space-y-3">
        {list.data.map(i => (
          <li key={i.jobId} className="card flex flex-wrap items-center gap-4 p-4">
            <Avatar role="employer" userId={i.companyId} name={i.companyName} />
            <div className="min-w-0 flex-1">
              <p className="text-sm text-slate-600">
                <Link to={`/companies/${i.companyId}`} className="font-semibold text-slate-900 hover:text-brand-700">{i.companyName}</Link> mời bạn ứng tuyển
              </p>
              <Link to={`/jobs/${i.jobId}`} className="font-medium text-brand-700 hover:underline">{i.jobTitle}</Link>
              <p className="text-xs text-slate-500">{viewedText(i.invitedAt)}</p>
            </div>
            {i.applied ? <Badge tone="green">Đã ứng tuyển</Badge>
              : i.open ? <Link to={`/jobs/${i.jobId}`} className="btn btn-primary btn-sm">Xem tin, ứng tuyển</Link>
                : <Badge tone="slate">Tin đã ngừng nhận hồ sơ</Badge>}
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Nhà tuyển dụng nào đã xem hồ sơ của mình và xem lúc nào (giống mục "Nhà tuyển dụng xem hồ sơ" của TopCV). */
export default function ViewersPage() {
  const list = useApi(() => studentApi.viewers(), [], { live: true })
  const paged = usePaged(list.data)

  return (
    <>
      <PageHeader title="Nhà tuyển dụng xem hồ sơ" />
      <Invites />
      {list.loading && !list.data ? (
        <Loading />
      ) : list.error ? (
        <ErrorBox message={list.error} onRetry={list.reload} />
      ) : list.data?.length ? (
        <ul className="space-y-3">
          {paged.shown.map(v => (
            <li key={`${v.source}-${v.companyId}-${v.jobId}-${v.viewedAt}`} className="card flex items-start gap-4 p-4 sm:items-center">
              <Avatar role="employer" userId={v.companyId} name={v.companyName} />
              <div className="min-w-0 flex-1">
                <Link to={`/companies/${v.companyId}`} className="font-semibold text-slate-900 hover:text-brand-700">{v.companyName}</Link>
                <p className="text-sm text-slate-500">
                  {v.source === 'search' ? 'Đã xem hồ sơ của bạn' : (
                    <>Xem hồ sơ ứng tuyển <Link to={`/jobs/${v.jobId}`} className="text-brand-700 hover:underline">{v.jobTitle}</Link></>
                  )}
                </p>
                <p className="mt-1 text-xs text-slate-500 sm:hidden">{viewedText(v.viewedAt)}</p>
              </div>
              <span className="hidden shrink-0 text-sm text-slate-500 sm:block">{viewedText(v.viewedAt)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          title="Chưa có nhà tuyển dụng nào xem hồ sơ"
          description="Khi nhà tuyển dụng mở hồ sơ bạn đã nộp hoặc tìm thấy hồ sơ của bạn, bạn sẽ thấy ở đây và nhận thông báo."
          action={<Link to="/jobs" className="btn btn-primary">Tìm việc</Link>}
        />
      )}
      {paged.pager}
    </>
  )
}
