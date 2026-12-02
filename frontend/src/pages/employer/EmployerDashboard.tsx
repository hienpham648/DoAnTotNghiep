import { BadgeCheck, CalendarClock, ChevronRight, Clock, Eye, Inbox, Plus, UserSearch, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Avatar, Badge, ErrorBox, Loading } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { employerApi } from '../../lib/endpoints'
import { daysLeft, formatDate } from '../../lib/format'
import { applicationLabel } from '../../lib/labels'
import { useApi } from '../../lib/useApi'
import type { EmployerDashboard as Dashboard, EmployerStats } from '../../types'

/** "vừa xong", "3 giờ trước", "2 ngày trước"; quá 7 ngày thì ghi ngày. */
function ago(iso: string) {
  const minutes = Math.floor((Date.now() - new Date(iso).getTime()) / 60000)
  if (minutes < 60) return minutes < 1 ? 'vừa xong' : `${minutes} phút trước`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} giờ trước`
  const days = Math.floor(hours / 24)
  return days <= 7 ? `${days} ngày trước` : formatDate(iso)
}

/** Một việc cần làm: biểu tượng, câu ngắn, dẫn tới trang xử lý. */
function Todo({ icon: Icon, tone, to, children }: { icon: LucideIcon; tone: 'amber' | 'red' | 'slate'; to: string; children: ReactNode }) {
  const color = tone === 'amber' ? 'text-amber-600' : tone === 'red' ? 'text-red-600' : 'text-slate-500'
  return (
    <li>
      <Link to={to} className="group flex items-center gap-3 rounded-lg px-3 py-2.5 hover:bg-slate-50">
        <Icon className={`h-5 w-5 shrink-0 ${color}`} />
        <span className="min-w-0 flex-1 text-sm text-slate-700">{children}</span>
        <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-slate-600" />
      </Link>
    </li>
  )
}

/** Những việc nhà tuyển dụng nên làm ngay; không có gì thì ghi một dòng. */
function TodoList({ dash, jobs }: { dash: Dashboard; jobs: EmployerStats['jobs'] | null }) {
  const open = (jobs ?? []).filter(j => j.status === 'approved' && daysLeft(j.deadline) >= 0)
  const waiting = open.filter(j => j.pending > 0).sort((a, b) => b.pending - a.pending)
  const expiring = open.filter(j => daysLeft(j.deadline) <= 3 && j.accepted < j.slots)
  const items: ReactNode[] = []
  if (dash.pendingApplications > 0) {
    items.push(
      <Todo key="apps" icon={Inbox} tone="amber" to={waiting[0] ? `/employer/jobs/${waiting[0].id}/applicants` : '/employer/jobs'}>
        <b>{dash.pendingApplications} hồ sơ</b> đang chờ bạn trả lời
        {waiting[0] && <span className="text-slate-500"> · nhiều nhất ở “{waiting[0].title}”</span>}
      </Todo>,
    )
  }
  expiring.forEach(j => items.push(
    <Todo key={`exp-${j.id}`} icon={CalendarClock} tone="red" to={`/employer/jobs/${j.id}/applicants`}>
      “{j.title}” {daysLeft(j.deadline) === 0 ? 'hết hạn hôm nay' : `còn ${daysLeft(j.deadline)} ngày`},
      mới nhận {j.accepted}/{j.slots} người
    </Todo>,
  ))
  if (dash.pendingJobs > 0) {
    items.push(
      <Todo key="pending" icon={Clock} tone="slate" to="/employer/jobs?tab=pending">
        <b>{dash.pendingJobs} tin</b> đang chờ quản trị viên duyệt
      </Todo>,
    )
  }

  return (
    <section className="card p-2">
      <h2 className="px-3 pt-2 pb-1 text-sm font-semibold text-slate-500">Việc cần làm</h2>
      {items.length > 0 ? (
        <ul>{items}</ul>
      ) : (
        <p className="flex items-center gap-2 px-3 py-2.5 text-sm text-slate-600">
          <BadgeCheck className="h-5 w-5 text-emerald-600" />Bạn đã xử lý hết hồ sơ.
        </p>
      )}
    </section>
  )
}

/** Tiến độ các tin đang tuyển: đã nhận / cần tuyển, lượt xem, hồ sơ chờ. */
function JobProgress({ jobs }: { jobs: EmployerStats['jobs'] }) {
  const open = jobs.filter(j => j.status === 'approved' && daysLeft(j.deadline) >= 0 && j.accepted < j.slots)
    .sort((a, b) => b.postedAt.localeCompare(a.postedAt))
    .slice(0, 5)
  return (
    <section className="card">
      <div className="flex items-baseline justify-between px-5 pt-4 pb-2">
        <h2 className="font-semibold">Tin đang tuyển</h2>
        <Link to="/employer/stats" className="text-sm font-medium text-brand-700 hover:underline">Theo dõi</Link>
      </div>
      {open.length === 0 ? (
        <p className="px-5 pb-5 text-sm text-slate-500">Chưa có tin nào đang tuyển.</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {open.map(j => {
            const pct = Math.min(100, Math.round((j.accepted / Math.max(1, j.slots)) * 100))
            return (
              <li key={j.id}>
                <Link to={`/employer/jobs/${j.id}/applicants`} className="block px-5 py-3 hover:bg-slate-50">
                  <p className="truncate text-sm font-medium text-slate-900">{j.title}</p>
                  <div className="mt-2 h-1.5 overflow-hidden bg-slate-100">
                    <div className="h-full bg-brand-600" style={{ width: `${pct}%` }} />
                  </div>
                  <p className="mt-1.5 flex flex-wrap gap-x-3 text-xs text-slate-500">
                    <span>Đã nhận <b className="tabular-nums text-slate-700">{j.accepted}/{j.slots}</b></span>
                    <span className="inline-flex items-center gap-1"><Eye className="h-3.5 w-3.5" /><span className="tabular-nums">{j.views}</span></span>
                    {j.pending > 0 && <span className="text-amber-700">{j.pending} chờ xử lý</span>}
                  </p>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

export default function EmployerDashboard() {
  const { user } = useAuth()
  const dash = useApi(() => employerApi.dashboard(), [], { live: true })
  // Tiến độ từng tin lấy từ trang Theo dõi tuyển dụng; lỗi thì trang vẫn hiện phần còn lại
  const stats = useApi(() => employerApi.stats(), [], { live: true })

  if (dash.loading) return <Loading />
  if (dash.error || !dash.data) return <ErrorBox message={dash.error} onRetry={dash.reload} />
  const d = dash.data
  const jobs = stats.data?.jobs ?? null

  return (
    <>
      <header className="mb-6 flex flex-wrap items-center gap-4">
        <Avatar role="employer" userId={user?.id} name={user?.name ?? ''} size="lg" />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-xl font-bold text-slate-900 sm:text-2xl">{user?.name}</h1>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-500">
            {d.verificationStatus === 'verified' && (
              <span className="inline-flex items-center gap-1 text-emerald-700"><BadgeCheck className="h-4 w-4" />Đã xác minh</span>
            )}
            <span><b className="tabular-nums text-slate-700">{d.openJobs}</b> tin đang tuyển</span>
            <span><b className="tabular-nums text-slate-700">{d.acceptedApplications}</b> người đã nhận</span>
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/employer/candidates" className="btn btn-outline"><UserSearch className="h-4 w-4" />Tìm ứng viên</Link>
          <Link to="/employer/jobs/new" className="btn btn-primary"><Plus className="h-4 w-4" />Đăng tin</Link>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-6">
          <TodoList dash={d} jobs={jobs} />

          <section className="card">
            <h2 className="px-5 pt-4 pb-2 font-semibold">Hồ sơ mới</h2>
            {d.recent.length === 0 ? (
              <p className="px-5 pb-5 text-sm text-slate-500">Chưa có ai ứng tuyển.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {d.recent.map(app => {
                  const s = applicationLabel(app, 'employer')
                  const about = [app.school, app.major].filter(Boolean).join(' · ')
                  return (
                    <li key={app.id}>
                      <Link to={`/employer/jobs/${app.jobId}/applicants`} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50">
                        <Avatar role="student" userId={app.studentId} name={app.studentName} />
                        <div className="min-w-0 flex-1">
                          <p className="flex flex-wrap items-baseline gap-x-2">
                            <span className="font-medium text-slate-900">{app.studentName}</span>
                            <span className="text-xs text-slate-400">{ago(app.appliedAt)}</span>
                          </p>
                          {about && <p className="truncate text-sm text-slate-500">{about}</p>}
                          <p className="truncate text-xs text-slate-500">Ứng tuyển “{app.jobTitle}”</p>
                          <span className="mt-1.5 inline-flex sm:hidden"><Badge tone={s.tone}>{s.label}</Badge></span>
                        </div>
                        <span className="hidden sm:inline-flex"><Badge tone={s.tone}>{s.label}</Badge></span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        </div>

        {jobs && <JobProgress jobs={jobs} />}
      </div>
    </>
  )
}
