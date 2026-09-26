import { Bookmark, Clock, MapPin, Navigation, Wallet } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useSavedJobs } from '../context/SavedJobsContext'
import { deadlineText, formatSalary } from '../lib/format'
import { formatDistance } from '../lib/geo'
import { SHIFT_LABEL } from '../lib/labels'
import type { Job } from '../types'
import { Avatar, Chip } from './ui'

export function SaveButton({ jobId }: { jobId: number }) {
  const { user } = useAuth()
  const { savedJobIds, toggleSaved } = useSavedJobs()
  if (user?.role !== 'student') return null
  const saved = savedJobIds.includes(jobId)
  return (
    <button
      type="button"
      onClick={() => void toggleSaved(jobId)}
      aria-pressed={saved}
      title={saved ? 'Bỏ lưu' : 'Lưu việc làm'}
      className={`rounded-lg p-2 transition-colors hover:bg-slate-100 ${saved ? 'text-brand-600' : 'text-slate-400'}`}
    >
      <Bookmark className="h-5 w-5" fill={saved ? 'currentColor' : 'none'} />
      <span className="sr-only">{saved ? 'Bỏ lưu' : 'Lưu việc làm'}</span>
    </button>
  )
}

/** footer: nội dung thêm ở cuối thẻ (ví dụ điểm phù hợp và lý do gợi ý). */
export default function JobCard({ job, footer }: { job: Job; footer?: ReactNode }) {
  return (
    <article className="card flex gap-4 p-4 transition-shadow hover:shadow-md sm:p-5">
      <Avatar role="employer" name={job.companyName} />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <Link to={`/jobs/${job.id}`} className="font-semibold text-slate-900 hover:text-brand-700">
              {job.title}
            </Link>
            <p className="truncate text-sm text-slate-500">{job.companyName}</p>
          </div>
          <SaveButton jobId={job.id} />
        </div>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-slate-600">
          <span className="inline-flex items-center gap-1.5 font-medium text-brand-700">
            <Wallet className="h-4 w-4" />{formatSalary(job)}
          </span>
          <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4 text-slate-400" />{job.city}</span>
          {job.distanceKm != null && (
            <span className="inline-flex items-center gap-1.5 font-medium text-sky-700">
              <Navigation className="h-4 w-4" />Cách {formatDistance(job.distanceKm)}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5"><Clock className="h-4 w-4 text-slate-400" />{deadlineText(job.deadline)}</span>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {job.shifts.map(s => <Chip key={s}>Ca {SHIFT_LABEL[s].toLowerCase()}</Chip>)}
        </div>
        {footer && <div className="mt-3 border-t border-slate-100 pt-3">{footer}</div>}
      </div>
    </article>
  )
}
