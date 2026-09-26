import { Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge, ErrorBox, Loading, Notice, PageHeader, StatCard } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { employerApi } from '../../lib/endpoints'
import { formatDate } from '../../lib/format'
import { APPLICATION_STATUS } from '../../lib/labels'
import { useApi } from '../../lib/useApi'

export default function EmployerDashboard() {
  const { user } = useAuth()
  const dash = useApi(() => employerApi.dashboard(), [])
  const profile = useApi(() => employerApi.profile(), [])
  // Thông tin bắt buộc còn thiếu trong hồ sơ doanh nghiệp
  const missing = profile.data
    ? [
        !profile.data.city && 'thành phố',
        !profile.data.address && 'địa chỉ',
        !profile.data.contactName && 'người phụ trách',
        !profile.data.phone && 'số điện thoại',
      ].filter(Boolean)
    : []

  return (
    <>
      <PageHeader
        title={`Xin chào, ${user?.name}`}
        description="Tổng quan hoạt động tuyển dụng của bạn."
        action={<Link to="/employer/jobs/new" className="btn btn-primary"><Plus className="h-4 w-4" />Đăng tin mới</Link>}
      />

      {/* Một khung nhắc duy nhất: bị từ chối > còn thiếu thông tin > đang chờ xác minh */}
      {profile.data && (profile.data.verificationStatus !== 'verified' || missing.length > 0) && (
        <div className="mb-6">
          <Notice tone="amber">
            {profile.data.verificationStatus === 'rejected'
              ? <>Doanh nghiệp chưa được xác minh. Lý do: {profile.data.rejectReason ?? 'không rõ'}. </>
              : missing.length > 0
                ? <>Hồ sơ doanh nghiệp còn thiếu: {missing.join(', ')}. Bổ sung để được xác minh và đăng tin. </>
                : <>Doanh nghiệp đang chờ xác minh, chưa đăng tin được. </>}
            <Link to="/employer/profile" className="font-semibold underline">Cập nhật hồ sơ</Link>
          </Notice>
        </div>
      )}

      {dash.loading ? (
        <Loading />
      ) : dash.error || !dash.data ? (
        <ErrorBox message={dash.error} onRetry={dash.reload} />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard label="Tin đang tuyển" value={dash.data.openJobs} />
            <StatCard label="Tin chờ duyệt" value={dash.data.pendingJobs} />
            <StatCard label="Hồ sơ cần xử lý" value={dash.data.pendingApplications} />
            <StatCard label="Đã nhận" value={dash.data.acceptedApplications} />
          </div>

          <section className="card mt-6">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 className="font-semibold">Hồ sơ mới nhận</h2>
              <Link to="/employer/jobs" className="text-sm font-semibold text-brand-700 hover:underline">Quản lý tin</Link>
            </div>
            <ul className="divide-y divide-slate-100">
              {dash.data.recent.map(app => {
                const s = APPLICATION_STATUS[app.status]
                return (
                  <li key={app.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900">{app.studentName}</p>
                      <p className="text-sm text-slate-500">{app.jobTitle} · {formatDate(app.appliedAt)}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge tone={s.tone}>{s.label}</Badge>
                      <Link to={`/employer/jobs/${app.jobId}/applicants`} className="btn btn-outline btn-sm">Xem</Link>
                    </div>
                  </li>
                )
              })}
              {dash.data.recent.length === 0 && <li className="px-5 py-8 text-center text-sm text-slate-500">Chưa có hồ sơ nào.</li>}
            </ul>
          </section>
        </>
      )}
    </>
  )
}
