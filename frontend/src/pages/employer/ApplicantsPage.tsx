import { Cake, FileText, FileX, Mail, MapPin, Phone } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import ChatButton from '../../components/ChatButton'
import { StudentRating } from '../../components/Stars'
import { Avatar, Badge, Chip, EmptyState, Loading, Notice, PageHeader, KindBadge, educationLine } from '../../components/ui'
import { errorMessage } from '../../lib/api'
import { employerApi } from '../../lib/endpoints'
import { formatDate, isDeletedEmail } from '../../lib/format'
import { applicationLabel } from '../../lib/labels'
import { openPdf } from '../../lib/openPdf'
import { useApi } from '../../lib/useApi'
import { usePaged } from '../../lib/usePaged'
import type { Applicant, ApplicationStage, Job } from '../../types'

/**
 * Soạn email mời phỏng vấn (giống TopCV: lời mời gửi qua email, không hẹn lịch trên trang).
 * Nội dung điền sẵn một mẫu để nhà tuyển dụng sửa: thời gian, địa điểm, người liên hệ.
 */
function InviteForm({ app, job, onSent, onClose }: { app: Applicant; job: Job; onSent: () => void; onClose: () => void }) {
  const place = [job.address, job.city].filter(Boolean).join(', ')
  const [subject, setSubject] = useState(`Mời phỏng vấn vị trí ${job.title} - ${job.companyName}`)
  const [content, setContent] = useState(
    `Chào ${app.studentName},\n\n${job.companyName} cảm ơn bạn đã ứng tuyển vị trí "${job.title}". `
    + 'Chúng tôi mời bạn tham gia buổi phỏng vấn:\n\n'
    + '- Thời gian: \n'
    + `- Địa điểm: ${place}\n`
    + '- Mang theo: CCCD\n\n'
    + 'Bạn vui lòng phản hồi qua email, điện thoại hoặc nhắn tin trên ViệcSV để xác nhận.\n\nTrân trọng.',
  )
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function send() {
    setError('')
    setBusy(true)
    try {
      await employerApi.inviteInterview(app.id, subject.trim(), content.trim())
      onSent()
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <div className="mt-3 space-y-3 rounded-lg border border-slate-200 p-3">
      <p className="text-sm font-semibold text-slate-900">Gửi email mời phỏng vấn tới {app.email}</p>
      <div>
        <label className="label" htmlFor={`iv-sub-${app.id}`}>Tiêu đề</label>
        <input id={`iv-sub-${app.id}`} className="input" maxLength={150} value={subject} onChange={e => setSubject(e.target.value)} />
      </div>
      <div>
        <label className="label" htmlFor={`iv-body-${app.id}`}>Nội dung (ghi rõ thời gian, địa điểm hoặc cách phỏng vấn)</label>
        <textarea id={`iv-body-${app.id}`} className="input min-h-56" maxLength={3000} value={content} onChange={e => setContent(e.target.value)} />
      </div>
      <p className="text-xs text-slate-500">Thư gửi kèm thông tin liên hệ trong hồ sơ doanh nghiệp của bạn, để ứng viên trả lời trực tiếp.</p>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={() => void send()}>Gửi email</button>
        <button type="button" className="btn btn-outline btn-sm" disabled={busy} onClick={onClose}>Thôi</button>
      </div>
    </div>
  )
}

function ApplicantRow({ app, job, full, onReviewed }: { app: Applicant; job: Job; full: boolean; onReviewed: () => void }) {
  const [feedback, setFeedback] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [inviting, setInviting] = useState(false)
  const s = applicationLabel(app, 'employer')
  const reviewedDone = app.stage === 'reviewed' || app.stage === 'interviewed'

  async function setStage(stage: ApplicationStage) {
    setError('')
    try {
      await employerApi.setStage(app.id, stage)
      onReviewed()
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  async function review(decision: 'accepted' | 'rejected') {
    setError('')
    setBusy(true)
    try {
      await employerApi.review(app.id, decision, feedback.trim() || undefined)
      onReviewed()
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <li className="card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <Avatar role="student" userId={app.studentId} name={app.studentName} />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-semibold text-slate-900">{app.studentName}</p>
              <KindBadge kind={app.profileKind} />
            </div>
            <StudentRating studentId={app.studentId} average={app.rating} count={app.reviewCount} />
            <p className="text-sm text-slate-500">
              {educationLine(app) || 'Chưa cập nhật trường, ngành'}
            </p>
          </div>
        </div>
        <Badge tone={s.tone}>{s.label}</Badge>
      </div>

      {/* Hồ sơ của sinh viên */}
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-600">
        {app.phone && <span className="inline-flex items-center gap-1.5"><Phone className="h-4 w-4 text-slate-400" />{app.phone}</span>}
        {app.email && <span className="inline-flex items-center gap-1.5"><Mail className="h-4 w-4 text-slate-400" />{isDeletedEmail(app.email) ? 'Email đã bị ẩn' : app.email}</span>}
        {app.city && <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4 text-slate-400" />{app.city}</span>}
        {app.dateOfBirth && <span className="inline-flex items-center gap-1.5"><Cake className="h-4 w-4 text-slate-400" />{formatDate(app.dateOfBirth)}</span>}
      </div>
      {app.bio && <p className="mt-3 whitespace-pre-line text-sm text-slate-700">{app.bio}</p>}
      {app.skills.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-slate-500">Kỹ năng:</span>
          {app.skills.map(k => <Chip key={k}>{k}</Chip>)}
        </div>
      )}

      {/* CV gửi kèm lúc nộp */}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-100 pt-3 text-sm">
        {/* Xóa tài khoản thì file CV đã xóa theo */}
        {app.cvFileName && !isDeletedEmail(app.email) ? (
          <button
            type="button"
            className="btn btn-outline btn-sm"
            title={app.cvFileName}
            onClick={() => { setError(''); void openPdf(() => employerApi.applicantCvBlob(app.id)).catch(e => setError(errorMessage(e))) }}
          >
            <FileText className="h-4 w-4 text-red-500" />Xem CV
          </button>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-500">
            <FileX className="h-4 w-4" />Không có CV
          </span>
        )}
        <span className="text-slate-500">Ứng tuyển {formatDate(app.appliedAt)}</span>
      </div>
      {app.message && <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">“{app.message}”</p>}
      {app.feedback && app.status !== 'pending' && (
        <p className="mt-3 text-sm text-slate-600"><span className="font-medium">Đã phản hồi:</span> {app.feedback}</p>
      )}
      {/* Nhận (chốt) ứng viên rồi mới nhắn tin trước được; sinh viên nhắn trước thì trả lời ở mục Tin nhắn */}
      {/* Tài khoản đã xóa thì không còn ai để nhắn tin, đánh giá */}
      {app.status === 'accepted' && !isDeletedEmail(app.email) && (
        <div className="mt-3 flex flex-wrap gap-2">
          <ChatButton applicationId={app.id} label="Nhắn tin cho ứng viên" className="btn btn-primary btn-sm" />
          <Link to="/employer/reviews" className="btn btn-outline btn-sm">Xác nhận làm xong, đánh giá</Link>
        </div>
      )}

      {/* Gắn trạng thái và mời phỏng vấn qua email (giống TopCV); vẫn nhận / từ chối thẳng được */}
      {app.status === 'pending' && (
        <>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-500">Cập nhật trạng thái:</span>
            {/* Theo đúng thứ tự tuyển dụng: xem xét hồ sơ, mời phỏng vấn, rồi mới tới đã phỏng vấn */}
            {/* Mỗi bước chỉ bấm một lần: bấm rồi thì nút tím và khóa */}
            <button type="button" disabled={reviewedDone} onClick={() => void setStage('reviewed')}
              className={`btn btn-sm ${reviewedDone ? 'btn-primary' : 'btn-outline'}`}>Đã xem xét</button>
            <button type="button" disabled={!!app.interviewInvitedAt} onClick={() => setInviting(v => !v)}
              className={`btn btn-sm ${app.interviewInvitedAt ? 'btn-primary' : 'btn-outline'}`}>
              <Mail className="h-4 w-4" />Gửi email mời phỏng vấn
            </button>
            <button type="button" disabled={app.stage === 'interviewed'} onClick={() => void setStage('interviewed')}
              className={`btn btn-sm ${app.stage === 'interviewed' ? 'btn-primary' : 'btn-outline'}`}>Đã phỏng vấn</button>
          </div>
          {app.interviewInvitedAt && (
            <p className="mt-2 text-xs text-slate-500">Đã gửi email mời phỏng vấn lúc {new Date(app.interviewInvitedAt).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' })}</p>
          )}
          {inviting && <InviteForm app={app} job={job} onClose={() => setInviting(false)} onSent={() => { setInviting(false); onReviewed() }} />}
        </>
      )}

      {app.status === 'pending' && (
        <div className="mt-4 space-y-2 border-t border-slate-100 pt-4">
          <label htmlFor={`fb-${app.id}`} className="label">Phản hồi cho ứng viên (không bắt buộc)</label>
          <input
            id={`fb-${app.id}`}
            className="input"
            maxLength={1000}
            value={feedback}
            onChange={e => setFeedback(e.target.value)}
            placeholder="Ví dụ: cảm ơn bạn, hẹn gặp bạn ngày đầu đi làm"
          />
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className="btn btn-primary btn-sm" disabled={full || busy} onClick={() => void review('accepted')}>
              Tuyển dụng
            </button>
            <button type="button" className="btn btn-danger btn-sm" disabled={busy} onClick={() => void review('rejected')}>
              Từ chối
            </button>
            {full && <span className="text-xs text-amber-700">Đã nhận đủ số lượng cần tuyển.</span>}
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
        </div>
      )}
    </li>
  )
}

type StatusTab = 'all' | 'new' | ApplicationStage | 'accepted' | 'rejected'

const STATUS_TABS: { value: StatusTab; label: string }[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'new', label: 'Chưa xem xét' },
  { value: 'reviewed', label: 'Đã xem xét' },
  { value: 'interviewed', label: 'Đã phỏng vấn' },
  { value: 'accepted', label: 'Đã tuyển dụng' },
  { value: 'rejected', label: 'Đã từ chối' },
]

function matches(a: Applicant, tab: StatusTab) {
  if (tab === 'all') return true
  if (tab === 'accepted' || tab === 'rejected') return a.status === tab
  if (a.status !== 'pending') return false
  return tab === 'new' ? a.stage === null : a.stage === tab
}

export default function ApplicantsPage() {
  const { id } = useParams()
  const data = useApi(() => employerApi.applicants(id!), [id], { live: true })
  const [tab, setTab] = useState<StatusTab>('all')
  const all = data.data?.applicants ?? []
  const shown = all.filter(a => matches(a, tab))
  const paged = usePaged(shown, 10, tab)

  if (data.loading && !data.data) return <Loading />
  if (data.error || !data.data) {
    return <EmptyState title="Không tìm thấy tin tuyển dụng" description={data.error} action={<Link to="/employer/jobs" className="btn btn-primary">Về danh sách tin</Link>} />
  }

  const { job, accepted, applicants } = data.data
  const full = accepted >= job.slots

  return (
    <>
      <PageHeader title={job.title} description={`${applicants.length} ứng viên · đã nhận ${accepted}/${job.slots}`} />
      {full && <div className="mb-4"><Notice tone="amber">Tin đã nhận đủ người. Bạn có thể đóng tin để không nhận thêm hồ sơ.</Notice></div>}
      <div className="mb-4 flex gap-1 overflow-x-auto overflow-y-hidden border-b border-slate-200">
        {STATUS_TABS.map(t => (
          <button key={t.value} type="button" onClick={() => setTab(t.value)}
            className={`-mb-px shrink-0 border-b-2 px-3 py-2 text-sm font-medium ${
              tab === t.value ? 'border-brand-600 text-brand-700' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>
            {t.label} <span className="tabular-nums text-slate-400">({all.filter(a => matches(a, t.value)).length})</span>
          </button>
        ))}
      </div>
      {applicants.length && shown.length === 0 ? (
        <EmptyState title="Không có hồ sơ ở trạng thái này" />
      ) : applicants.length ? (
        <ul className="space-y-3">
          {paged.shown.map(a => (
            <ApplicantRow key={a.id} app={a} job={job} full={full} onReviewed={data.reload} />
          ))}
        </ul>
      ) : (
        <EmptyState title="Chưa có ứng viên" description="Hồ sơ ứng tuyển sẽ hiển thị tại đây." />
      )}
      {paged.pager}
    </>
  )
}
