import { Clock, Heart, MapPin, Navigation, Wallet } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useSavedJobs } from '../context/SavedJobsContext'
import { deadlineText, formatSalary, formatWeekly } from '../lib/format'
import { formatDistance } from '../lib/geo'
import { EMPLOYMENT_TYPE_LABEL, SHIFT_LABEL } from '../lib/labels'
import type { Job, JobTier } from '../types'
import { Avatar, Chip } from './ui'

/**
 * Nút lưu việc làm (hình trái tim) ở góc thẻ việc làm.
 * Sinh viên: bấm để lưu / bỏ lưu. Khách chưa đăng nhập: bấm thì sang trang đăng nhập rồi quay lại trang đang xem.
 * Nhà tuyển dụng và quản trị viên không lưu việc nên không hiện nút.
 */
export function SaveButton({ jobId }: { jobId: number }) {
  const { user } = useAuth()
  const { savedJobIds, toggleSaved } = useSavedJobs()
  const navigate = useNavigate()
  const location = useLocation()
  if (user && user.role !== 'student') return null
  const saved = !!user && savedJobIds.includes(jobId)
  const label = !user ? 'Đăng nhập để lưu việc làm' : saved ? 'Bỏ lưu' : 'Lưu việc làm'
  return (
    <button
      type="button"
      onClick={() => {
        if (user) void toggleSaved(jobId)
        else navigate('/login', { state: { from: location.pathname + location.search } })
      }}
      aria-pressed={saved}
      title={label}
      className={`rounded-lg p-2 transition-colors hover:bg-slate-100 ${saved ? 'text-brand-600' : 'text-brand-600/70 hover:text-brand-600'}`}
    >
      <Heart className="h-5 w-5" fill={saved ? 'currentColor' : 'none'} />
      <span className="sr-only">{label}</span>
    </button>
  )
}

/** Nhãn "Tuyển gấp" / "Nổi bật" cạnh tên tin; tin thường không có nhãn. */
export function TierTag({ tier }: { tier: JobTier }) {
  if (tier === 'standard') return null
  const urgent = tier === 'urgent'
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-md px-1.5 py-0.5 align-middle text-xs font-semibold ring-1 ring-inset ${
        urgent ? 'bg-red-50 text-red-700 ring-red-200' : 'bg-amber-50 text-amber-800 ring-amber-200'
      }`}
    >
      {urgent ? 'Tuyển gấp' : 'Nổi bật'}
    </span>
  )
}

/** footer: nội dung thêm ở cuối thẻ (ví dụ điểm phù hợp và lý do gợi ý). */
export default function JobCard({ job, footer }: { job: Job; footer?: ReactNode }) {
  return (
    <article className="card flex min-w-0 gap-4 p-4 transition-shadow hover:shadow-md sm:p-5">
      <Avatar role="employer" userId={job.companyId} name={job.companyName} />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <Link to={`/jobs/${job.id}`} className="font-semibold text-slate-900 hover:text-brand-700">
              {job.title}
            </Link>
            {job.tier !== 'standard' && <span className="ml-2"><TierTag tier={job.tier} /></span>}
            <p className="truncate text-sm text-slate-500">{job.companyName}</p>
          </div>
          <SaveButton jobId={job.id} />
        </div>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-slate-600">
          <span className="inline-flex items-center gap-1.5 font-medium text-brand-700">
            <Wallet className="h-4 w-4" />{formatSalary(job)}
          </span>
          {formatWeekly(job.weeklyMin, job.weeklyMax) && (
            <span className="inline-flex items-center gap-1.5 text-slate-500">≈ {formatWeekly(job.weeklyMin, job.weeklyMax)}</span>
          )}
          <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4 text-slate-400" />{job.city}</span>
          {job.distanceKm != null && (
            <span className="inline-flex items-center gap-1.5 font-medium text-brand-700">
              <Navigation className="h-4 w-4" />Cách {formatDistance(job.distanceKm)}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5"><Clock className="h-4 w-4 text-slate-400" />{deadlineText(job.deadline)}</span>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <Chip>{EMPLOYMENT_TYPE_LABEL[job.employmentType]}</Chip>
          <Chip>{job.cvRequired ? 'Yêu cầu CV' : 'Không cần CV'}</Chip>
          {job.shifts.map(s => <Chip key={s}>Ca {SHIFT_LABEL[s].toLowerCase()}</Chip>)}
        </div>
        {footer && <div className="mt-3 border-t border-slate-100 pt-3">{footer}</div>}
      </div>
    </article>
  )
}

/** Thẻ việc làm gọn: lưới 3 cột ở trang chủ, cột "Việc làm tương tự" ở trang chi tiết tin. */
export function CompactJobCard({ job }: { job: Job }) {
  return (
    <article className="card flex h-full min-w-0 flex-col p-4 transition-shadow hover:shadow-md">
      <div className="flex items-start justify-between gap-2">
        <Link to={`/jobs/${job.id}`} className="truncate font-semibold text-slate-900 hover:text-brand-700" title={job.title}>
          {job.title}
        </Link>
        <div className="-m-2 shrink-0"><SaveButton jobId={job.id} /></div>
      </div>
      <div className="mt-2 mb-3 flex gap-3">
        <Avatar role="employer" userId={job.companyId} name={job.companyName} />
        <div className="min-w-0 text-sm">
          <p className="truncate text-slate-500">{job.companyName}</p>
          <p className="mt-1 flex items-center gap-1.5 font-medium text-brand-700">
            <Wallet className="h-4 w-4 shrink-0" /><span className="truncate">{formatSalary(job)}</span>
          </p>
          {formatWeekly(job.weeklyMin, job.weeklyMax) && (
            <p className="mt-0.5 truncate pl-5.5 text-xs text-slate-500">≈ {formatWeekly(job.weeklyMin, job.weeklyMax)}</p>
          )}
          <p className="mt-1 flex items-center gap-1.5 text-slate-600">
            <MapPin className="h-4 w-4 shrink-0 text-slate-400" /><span className="truncate">{job.city}</span>
          </p>
        </div>
      </div>
      {/* Nhãn luôn trên một dòng (ngành nghề dài thì cắt bớt) để các thẻ cao bằng nhau */}
      <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 pt-3 text-sm">
        <span className="flex min-w-0 gap-1.5 whitespace-nowrap">
          <TierTag tier={job.tier} />
          <span className="min-w-0 truncate rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600" title={job.category}>{job.category}</span>
          <span className="shrink-0"><Chip>{EMPLOYMENT_TYPE_LABEL[job.employmentType]}</Chip></span>
        </span>
        <span className="inline-flex shrink-0 items-center gap-1.5 text-slate-600">
          <Clock className="h-4 w-4 text-slate-400" />{deadlineText(job.deadline)}
        </span>
      </div>
    </article>
  )
}
