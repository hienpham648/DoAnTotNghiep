import { CalendarClock, FileText, MapPin, Users, Wallet } from 'lucide-react'
import { lazy, Suspense, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import ChatButton from '../../components/ChatButton'
import FlashNotice from '../../components/FlashNotice'
import { SaveButton } from '../../components/JobCard'
import { Avatar, Badge, Chip, EmptyState, Loading, Notice } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { errorMessage } from '../../lib/api'
import { publicApi, studentApi } from '../../lib/endpoints'
import { daysLeft, deadlineText, formatDate, formatSalary } from '../../lib/format'
import { APPLICATION_STATUS, SHIFT_LABEL } from '../../lib/labels'
import { openPdf } from '../../lib/openPdf'
import { missingProfileFields } from '../../lib/profile'
import { useApi } from '../../lib/useApi'
import type { Job } from '../../types'

// Bản đồ chỉ tải khi tin có vị trí (thư viện bản đồ khá nặng)
const JobLocationMap = lazy(() => import('../../components/map/JobLocationMap'))

function ApplyPanel({ job, filled }: { job: Job; filled: boolean }) {
  // Đơn đang có (chưa hủy) của sinh viên cho tin này, và tên CV trong hồ sơ
  const mine = useApi(() => studentApi.applications(), [job.id])
  const profile = useApi(() => studentApi.profile(), [])
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)

  if (mine.loading) return <p className="text-sm text-slate-500">Đang tải…</p>
  const existing = mine.data?.find(a => a.job.id === job.id && a.status !== 'cancelled')

  if (existing) {
    const s = APPLICATION_STATUS[existing.status]
    return (
      <div className="space-y-2">
        <p className="text-sm text-slate-600">Bạn đã ứng tuyển ngày {formatDate(existing.appliedAt)}</p>
        <Badge tone={s.tone}>{s.label}</Badge>
        <ChatButton applicationId={existing.id} label="Nhắn tin với nhà tuyển dụng" className="btn btn-primary w-full" />
        <Link to="/student/applications" className="block text-sm font-semibold text-brand-700 hover:underline">
          Xem hồ sơ đã ứng tuyển
        </Link>
      </div>
    )
  }

  // Sinh viên đã ứng tuyển vẫn xem được trạng thái ở trên; chưa ứng tuyển thì không nộp thêm được
  if (filled) {
    return <Notice tone="amber">Tin này đã tuyển đủ người.</Notice>
  }

  if (profile.loading) return <p className="text-sm text-slate-500">Đang tải…</p>
  const missing = profile.data ? missingProfileFields(profile.data) : []
  if (missing.length > 0) {
    return (
      <div className="space-y-3">
        <Notice tone="amber">Hãy cập nhật hồ sơ trước khi ứng tuyển. Còn thiếu: {missing.join(', ')}.</Notice>
        <Link to="/student/profile" state={{ from: `/jobs/${job.id}` }} className="btn btn-primary w-full">Cập nhật hồ sơ</Link>
      </div>
    )
  }

  if (!open) {
    return <button type="button" className="btn btn-primary w-full" onClick={() => setOpen(true)}>Ứng tuyển ngay</button>
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setSending(true)
    try {
      const created = await studentApi.apply(job.id, message.trim() || undefined)
      mine.setData(list => [created, ...(list ?? [])])
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSending(false)
    }
  }

  const cv = profile.data?.cvFileName
  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <div>
        <span className="label">Hồ sơ gửi kèm</span>
        <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm">
          <p>Thông tin cá nhân, trường, ngành, lịch rảnh trong hồ sơ</p>
          {cv ? (
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 shrink-0 text-red-500" />
              <span className="min-w-0 flex-1 truncate font-medium">{cv}</span>
              <button type="button" className="text-xs font-semibold text-brand-700 hover:underline" onClick={() => void openPdf(studentApi.cvBlob).catch(e => setError((e as Error).message))}>
                Xem
              </button>
            </div>
          ) : (
            <p className="text-amber-700">Chưa có file CV. Bạn vẫn ứng tuyển được, nhưng nên tải CV để tăng cơ hội.</p>
          )}
        </div>
        <Link to="/student/profile" state={{ from: `/jobs/${job.id}` }} className="mt-1 inline-block text-xs text-brand-700 hover:underline">
          {cv ? 'Đổi CV / cập nhật hồ sơ' : 'Tải CV lên trong trang Hồ sơ'}
        </Link>
      </div>
      <div>
        <label htmlFor="apply-msg" className="label">Lời nhắn cho nhà tuyển dụng</label>
        <textarea
          id="apply-msg"
          rows={3}
          maxLength={1000}
          className="input"
          value={message}
          onChange={e => setMessage(e.target.value)}
          placeholder="Ví dụ: em có thể làm 3 ca tối mỗi tuần"
        />
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex gap-2">
        <button className="btn btn-primary flex-1" disabled={sending}>{sending ? 'Đang gửi…' : 'Gửi hồ sơ'}</button>
        <button type="button" className="btn btn-outline" onClick={() => setOpen(false)}>Hủy</button>
      </div>
    </form>
  )
}

