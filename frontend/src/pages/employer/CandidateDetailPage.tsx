import { Cake, FileText, FileX, Mail, MapPin, Phone, Send } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { StudentRating } from '../../components/Stars'
import { Avatar, Chip, EmptyState, Loading, Notice, KindBadge, educationLine } from '../../components/ui'
import { errorCode, errorMessage } from '../../lib/api'
import { employerApi } from '../../lib/endpoints'
import { formatDate, isDeletedEmail } from '../../lib/format'
import { SHIFT_LABEL } from '../../lib/labels'
import { openPdf } from '../../lib/openPdf'
import { useApi } from '../../lib/useApi'
import type { CandidateDetail } from '../../types'
import { openJobs, ViewQuota } from './CandidatesPage'

/** Mời ứng viên ứng tuyển một tin đang tuyển của mình: sinh viên nhận thông báo và email có liên kết tới tin. */
function InviteBox({ c, preset, onInvited }: { c: CandidateDetail; preset: string; onInvited: (c: CandidateDetail) => void }) {
  const jobs = useApi(() => employerApi.jobs(), [])
  const invited = new Set(c.invites.map(i => i.jobId))
  const choices = openJobs(jobs.data).filter(j => !invited.has(j.id) && !c.appliedJobIds.includes(j.id))
  const [picked, setPicked] = useState(preset)
  // Tin chọn sẵn mà đã mời / ứng viên đã ứng tuyển / hết hạn thì để trống
  const jobId = choices.some(j => String(j.id) === picked) ? picked : ''
  const [error, setError] = useState('')
  const [done, setDone] = useState('')
  const [busy, setBusy] = useState(false)

  async function invite() {
    setError('')
    setDone('')
    setBusy(true)
    try {
      const title = choices.find(j => String(j.id) === jobId)?.title
      onInvited(await employerApi.inviteCandidate(c.studentId, Number(jobId)))
      setDone(`Đã mời ứng tuyển “${title}”.`)
      setPicked('')
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="card p-5">
      <h2 className="font-semibold text-slate-900">Mời ứng tuyển</h2>
      {jobs.loading && !jobs.data ? (
        <Loading />
      ) : choices.length ? (
        <div className="mt-3 flex flex-col gap-2">
          <label htmlFor="inv-job" className="sr-only">Tin tuyển dụng</label>
          <select id="inv-job" className="input" value={jobId} onChange={e => setPicked(e.target.value)}>
            <option value="">Chọn tin tuyển dụng</option>
            {choices.map(j => <option key={j.id} value={j.id}>{j.title}</option>)}
          </select>
          <button type="button" className="btn btn-primary" disabled={!jobId || busy} onClick={() => void invite()}>
            <Send className="h-4 w-4" />Gửi lời mời
          </button>
        </div>
      ) : (
        <p className="mt-3 text-sm text-slate-500">
          {openJobs(jobs.data).length
            ? 'Đã mời vào mọi tin đang tuyển.'
            : <>Bạn chưa có tin nào đang tuyển. <Link to="/employer/jobs/new" className="text-brand-700 hover:underline">Đăng tin</Link></>}
        </p>
      )}
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      {done && <div className="mt-3"><Notice>{done}</Notice></div>}
      {c.invites.length > 0 && (
        <div className="mt-4 border-t border-slate-100 pt-3">
          <p className="text-sm font-medium text-slate-700">Đã mời</p>
          <ul className="mt-1 space-y-1 text-sm text-slate-600">
            {c.invites.map(i => (
              <li key={i.jobId}>
                <Link to={`/employer/jobs/${i.jobId}/applicants`} className="text-brand-700 hover:underline">{i.jobTitle}</Link>
                <span className="text-slate-400"> · {formatDate(i.invitedAt)}</span>
                {c.appliedJobIds.includes(i.jobId) && <span className="text-emerald-700"> · đã ứng tuyển</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}

/** Hồ sơ chi tiết của một ứng viên trong mục Tìm ứng viên (mở là tính vào giới hạn 10 hồ sơ mới mỗi ngày, trừ khi đang có gói mở khóa 24 giờ). */
export default function CandidateDetailPage() {
  const { id } = useParams()
  // Tin đang chọn ở trang Tìm ứng viên: ô mời ứng tuyển chọn sẵn tin này
  const preset = (useLocation().state as { jobId?: string } | null)?.jobId ?? ''
  // Hôm nay đã xem đủ số hồ sơ cho phép (mã CANDIDATE_VIEW_LIMIT): mời mở khóa 24 giờ
  const [limited, setLimited] = useState(false)
  const data = useApi(() => employerApi.candidate(id!)
    .then(d => { setLimited(false); return d })
    .catch(e => { setLimited(errorCode(e) === 'CANDIDATE_VIEW_LIMIT'); throw e }), [id])
  const [cvError, setCvError] = useState('')

  if (data.loading && !data.data) return <Loading />
  if (data.error || !data.data) {
    return limited ? (
      <EmptyState title="Hôm nay bạn đã xem đủ 10 hồ sơ" description="Mở khóa để xem không giới hạn hồ sơ ứng viên trong 24 giờ."
        action={<ViewQuota viewsLeft={0} passUntil={null} onUnlocked={data.reload} />} />
    ) : (
      <EmptyState title="Không mở được hồ sơ" description={data.error} />
    )
  }
  const c = data.data

  return (
    <>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <section className="card min-w-0 p-5">
          <div className="flex items-start gap-4">
            <Avatar role="student" userId={c.studentId} name={c.fullName} size="lg" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold text-slate-900">{c.fullName}</h1>
                <KindBadge kind={c.profileKind} />
              </div>
              <p className="text-sm text-slate-500">{educationLine(c)}</p>
              <StudentRating studentId={c.studentId} average={c.rating} count={c.reviewCount} />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-600">
            {c.phone && <a href={`tel:${c.phone}`} className="inline-flex items-center gap-1.5 hover:text-brand-700"><Phone className="h-4 w-4 text-slate-400" />{c.phone}</a>}
            {isDeletedEmail(c.email)
              ? <span className="inline-flex items-center gap-1.5"><Mail className="h-4 w-4 shrink-0 text-slate-400" />Email đã bị ẩn</span>
              : c.email && <a href={`mailto:${c.email}`} className="inline-flex min-w-0 items-center gap-1.5 break-all hover:text-brand-700"><Mail className="h-4 w-4 shrink-0 text-slate-400" />{c.email}</a>}
            {c.city && <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4 text-slate-400" />{c.city}</span>}
            {c.dateOfBirth && <span className="inline-flex items-center gap-1.5"><Cake className="h-4 w-4 text-slate-400" />{formatDate(c.dateOfBirth)}</span>}
          </div>
          {c.shifts.length > 0 && (
            <p className="mt-3 text-sm text-slate-600">Muốn làm ca: {c.shifts.map(s => SHIFT_LABEL[s].toLowerCase()).join(', ')}</p>
          )}
          {c.bio && <p className="mt-3 whitespace-pre-line text-sm text-slate-700">{c.bio}</p>}
          {c.skills.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-slate-500">Kỹ năng:</span>
              {c.skills.map(k => <Chip key={k}>{k}</Chip>)}
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4 text-sm">
            {c.cvFileName ? (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                title={c.cvFileName}
                onClick={() => { setCvError(''); void openPdf(() => employerApi.candidateCvBlob(c.studentId)).catch(e => setCvError((e as Error).message)) }}
              >
                <FileText className="h-4 w-4 text-red-500" />Xem CV
              </button>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-500">
                <FileX className="h-4 w-4" />Chưa có CV
              </span>
            )}
            <span className="text-slate-500"><ViewQuota viewsLeft={c.viewsLeft} passUntil={c.passUntil} onUnlocked={data.reload} /></span>
          </div>
          {cvError && <p className="mt-2 text-sm text-red-600">{cvError}</p>}
        </section>

        <div className="min-w-0">
          <InviteBox c={c} preset={preset} onInvited={updated => data.setData(() => updated)} />
        </div>
      </div>
    </>
  )
}
