import { ArrowLeft, Cake, FileText, FileX, Mail, MapPin, Phone } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import ChatButton from '../../components/ChatButton'
import { StudentRating } from '../../components/Stars'
import { Avatar, Badge, Chip, EmptyState, Loading, Notice, PageHeader } from '../../components/ui'
import { errorMessage } from '../../lib/api'
import { employerApi } from '../../lib/endpoints'
import { formatDate } from '../../lib/format'
import { APPLICATION_STATUS } from '../../lib/labels'
import { openPdf } from '../../lib/openPdf'
import { useApi } from '../../lib/useApi'
import { usePaged } from '../../lib/usePaged'
import type { Applicant } from '../../types'

function ApplicantRow({ app, full, onReviewed }: { app: Applicant; full: boolean; onReviewed: () => void }) {
  const [feedback, setFeedback] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const s = APPLICATION_STATUS[app.status]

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
            <p className="font-semibold text-slate-900">{app.studentName}</p>
            <StudentRating studentId={app.studentId} average={app.rating} count={app.reviewCount} />
            <p className="text-sm text-slate-500">
              {[app.major, app.studyYear ? `năm ${app.studyYear}` : null, app.school].filter(Boolean).join(' · ') || 'Chưa cập nhật trường, ngành'}
            </p>
          </div>
        </div>
        <Badge tone={s.tone}>{s.label}</Badge>
      </div>

      {/* Hồ sơ của sinh viên */}
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-600">
        {app.phone && <span className="inline-flex items-center gap-1.5"><Phone className="h-4 w-4 text-slate-400" />{app.phone}</span>}
        {app.email && <span className="inline-flex items-center gap-1.5"><Mail className="h-4 w-4 text-slate-400" />{app.email}</span>}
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
        {app.cvFileName ? (
          <button
            type="button"
            className="btn btn-outline btn-sm"
            title={app.cvFileName}
            onClick={() => { setError(''); void openPdf(() => employerApi.applicantCvBlob(app.id)).catch(e => setError((e as Error).message)) }}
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
      {app.status === 'accepted' && (
        <div className="mt-3 flex flex-wrap gap-2">
          <ChatButton applicationId={app.id} label="Nhắn tin cho ứng viên" className="btn btn-primary btn-sm" />
          <Link to="/employer/reviews" className="btn btn-outline btn-sm">Xác nhận làm xong, đánh giá</Link>
        </div>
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
            placeholder="Ví dụ: mời bạn đến phỏng vấn lúc 9h thứ Hai"
          />
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className="btn btn-primary btn-sm" disabled={full || busy} onClick={() => void review('accepted')}>
              Nhận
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

export default function ApplicantsPage() {
  const { id } = useParams()
  const data = useApi(() => employerApi.applicants(id!), [id])
  const paged = usePaged(data.data?.applicants)

  if (data.loading && !data.data) return <Loading />
  if (data.error || !data.data) {
    return <EmptyState title="Không tìm thấy tin tuyển dụng" description={data.error} action={<Link to="/employer/jobs" className="btn btn-primary">Về danh sách tin</Link>} />
  }

  const { job, accepted, applicants } = data.data
  const full = accepted >= job.slots

  return (
    <>
      <Link to="/employer/jobs" className="mb-4 inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800">
        <ArrowLeft className="h-4 w-4" /> Tin tuyển dụng
      </Link>
      <PageHeader title={job.title} description={`${applicants.length} ứng viên · đã nhận ${accepted}/${job.slots}`} />
      {full && <div className="mb-4"><Notice tone="amber">Tin đã nhận đủ người. Bạn có thể đóng tin để không nhận thêm hồ sơ.</Notice></div>}
      {applicants.length ? (
        <ul className="space-y-3">
          {paged.shown.map(a => <ApplicantRow key={a.id} app={a} full={full} onReviewed={data.reload} />)}
        </ul>
      ) : (
        <EmptyState title="Chưa có ứng viên" description="Hồ sơ ứng tuyển sẽ hiển thị tại đây." />
      )}
      {paged.pager}
    </>
  )
}