export default function JobDetailPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const detail = useApi(() => publicApi.job(id!), [id])

  if (detail.loading) return <Loading />
  if (detail.error || !detail.data) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <EmptyState
          title="Không tìm thấy tin tuyển dụng"
          description={detail.error || 'Tin có thể đã bị gỡ hoặc chưa được duyệt.'}
          action={<Link to="/jobs" className="btn btn-primary">Tìm việc khác</Link>}
        />
      </div>
    )
  }
  const { job, company, description, requirements, benefits, filled } = detail.data
  const open = job.status === 'approved' && daysLeft(job.deadline) >= 0
  // Nhà tuyển dụng đang xem tin của chính mình
  const isOwner = user?.role === 'employer' && user.id === job.companyId

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <FlashNotice />

      <div className="flex flex-col gap-6 lg:flex-row">
        <div className="min-w-0 flex-1 space-y-6">
          <section className="card p-6">
            <div className="flex gap-4">
              <Avatar role="employer" name={company.name} size="lg" />
              <div className="min-w-0 flex-1">
                <h1 className="text-2xl font-bold">{job.title}</h1>
                <Link to={`/companies/${company.id}`} className="text-slate-600 hover:text-brand-700">{company.name}</Link>
              </div>
              <SaveButton jobId={job.id} />
            </div>
            <dl className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="flex gap-3">
                <Wallet className="mt-0.5 h-5 w-5 text-brand-600" />
                <div><dt className="text-xs text-slate-500">Mức lương</dt><dd className="font-semibold text-brand-700">{formatSalary(job)}</dd></div>
              </div>
              <div className="flex gap-3">
                <MapPin className="mt-0.5 h-5 w-5 text-slate-400" />
                <div><dt className="text-xs text-slate-500">Địa điểm</dt><dd className="font-medium">{job.address}, {job.city}</dd></div>
              </div>
              <div className="flex gap-3">
                <CalendarClock className="mt-0.5 h-5 w-5 text-slate-400" />
                <div><dt className="text-xs text-slate-500">Hạn nộp</dt><dd className="font-medium">{formatDate(job.deadline)} · {deadlineText(job.deadline)}</dd></div>
              </div>
              <div className="flex gap-3">
                <Users className="mt-0.5 h-5 w-5 text-slate-400" />
                <div><dt className="text-xs text-slate-500">Số lượng cần tuyển</dt><dd className="font-medium">{job.slots} người</dd></div>
              </div>
            </dl>
            <div className="mt-5 flex flex-wrap gap-1.5">
              <Chip>{job.category}</Chip>
              {job.shifts.map(s => <Chip key={s}>Ca {SHIFT_LABEL[s].toLowerCase()}</Chip>)}
            </div>
          </section>

          <section className="card space-y-6 p-6">
            <div>
              <h2 className="mb-2 text-lg font-semibold">Mô tả công việc</h2>
              <p className="whitespace-pre-line text-slate-700">{description}</p>
            </div>
            {requirements.length > 0 && (
              <div>
                <h2 className="mb-2 text-lg font-semibold">Yêu cầu</h2>
                <ul className="list-disc space-y-1 pl-5 text-slate-700">{requirements.map(r => <li key={r}>{r}</li>)}</ul>
              </div>
            )}
            {benefits.length > 0 && (
              <div>
                <h2 className="mb-2 text-lg font-semibold">Quyền lợi</h2>
                <ul className="list-disc space-y-1 pl-5 text-slate-700">{benefits.map(b => <li key={b}>{b}</li>)}</ul>
              </div>
            )}
          </section>

          {job.latitude != null && job.longitude != null && (
            <section className="card p-6">
              <h2 className="mb-3 text-lg font-semibold">Địa điểm làm việc</h2>
              <Suspense fallback={<Loading text="Đang tải bản đồ…" />}>
                <JobLocationMap position={{ lat: job.latitude, lng: job.longitude }} address={`${job.address}, ${job.city}`} />
              </Suspense>
            </section>
          )}
        </div>

        <aside className="space-y-4 lg:w-80 lg:shrink-0">
          <div className="card p-5">
            {isOwner ? (
              // Nhà tuyển dụng xem chính tin mình đăng
              <div className="space-y-3">
                <p className="text-sm font-medium text-slate-900">Đây là tin tuyển dụng của bạn.</p>
                <p className="text-sm text-slate-500">
                  {!open ? 'Tin đã hết hạn nộp hoặc ngừng tuyển.' : filled ? 'Tin đã tuyển đủ người, không còn hiện ở danh sách việc làm.' : 'Sinh viên đang xem và ứng tuyển tin này.'}
                </p>
                <Link to={`/employer/jobs/${job.id}/applicants`} className="btn btn-primary w-full">Xem ứng viên của tin này</Link>
                <Link to="/employer/jobs" className="btn btn-outline w-full">Quản lý tin tuyển dụng</Link>
              </div>
            ) : !open ? (
              <Notice tone="amber">Tin này đã hết hạn nộp hoặc ngừng tuyển.</Notice>
            ) : user?.role === 'student' ? (
              <ApplyPanel job={job} filled={filled} />
            ) : filled ? (
              <Notice tone="amber">Tin này đã tuyển đủ người.</Notice>
            ) : !user ? (
              <div className="space-y-3">
                <p className="text-sm text-slate-600">Đăng nhập bằng tài khoản sinh viên để ứng tuyển.</p>
                <Link to="/login" state={{ from: `/jobs/${job.id}` }} className="btn btn-primary w-full">Đăng nhập để ứng tuyển</Link>
              </div>
            ) : (
              <p className="text-sm text-slate-600">Chỉ tài khoản sinh viên mới ứng tuyển được.</p>
            )}
          </div>

          <div className="card p-5">
            <h2 className="font-semibold">Thông tin nhà tuyển dụng</h2>
            {company.description && <p className="mt-2 text-sm text-slate-600">{company.description}</p>}
            <Link to={`/companies/${company.id}`} className="mt-3 inline-block text-sm font-semibold text-brand-700 hover:underline">
              Xem trang nhà tuyển dụng
            </Link>
          </div>
        </aside>
      </div>
    </div>
  )
}
