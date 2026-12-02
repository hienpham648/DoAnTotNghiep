import { Building2, CalendarClock, Clock3, FileText, Heart, Link2, MapPin, Send, Users, Wallet } from 'lucide-react'
import { lazy, Suspense, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import ChatButton from '../../components/ChatButton'
import FlashNotice from '../../components/FlashNotice'
import { CompactJobCard, TierTag } from '../../components/JobCard'
import ReportJobButton from '../../components/ReportJobButton'
import { Avatar, Badge, EmptyState, Loading, Notice } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { useSavedJobs } from '../../context/SavedJobsContext'
import { errorMessage } from '../../lib/api'
import { publicApi, studentApi } from '../../lib/endpoints'
import { daysLeft, deadlineText, formatDate, formatSalary, formatWeekly } from '../../lib/format'
import { APPLICATION_STATUS, EMPLOYMENT_TYPE_LABEL, SALARY_UNIT_LABEL, SHIFT_LABEL } from '../../lib/labels'
import { openPdf } from '../../lib/openPdf'
import { MatchBox } from '../../components/Match'
import { CompanyRating } from '../../components/Stars'
import { JobImages } from '../../components/JobImages'
import { missingProfileFields } from '../../lib/profile'
import { useApi } from '../../lib/useApi'
import type { Job } from '../../types'

// Bản đồ chỉ tải khi tin có vị trí (thư viện bản đồ khá nặng)
const JobLocationMap = lazy(() => import('../../components/map/JobLocationMap'))

const applyBtn = 'btn btn-primary w-full py-3 text-base'

function ApplyPanel({ job, filled }: { job: Job; filled: boolean }) {
  // Đơn đang có (chưa hủy) của sinh viên cho tin này, và tên CV trong hồ sơ
  const mine = useApi(() => studentApi.applications(), [job.id], { live: true })
  const profile = useApi(() => studentApi.profile(), [])
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)

  // Nút "Lưu công việc này" luôn đứng ngang hàng với nút chính của khối này (ứng tuyển, nhắn tin, cập nhật hồ sơ),
  // kể cả khi phía trên nút chính có dòng trạng thái hay thông báo.
  const withSave = (main: ReactNode) => (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
      <div className="min-w-0 flex-1">{main}</div>
      <SaveJobButton job={job} />
    </div>
  )

  if (mine.loading) return withSave(<p className="text-sm text-slate-500">Đang tải…</p>)
  const existing = mine.data?.find(a => a.job.id === job.id && a.status !== 'cancelled')

  if (existing) {
    const s = existing.completedAt ? { label: 'Đã hoàn thành', tone: 'blue' as const } : APPLICATION_STATUS[existing.status]
    return (
      <div className="space-y-2">
        <p className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
          Bạn đã ứng tuyển ngày {formatDate(existing.appliedAt)} <Badge tone={s.tone}>{s.label}</Badge>
        </p>
        {existing.completedAt && (
          <p className="text-sm text-slate-600">Bạn đã làm xong công việc này. Muốn làm lại thì nhắn tin với nhà tuyển dụng, không cần nộp hồ sơ lại.</p>
        )}
        {withSave(<ChatButton applicationId={existing.id} label="Nhắn tin với nhà tuyển dụng" className={applyBtn} />)}
        <Link to="/student/applications" className="block text-sm font-semibold text-brand-700 hover:underline">
          Xem hồ sơ đã ứng tuyển
        </Link>
      </div>
    )
  }

  // Sinh viên đã ứng tuyển vẫn xem được trạng thái ở trên; chưa ứng tuyển thì không nộp thêm được
  if (filled) {
    return withSave(<Notice tone="amber">Tin này đã tuyển đủ người.</Notice>)
  }

  if (profile.loading) return withSave(<p className="text-sm text-slate-500">Đang tải…</p>)
  const missing = profile.data ? missingProfileFields(profile.data, profile.data.schoolVerified) : []
  if (missing.length > 0) {
    return (
      <div className="space-y-3">
        <Notice tone="amber">Hãy cập nhật hồ sơ trước khi ứng tuyển. Còn thiếu: {missing.join(', ')}.</Notice>
        {withSave(<Link to="/student/profile" state={{ from: `/jobs/${job.id}` }} className={applyBtn}>Cập nhật hồ sơ</Link>)}
      </div>
    )
  }

  if (!open) {
    return withSave(
      <button type="button" className={applyBtn} onClick={() => setOpen(true)}>
        <Send className="h-5 w-5" />Ứng tuyển ngay
      </button>,
    )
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
  return withSave(
    <form onSubmit={onSubmit} className="space-y-3 rounded-xl border border-slate-200 p-4">
      <div>
        <span className="label">Hồ sơ gửi kèm</span>
        <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm">
          <p>Thông tin cá nhân, trường, ngành học trong hồ sơ</p>
          {cv ? (
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 shrink-0 text-red-500" />
              <span className="min-w-0 flex-1 truncate font-medium">{cv}</span>
              <button type="button" className="text-xs font-semibold text-brand-700 hover:underline" onClick={() => void openPdf(studentApi.cvBlob).catch(e => setError(errorMessage(e)))}>
                Xem
              </button>
            </div>
          ) : (
            <p className="text-amber-700">
              {job.cvRequired
                ? 'Tin này yêu cầu CV mà hồ sơ của bạn chưa có file CV. Hãy tải CV lên rồi quay lại ứng tuyển.'
                : 'Chưa có file CV. Tin này không cần CV nên bạn vẫn ứng tuyển được.'}
            </p>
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
        <button className="btn btn-primary flex-1" disabled={sending || (job.cvRequired && !cv)}>{sending ? 'Đang gửi…' : 'Gửi hồ sơ'}</button>
        <button type="button" className="btn btn-outline" onClick={() => setOpen(false)}>Hủy</button>
      </div>
    </form>,
  )
}

/** Nút "Lưu công việc này" có chữ (chỉ sinh viên). compact: chỉ hiện biểu tượng, dùng trên thanh dính đầu trang. */
function SaveJobButton({ job, compact = false }: { job: Job; compact?: boolean }) {
  const { user } = useAuth()
  const { savedJobIds, toggleSaved } = useSavedJobs()
  if (user?.role !== 'student') return null
  const saved = savedJobIds.includes(job.id)
  const label = saved ? 'Đã lưu công việc' : 'Lưu công việc này'
  return (
    <button
      type="button"
      aria-pressed={saved}
      title={label}
      onClick={() => void toggleSaved(job)}
      className={`btn btn-outline shrink-0 text-brand-700 ${compact ? 'px-3' : 'py-3 text-base'}`}
    >
      <Heart className="h-5 w-5" fill={saved ? 'currentColor' : 'none'} />
      {compact ? <span className="sr-only">{label}</span> : label}
    </button>
  )
}

function Fact({ icon, label, children, accent = false }: { icon: ReactNode; label: string; children: ReactNode; accent?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600">{icon}</span>
      <div className="min-w-0">
        <dt className="text-xs text-slate-500">{label}</dt>
        <dd className={`font-semibold ${accent ? 'text-brand-700' : 'text-slate-900'}`}>{children}</dd>
      </div>
    </div>
  )
}

function InfoCell({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="border-b border-slate-200 py-3 last:border-0 sm:[&:nth-last-child(-n+2)]:border-0">
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="mt-1 font-medium text-slate-900">{children}</dd>
    </div>
  )
}

/** Việc làm cùng ngành nghề đang tuyển (không tính tin đang xem). */
function SimilarJobs({ job }: { job: Job }) {
  const similar = useApi(() => publicApi.jobs({ category: job.category, limit: 7 }), [job.category])
  const list = similar.data?.filter(j => j.id !== job.id).slice(0, 6) ?? []
  return (
    <section className="card p-5">
      <h2 className="text-center text-lg font-semibold">Việc làm tương tự cho bạn</h2>
      {similar.loading ? (
        <Loading />
      ) : list.length ? (
        <div className="mt-4 grid grid-cols-1 gap-3">{list.map(j => <CompactJobCard key={j.id} job={j} />)}</div>
      ) : (
        <p className="mt-3 text-center text-sm text-slate-500">
          Chưa có việc làm khác cùng ngành. <Link to="/jobs" className="font-semibold text-brand-700 hover:underline">Xem tất cả việc làm</Link>
        </p>
      )}
    </section>
  )
}

const chipLink = 'rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-brand-50 hover:text-brand-700'

export default function JobDetailPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const detail = useApi(() => publicApi.job(id!), [id])
  const actions = useRef<HTMLDivElement>(null)
  // Khu vực nút ứng tuyển đã cuộn khuất: hiện thanh tóm tắt dính dưới thanh đầu trang
  const [scrolledPast, setScrolledPast] = useState(false)
  const [copied, setCopied] = useState(false)
  const loaded = !!detail.data

  useEffect(() => {
    const el = actions.current
    if (!el) return
    const observer = new IntersectionObserver(
      ([entry]) => setScrolledPast(!entry.isIntersecting && entry.boundingClientRect.top < 0),
      { rootMargin: '-64px 0px 0px 0px' },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [loaded])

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
  const { job, company, description, requirements, benefits, filled, imageCount, targetMajors } = detail.data
  const open = job.status === 'approved' && daysLeft(job.deadline) >= 0
  // Tin bị gỡ vì vi phạm: chỉ chủ tin và quản trị viên còn mở được trang này
  const removed = job.status === 'closed' && Boolean(job.rejectReason)
  // Nhà tuyển dụng đang xem tin của chính mình
  const isOwner = user?.role === 'employer' && user.id === job.companyId
  const weekly = formatWeekly(job.weeklyMin, job.weeklyMax)
  const days = job.daysMin == null ? null : job.daysMin === job.daysMax ? `${job.daysMin} buổi mỗi tuần` : `${job.daysMin} đến ${job.daysMax} buổi mỗi tuần`
  const schedule = [job.hoursPerShift != null ? `${String(job.hoursPerShift).replace('.', ',')} giờ mỗi ca` : null, days].filter(Boolean).join(', ')
  const shifts = job.shifts.map(s => SHIFT_LABEL[s]).join(', ')
  const canApply = open && !filled && !isOwner && (!user || user.role === 'student')

  function toActions() {
    actions.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <>
      {/* Thanh tóm tắt dính dưới thanh đầu trang khi đã cuộn qua nút ứng tuyển */}
      {scrolledPast && (
        <div className="fixed inset-x-0 top-16 z-10 border-b border-slate-200 bg-white">
          <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2.5">
            <Avatar role="employer" userId={company.id} name={company.name} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold text-slate-900">{job.title}</p>
              <p className="text-sm font-medium text-brand-700">{formatSalary(job)}</p>
            </div>
            {canApply && (
              <button type="button" className="btn btn-primary shrink-0" onClick={toActions}>
                <Send className="h-4 w-4" /><span className="hidden sm:inline">Ứng tuyển ngay</span>
              </button>
            )}
            <SaveJobButton job={job} compact />
          </div>
        </div>
      )}

      <div className="mx-auto max-w-7xl px-4 py-6">
        <FlashNotice />

        <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
          <article className="card min-w-0 flex-1 p-5 sm:p-6">
            {job.tier !== 'standard' && <div className="mb-2"><TierTag tier={job.tier} /></div>}
            <h1 className="text-2xl font-bold">{job.title}</h1>

            <dl className="mt-5 grid gap-4 sm:grid-cols-2">
              <Fact icon={<Wallet className="h-5 w-5" />} label="Mức lương" accent>
                {formatSalary(job)}
                {weekly && <span className="block text-sm font-normal text-slate-500">≈ {weekly}</span>}
              </Fact>
              <Fact icon={<MapPin className="h-5 w-5" />} label="Khu vực tuyển">{job.city}</Fact>
              <Fact icon={<Clock3 className="h-5 w-5" />} label="Ca làm việc">{shifts}</Fact>
              <Fact icon={<Users className="h-5 w-5" />} label="Số lượng tuyển">{job.slots} người</Fact>
            </dl>

            <p className="mt-5 flex flex-wrap items-center gap-x-2 text-sm text-slate-600">
              <CalendarClock className="h-4 w-4 text-slate-400" />
              Hạn nộp hồ sơ: <b className="text-slate-900">{formatDate(job.deadline)}</b>
              <span className="text-slate-400">•</span>
              <span className="font-medium text-brand-700">{job.status === 'closed' ? 'Đã đóng' : deadlineText(job.deadline)}</span>
            </p>

            {/* Khu vực ứng tuyển */}
            <div ref={actions} className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-start">
              <div className="min-w-0 flex-1">
                {isOwner ? (
                  // Nhà tuyển dụng xem chính tin mình đăng
                  <div className="space-y-3">
                    <p className="text-sm text-slate-600">
                      <b className="text-slate-900">Đây là tin tuyển dụng của bạn.</b>{' '}
                      {removed ? `Tin đã bị gỡ do vi phạm. Lý do: ${job.rejectReason}` : !open ? 'Tin đã hết hạn nộp hoặc ngừng tuyển.' : filled ? 'Tin đã tuyển đủ người, không còn hiện ở danh sách việc làm.' : 'Sinh viên đang xem và ứng tuyển tin này.'}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <Link to={`/employer/jobs/${job.id}/applicants`} className="btn btn-primary">Xem ứng viên của tin này</Link>
                      <Link to="/employer/jobs" className="btn btn-outline">Quản lý tin tuyển dụng</Link>
                    </div>
                  </div>
                ) : removed ? (
                  <Notice tone="amber">Tin đã bị gỡ do vi phạm, người khác không còn xem được. Lý do: {job.rejectReason}</Notice>
                ) : !open ? (
                  <Notice tone="amber">Tin này đã hết hạn nộp hoặc ngừng tuyển.</Notice>
                ) : user?.role === 'student' ? (
                  <ApplyPanel job={job} filled={filled} />
                ) : filled ? (
                  <Notice tone="amber">Tin này đã tuyển đủ người.</Notice>
                ) : !user ? (
                  <Link to="/login" state={{ from: `/jobs/${job.id}` }} className={applyBtn}>
                    <Send className="h-5 w-5" />Đăng nhập để ứng tuyển
                  </Link>
                ) : (
                  <p className="text-sm text-slate-600">Chỉ tài khoản sinh viên mới ứng tuyển được.</p>
                )}
              </div>
              {/* Sinh viên đang xem khối ứng tuyển thì nút lưu đã nằm trong khối đó, ngang hàng với nút chính */}
              {!(user?.role === 'student' && open && !isOwner) && <SaveJobButton job={job} />}
            </div>

            <section className="mt-8">
              <h2 className="mb-3 text-xl font-semibold">Mô tả công việc</h2>
              <p className="whitespace-pre-line text-slate-700">{description}</p>
            </section>

            {imageCount > 0 && (
              <section className="mt-8">
                <h2 className="mb-3 text-xl font-semibold">Hình ảnh</h2>
                <JobImages jobId={job.id} count={imageCount} />
              </section>
            )}

            {requirements.length > 0 && (
              <section className="mt-8">
                <h2 className="mb-3 text-xl font-semibold">Yêu cầu công việc</h2>
                <ul className="space-y-1 text-slate-700">{requirements.map(r => <li key={r}>- {r}</li>)}</ul>
              </section>
            )}

            {benefits.length > 0 && (
              <section className="mt-8">
                <h2 className="mb-3 text-xl font-semibold">Quyền lợi</h2>
                <ul className="space-y-1 text-slate-700">{benefits.map(b => <li key={b}>- {b}</li>)}</ul>
              </section>
            )}

            <section className="mt-8">
              <h2 className="mb-3 text-xl font-semibold">Thông tin chung</h2>
              <dl className="grid rounded-xl bg-slate-50 px-4 sm:grid-cols-2 sm:gap-x-6">
                <InfoCell label="Ngày đăng">{formatDate(job.postedAt)}</InfoCell>
                <InfoCell label="Hình thức làm việc">{EMPLOYMENT_TYPE_LABEL[job.employmentType]}</InfoCell>
                <InfoCell label="Hạn nộp hồ sơ">{formatDate(job.deadline)}</InfoCell>
                <InfoCell label="Yêu cầu CV">{job.cvRequired ? 'Phải có file CV' : 'Không cần CV'}</InfoCell>
                <InfoCell label="Trả lương theo">{SALARY_UNIT_LABEL[job.salaryUnit].replace(/^./, c => c.toUpperCase())}</InfoCell>
                <InfoCell label="Số lượng tuyển">{job.slots}</InfoCell>
                {targetMajors.length > 0 && <InfoCell label="Ngành học phù hợp">{targetMajors.join(', ')}</InfoCell>}
                <InfoCell label="Ca làm việc">{shifts}</InfoCell>
                <InfoCell label="Mức lương">{formatSalary(job)}</InfoCell>
                {schedule && <InfoCell label="Thời gian làm">{schedule}</InfoCell>}
                {weekly && <InfoCell label="Ước tính thu nhập">{weekly}</InfoCell>}
                <InfoCell label="Ngành nghề">
                  <Link to={`/jobs?category=${encodeURIComponent(job.category)}`} className="text-brand-700 hover:underline">{job.category}</Link>
                </InfoCell>
              </dl>
            </section>

            <section className="mt-8">
              <h2 className="mb-3 text-xl font-semibold">Địa điểm làm việc</h2>
              {/* Tin có ghim vị trí: bản đồ tự hiện địa chỉ và nút chỉ đường bên dưới */}
              {job.latitude != null && job.longitude != null ? (
                <Suspense fallback={<Loading text="Đang tải bản đồ…" />}>
                  <JobLocationMap position={{ lat: job.latitude, lng: job.longitude }} address={`${job.address}, ${job.city}`} />
                </Suspense>
              ) : (
                <p className="flex gap-2 text-slate-700">
                  <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
                  <span><b className="text-brand-700">{job.city}:</b> {job.address}</span>
                </p>
              )}
            </section>

            <section className="mt-8 border-t border-slate-200 pt-6">
              <h2 className="mb-3 text-sm font-semibold">Từ khoá</h2>
              <div className="flex flex-wrap gap-2">
                <Link to={`/jobs?category=${encodeURIComponent(job.category)}`} className={chipLink}>{job.category}</Link>
                <Link to={`/jobs?city=${encodeURIComponent(job.city)}`} className={chipLink}>Việc làm {job.city}</Link>
                {job.shifts.map(s => (
                  <Link key={s} to={`/jobs?shifts=${s}`} className={chipLink}>Ca {SHIFT_LABEL[s].toLowerCase()}</Link>
                ))}
                <Link to={`/companies/${company.id}`} className={chipLink}>{company.name}</Link>
              </div>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 text-sm text-slate-600">
                  Chia sẻ
                  <button type="button" onClick={() => void copyLink()} className="inline-flex items-center gap-1.5 font-medium text-brand-700 hover:underline">
                    <Link2 className="h-4 w-4" />{copied ? 'Đã sao chép liên kết' : 'Sao chép liên kết'}
                  </button>
                </div>
                {/* Chỉ báo xấu được tin đang hiển thị */}
                {job.status === 'approved' && <ReportJobButton jobId={job.id} jobTitle={job.title} />}
              </div>
            </section>
          </article>

          <aside className="space-y-6 lg:w-96 lg:shrink-0">
            <MatchBox jobId={job.id} />
            <section className="card flex flex-col items-center p-6 text-center">
              <Avatar role="employer" userId={company.id} name={company.name} size="lg" />
              <h2 className="mt-3 text-lg font-semibold">{company.name}</h2>
              {company.verified && <div className="mt-1"><Badge tone="green">Đã xác minh</Badge></div>}
              <CompanyRating companyId={company.id} />
              <dl className="mt-4 w-full space-y-3 text-left text-sm text-slate-700">
                {(company.address || company.city) && (
                  <div className="flex gap-2">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                    <div><dt className="inline font-semibold">Địa chỉ: </dt><dd className="inline">{[company.address, company.city].filter(Boolean).join(', ')}</dd></div>
                  </div>
                )}
                {company.size && (
                  <div className="flex gap-2">
                    <Users className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                    <div><dt className="inline font-semibold">Quy mô: </dt><dd className="inline">{company.size} nhân viên</dd></div>
                  </div>
                )}
                {company.industry && (
                  <div className="flex gap-2">
                    <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                    <div><dt className="inline font-semibold">Lĩnh vực: </dt><dd className="inline">{company.industry}</dd></div>
                  </div>
                )}
              </dl>
              <Link to={`/companies/${company.id}`} className="mt-4 text-sm font-semibold text-brand-700 hover:underline">
                Xem trang công ty
              </Link>
            </section>

            <SimilarJobs job={job} />
          </aside>
        </div>
      </div>
    </>
  )
}
