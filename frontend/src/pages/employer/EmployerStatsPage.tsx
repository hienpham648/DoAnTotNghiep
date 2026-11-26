import { Link } from 'react-router-dom'
import ColumnChart from '../../components/ColumnChart'
import { TierTag } from '../../components/JobCard'
import { Badge, EmptyState, ErrorBox, Loading, StatStrip } from '../../components/ui'
import { employerApi } from '../../lib/endpoints'
import { daysLeft, formatDate } from '../../lib/format'
import { JOB_STATUS } from '../../lib/labels'
import { useApi } from '../../lib/useApi'
import type { EmployerStats } from '../../types'

type JobRow = EmployerStats['jobs'][number]

const isOpen = (j: JobRow) => j.status === 'approved' && daysLeft(j.deadline) >= 0

function Status({ job }: { job: JobRow }) {
  const expired = job.status === 'approved' && daysLeft(job.deadline) < 0
  const s = expired ? { label: 'Hết hạn', tone: 'slate' as const } : JOB_STATUS[job.status]
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      <Badge tone={s.tone}>{s.label}</Badge>
      {job.tier !== 'standard' && <TierTag tier={job.tier} />}
    </span>
  )
}

/** Đã nhận / cần tuyển, kèm thanh tiến độ. */
function Filled({ job }: { job: JobRow }) {
  const pct = Math.min(100, (job.accepted / Math.max(1, job.slots)) * 100)
  return (
    <div className="w-24">
      <span className="tabular-nums"><b className="text-slate-900">{job.accepted}</b><span className="text-slate-500">/{job.slots}</span></span>
      <div className="mt-1 h-1.5 bg-slate-100">
        <div className="h-1.5 bg-brand-600" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

/** Hạn nộp; tin đang tuyển thì ghi thêm còn mấy ngày (tô đỏ khi còn từ 3 ngày). */
function Deadline({ job }: { job: JobRow }) {
  const left = daysLeft(job.deadline)
  return (
    <div className="whitespace-nowrap">
      <div className="text-slate-700">{formatDate(job.deadline)}</div>
      {isOpen(job) && (
        <div className={`text-xs ${left <= 3 ? 'font-medium text-red-600' : 'text-slate-500'}`}>
          {left === 0 ? 'Hết hạn hôm nay' : `Còn ${left} ngày`}
        </div>
      )}
    </div>
  )
}

function Applications({ job }: { job: JobRow }) {
  return (
    <>
      <span className="font-medium text-slate-900 tabular-nums">{job.applications}</span>
      {job.pending > 0 && <span className="ml-1.5 text-xs text-amber-700">({job.pending} chờ)</span>}
    </>
  )
}

const WEEKDAYS = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy']

/** "2026-11-26" thành các phần ngày, tháng, năm và thứ (không qua múi giờ). */
function dayParts(iso: string) {
  const [y, m, d] = iso.split('-')
  return { short: `${d}/${m}`, full: `${d}/${m}/${y}`, weekday: WEEKDAYS[new Date(Number(y), Number(m) - 1, Number(d)).getDay()] }
}

/** Biểu đồ hồ sơ nhận được theo ngày, kèm tổng, 7 ngày gần nhất (so với 7 ngày trước đó) và ngày nhiều nhất. */
function DailyApplications({ days, daily }: { days: number; daily: EmployerStats['daily'] }) {
  const sum = (list: EmployerStats['daily']) => list.reduce((a, d) => a + d.applications, 0)
  const total = sum(daily)
  const week = sum(daily.slice(-7))
  const diff = week - sum(daily.slice(-14, -7))
  // Nhiều ngày bằng nhau thì lấy ngày gần nhất
  const best = daily.reduce<EmployerStats['daily'][number] | null>((b, d) => (d.applications > 0 && d.applications >= (b?.applications ?? 0) ? d : b), null)

  return (
    <section className="card mt-6 min-w-0 p-5">
      <h2 className="font-semibold">Hồ sơ nhận được trong {days} ngày gần nhất</h2>
      <dl className="mt-3 mb-5 flex flex-wrap gap-x-10 gap-y-3">
        <div>
          <dt className="text-xs text-slate-500">Tổng {days} ngày</dt>
          <dd className="text-xl font-bold tabular-nums text-slate-900">{total}</dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">7 ngày gần nhất</dt>
          <dd className="flex items-baseline gap-2">
            <span className="text-xl font-bold tabular-nums text-slate-900">{week}</span>
            <span className={`text-xs ${diff > 0 ? 'text-emerald-700' : diff < 0 ? 'text-red-600' : 'text-slate-500'}`}>
              {diff === 0 ? 'bằng 7 ngày trước' : `${diff > 0 ? 'tăng' : 'giảm'} ${Math.abs(diff)} so với 7 ngày trước`}
            </span>
          </dd>
        </div>
        {best && (
          <div>
            <dt className="text-xs text-slate-500">Ngày nhiều nhất</dt>
            <dd className="flex items-baseline gap-2">
              <span className="text-xl font-bold tabular-nums text-slate-900">{best.applications}</span>
              <span className="text-xs text-slate-500">{dayParts(best.date).weekday}, {dayParts(best.date).short}</span>
            </dd>
          </div>
        )}
      </dl>
      <ColumnChart
        points={daily.map(d => {
          const p = dayParts(d.date)
          return { label: p.short, title: `${p.weekday}, ${p.full}`, values: [d.applications] }
        })}
        series={[{ name: 'Hồ sơ', color: '--color-brand-500' }]}
        empty={`Chưa nhận được hồ sơ nào trong ${days} ngày gần nhất.`}
        height={208}
        valueLabels
      />
    </section>
  )
}

export default function EmployerStatsPage() {
  const stats = useApi(() => employerApi.stats(), [])
  if (stats.loading && !stats.data) return <Loading />
  if (stats.error || !stats.data) return <ErrorBox message={stats.error} onRetry={stats.reload} />
  const { totals, days, daily, jobs } = stats.data
  const openJobs = jobs.filter(isOpen)
  const shown = openJobs

  return (
    <>
      <h1 className="mb-5 text-2xl font-bold text-slate-900">Theo dõi tuyển dụng</h1>

      <StatStrip items={[
        { label: 'Tin đang tuyển', value: totals.openJobs },
        { label: 'Lượt xem tin', value: totals.views.toLocaleString('vi-VN') },
        {
          label: 'Hồ sơ nhận được',
          value: totals.applications,
          note: totals.pending > 0 && <span className="text-amber-700">{totals.pending} hồ sơ chờ xử lý</span>,
        },
        { label: 'Đã nhận', value: totals.accepted },
      ]} />

      <DailyApplications days={days} daily={daily} />

      <section className="card mt-6">
        <h2 className="px-5 py-4 font-semibold">
          Tin đang tuyển <span className="font-normal text-slate-400">({openJobs.length})</span>
        </h2>

        {!jobs.length ? (
          <div className="p-5">
            <EmptyState title="Bạn chưa đăng tin nào" action={<Link to="/employer/jobs/new" className="btn btn-primary">Đăng tin đầu tiên</Link>} />
          </div>
        ) : !shown.length ? (
          <p className="border-t border-slate-200 px-5 py-8 text-center text-sm text-slate-500">Không có tin nào đang tuyển.</p>
        ) : (
          <>
            {/* Màn hình rộng: bảng */}
            <table className="hidden w-full table-fixed text-sm xl:table">
              <thead className="border-y border-slate-200 bg-slate-50 text-left text-slate-500">
                <tr>
                  <th className="px-5 py-2.5 font-medium">Tin tuyển dụng</th>
                  <th className="w-24 px-3 py-2.5 text-right font-medium">Lượt xem</th>
                  <th className="w-28 px-3 py-2.5 text-right font-medium">Hồ sơ</th>
                  <th className="w-32 px-3 py-2.5 font-medium">Đã nhận</th>
                  <th className="w-32 px-3 py-2.5 font-medium">Hạn nộp</th>
                  <th className="w-32 px-5 py-2.5" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {shown.map(job => (
                  <tr key={job.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3">
                      <p className="truncate font-medium text-slate-900">{job.title}</p>
                      <div className="mt-1"><Status job={job} /></div>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-slate-700">{job.views.toLocaleString('vi-VN')}</td>
                    <td className="px-4 py-3 text-right whitespace-nowrap"><Applications job={job} /></td>
                    <td className="px-4 py-3"><Filled job={job} /></td>
                    <td className="px-4 py-3"><Deadline job={job} /></td>
                    <td className="px-5 py-3 text-right">
                      <Link to={`/employer/jobs/${job.id}/applicants`} className="btn btn-outline btn-sm whitespace-nowrap">Ứng viên</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Màn hình hẹp hơn: mỗi tin một thẻ, số nào cũng có chữ đi kèm */}
            <ul className="divide-y divide-slate-100 border-t border-slate-200 xl:hidden">
              {shown.map(job => (
                <li key={job.id}>
                  <Link to={`/employer/jobs/${job.id}/applicants`} className="block px-5 py-4">
                    <p className="font-medium text-slate-900">{job.title}</p>
                    <div className="mt-1"><Status job={job} /></div>
                    <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 text-sm sm:grid-cols-4">
                      <div><dt className="text-xs text-slate-500">Lượt xem</dt><dd className="tabular-nums text-slate-700">{job.views.toLocaleString('vi-VN')}</dd></div>
                      <div><dt className="text-xs text-slate-500">Hồ sơ</dt><dd><Applications job={job} /></dd></div>
                      <div><dt className="text-xs text-slate-500">Đã nhận</dt><dd><Filled job={job} /></dd></div>
                      <div><dt className="text-xs text-slate-500">Hạn nộp</dt><dd><Deadline job={job} /></dd></div>
                    </dl>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </>
  )
}
