import { Link } from 'react-router-dom'
import ColumnChart from '../../components/ColumnChart'
import { TierTag } from '../../components/JobCard'
import { Badge, EmptyState, ErrorBox, Loading, PageHeader, StatCard } from '../../components/ui'
import { employerApi } from '../../lib/endpoints'
import { daysLeft, deadlineText, formatDate } from '../../lib/format'
import { JOB_STATUS } from '../../lib/labels'
import { useApi } from '../../lib/useApi'
import type { EmployerStats } from '../../types'

type JobRow = EmployerStats['jobs'][number]

/** Thanh tiến độ "đã nhận / cần tuyển": đầy khi tuyển đủ người. */
function Filled({ accepted, slots }: { accepted: number; slots: number }) {
  const done = accepted >= slots
  return (
    <div className="min-w-24">
      <div className="flex justify-between gap-2 tabular-nums">
        <span className="font-medium text-slate-900">{accepted}/{slots}</span>
        {done && <span className="text-xs text-emerald-700">Đủ người</span>}
      </div>
      <div className="mt-1 h-1.5 rounded-full bg-slate-100">
        {accepted > 0 && <div className="h-1.5 rounded-full" style={{ width: `${Math.min(100, (accepted / slots) * 100)}%`, background: 'var(--viz-1)' }} />}
      </div>
    </div>
  )
}

/** Hạn nộp hồ sơ của một tin: còn mấy ngày (cảnh báo khi còn từ 3 ngày trở xuống), hoặc đã hết hạn. */
function Deadline({ job }: { job: JobRow }) {
  const open = job.status === 'approved'
  const left = daysLeft(job.deadline)
  return (
    <div className="whitespace-nowrap">
      <div className={open && left >= 0 && left <= 3 ? 'font-medium text-amber-700' : 'text-slate-900'}>
        {open ? deadlineText(job.deadline) : '—'}
      </div>
      <div className="text-xs text-slate-500">{formatDate(job.deadline)}</div>
    </div>
  )
}

/**
 * Theo dõi quá trình tuyển dụng: tổng lượt xem, hồ sơ, số người đã nhận; hồ sơ nhận được theo ngày;
 * và tiến độ của từng tin (lượt xem → hồ sơ → đã nhận trên số cần tuyển, còn hạn mấy ngày).
 */
export default function EmployerStatsPage() {
  const stats = useApi(() => employerApi.stats(), [])
  if (stats.loading && !stats.data) return <Loading />
  if (stats.error || !stats.data) return <ErrorBox message={stats.error} onRetry={stats.reload} />
  const { totals, days, daily, jobs } = stats.data
  // Trong 100 người xem tin thì bao nhiêu người nộp hồ sơ
  const rate = totals.views > 0 ? Math.round((totals.applications / totals.views) * 100) : null

  return (
    <>
      <PageHeader
        title="Theo dõi tuyển dụng"
        description="Mỗi tin thu hút bao nhiêu lượt xem, nhận bao nhiêu hồ sơ, đã tuyển được mấy người và còn hạn tới khi nào."
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Tin đang tuyển" value={totals.openJobs} />
        <StatCard label="Lượt xem tin" value={totals.views.toLocaleString('vi-VN')} hint="Một người xem lại trong 30 phút chỉ tính một lượt" />
        <StatCard
          label="Hồ sơ nhận được"
          value={totals.applications}
          hint={rate == null ? undefined : `Cứ 100 lượt xem có ${rate} hồ sơ`}
        />
        <StatCard label="Hồ sơ chờ xử lý" value={totals.pending} hint={`Đã nhận ${totals.accepted} người`} />
      </div>

      <section className="card mt-6 min-w-0 p-5">
        <h2 className="mb-4 font-semibold">Hồ sơ nhận được trong {days} ngày gần nhất</h2>
        <ColumnChart
          points={daily.map(d => {
            const [y, m, day] = d.date.split('-')
            return { label: `${day}/${m}`, title: `${day}/${m}/${y}`, values: [d.applications] }
          })}
          series={[{ name: 'Hồ sơ', color: '--viz-1' }]}
          empty={`Chưa nhận được hồ sơ nào trong ${days} ngày gần nhất.`}
        />
      </section>

      <section className="card mt-6 overflow-x-auto">
        <h2 className="border-b border-slate-200 px-5 py-4 font-semibold">Tiến độ từng tin <span className="text-slate-400">({jobs.length})</span></h2>
        {jobs.length ? (
          <table className="w-full min-w-[760px] text-sm">
            <thead className="bg-slate-50 text-left text-xs text-slate-500 uppercase">
              <tr>
                <th className="px-5 py-3 font-semibold">Tin tuyển dụng</th>
                <th className="px-4 py-3 text-right font-semibold">Lượt xem</th>
                <th className="px-4 py-3 text-right font-semibold">Hồ sơ</th>
                <th className="px-4 py-3 font-semibold">Đã nhận</th>
                <th className="px-4 py-3 font-semibold">Hạn nộp</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {jobs.map(job => {
                // Tin đã duyệt nhưng quá hạn nộp thì không còn hiển thị cho sinh viên: ghi rõ là hết hạn
                const expired = job.status === 'approved' && daysLeft(job.deadline) < 0
                const s = expired ? { label: 'Hết hạn', tone: 'slate' as const } : JOB_STATUS[job.status]
                const isPublic = job.status === 'approved' || job.status === 'closed'
                return (
                  <tr key={job.id} className="align-top">
                    <td className="px-5 py-3">
                      {isPublic
                        ? <Link to={`/jobs/${job.id}`} className="font-medium text-slate-900 hover:text-brand-700">{job.title}</Link>
                        : <span className="font-medium text-slate-900">{job.title}</span>}
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <Badge tone={s.tone}>{s.label}</Badge>
                        <TierTag tier={job.tier} />
                        <span className="text-xs text-slate-500">Đăng {formatDate(job.postedAt)}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">{job.views.toLocaleString('vi-VN')}</td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      <span className="font-medium text-slate-900">{job.applications}</span>
                      {job.pending > 0 && <div className="text-xs whitespace-nowrap text-amber-700">{job.pending} chờ xử lý</div>}
                      {job.rejected > 0 && <div className="text-xs whitespace-nowrap text-slate-500">{job.rejected} không phù hợp</div>}
                    </td>
                    <td className="px-4 py-3"><Filled accepted={job.accepted} slots={job.slots} /></td>
                    <td className="px-4 py-3"><Deadline job={job} /></td>
                    <td className="px-4 py-3 text-right">
                      <Link to={`/employer/jobs/${job.id}/applicants`} className="btn btn-outline btn-sm">Ứng viên</Link>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        ) : (
          <div className="p-5">
            <EmptyState title="Bạn chưa đăng tin nào" action={<Link to="/employer/jobs/new" className="btn btn-primary">Đăng tin đầu tiên</Link>} />
          </div>
        )}
      </section>
    </>
  )
}
