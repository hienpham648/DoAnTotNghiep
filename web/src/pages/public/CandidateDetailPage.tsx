import { FileText, GraduationCap, Mail, MapPin, MessageCircle, Phone, UserCheck, Wallet } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { expectedSalaryText } from '../../components/PostCard'
import { ReviewsSection } from '../../components/Stars'
import { Avatar, Chip, EmptyState, Loading, Notice } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { errorMessage } from '../../lib/api'
import { employerApi, reviewApi, talentApi } from '../../lib/endpoints'
import { formatDate } from '../../lib/format'
import { SHIFT_LABEL } from '../../lib/labels'
import { openPdf } from '../../lib/openPdf'
import { useApi } from '../../lib/useApi'
import type { TalentContact } from '../../types'

/** Liên hệ và CV: chỉ nhà tuyển dụng / quản trị viên xem được (backend cũng chặn). */
function ContactPanel({ postId, hasCv, autoLoad = false }: { postId: number; hasCv: boolean; autoLoad?: boolean }) {
  const [contact, setContact] = useState<TalentContact | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  // Chủ tin xem tin của mình: hiện thông tin ngay, không cần bấm
  useEffect(() => {
    if (autoLoad) void showContact()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoLoad, postId])

  async function showContact() {
    setError('')
    setBusy(true)
    try {
      setContact(await talentApi.contact(postId))
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-3">
      {contact ? (
        <dl className="space-y-2 text-sm">
          <div className="flex items-center gap-2"><Phone className="h-4 w-4 text-slate-400" /><dd className="select-all">{contact.phone ?? 'Chưa cập nhật'}</dd></div>
          <div className="flex items-center gap-2"><Mail className="h-4 w-4 text-slate-400" /><dd className="break-all select-all">{contact.email}</dd></div>
        </dl>
      ) : (
        <button type="button" className="btn btn-outline w-full" disabled={busy} onClick={() => void showContact()}>
          {busy ? 'Đang tải…' : 'Xem thông tin liên hệ'}
        </button>
      )}
      {hasCv ? (
        <button
          type="button"
          className="btn btn-outline w-full"
          onClick={() => { setError(''); void openPdf(() => talentApi.cvBlob(postId)).catch(e => setError((e as Error).message)) }}
        >
          <FileText className="h-4 w-4 text-red-500" />Xem CV
        </button>
      ) : (
        <p className="text-sm text-slate-500">Tin này không đính kèm CV.</p>
      )}
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  )
}

/** Nhà tuyển dụng chốt ứng viên; chốt xong mới nhắn tin được cho sinh viên. */
function PickPanel({ postId }: { postId: number }) {
  const navigate = useNavigate()
  const status = useApi(() => employerApi.pickStatus(postId), [postId])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function pick() {
    setError('')
    setBusy(true)
    try {
      const p = await employerApi.pick(postId)
      status.setData(prev => ({ picked: true, conversationId: p.conversationId, companyVerified: prev?.companyVerified ?? true }))
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  if (status.loading) return null
  return (
    <div className="space-y-2 border-b border-slate-100 pb-4">
      {status.data?.picked ? (
        <>
          <p className="flex items-center gap-2 text-sm font-medium text-brand-700"><UserCheck className="h-4 w-4" />Bạn đã chốt ứng viên này</p>
          {status.data.conversationId && (
            <button type="button" className="btn btn-primary w-full" onClick={() => navigate(`/employer/messages/${status.data!.conversationId}`)}>
              <MessageCircle className="h-4 w-4" />Nhắn tin cho sinh viên
            </button>
          )}
        </>
      ) : !status.data?.companyVerified ? (
        // Doanh nghiệp chưa được quản trị viên xác minh thì chưa chốt được ứng viên
        <>
          <Notice tone="amber">Doanh nghiệp cần được quản trị viên xác minh trước khi chốt ứng viên.</Notice>
          <Link to="/employer/profile" className="btn btn-outline w-full">Cập nhật hồ sơ doanh nghiệp</Link>
        </>
      ) : (
        <>
          <button type="button" className="btn btn-primary w-full" disabled={busy} onClick={() => void pick()}>
            <UserCheck className="h-4 w-4" />{busy ? 'Đang chốt…' : 'Chốt ứng viên'}
          </button>
          <p className="text-xs text-slate-500">Chốt xong bạn có thể nhắn tin trực tiếp cho sinh viên. Xem lại ở mục "Ứng viên đã chốt".</p>
        </>
      )}
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  )
}

export default function CandidateDetailPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const post = useApi(() => talentApi.get(id!), [id])

  if (post.loading) return <Loading />
  if (post.error || !post.data) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <EmptyState title="Không tìm thấy tin tìm việc" description="Tin có thể đã đóng hoặc chưa được duyệt." action={<Link to="/candidates" className="btn btn-primary">Xem tin khác</Link>} />
      </div>
    )
  }
  const p = post.data
  const canSeeContact = user?.role === 'employer' || user?.role === 'admin' || p.mine

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex flex-col gap-6 lg:flex-row">
        <div className="min-w-0 flex-1 space-y-6">
          <section className="card p-6">
            <div className="flex gap-4">
              <Avatar role="student" userId={p.studentId} name={p.studentName} size="lg" />
              <div className="min-w-0 flex-1">
                <h1 className="text-2xl font-bold">{p.title}</h1>
                <p className="text-slate-600">{p.studentName}</p>
              </div>
            </div>
            <dl className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="flex gap-3">
                <Wallet className="mt-0.5 h-5 w-5 text-brand-600" />
                <div><dt className="text-xs text-slate-500">Mức lương</dt><dd className="font-semibold text-brand-700">{expectedSalaryText(p)}</dd></div>
              </div>
              <div className="flex gap-3">
                <MapPin className="mt-0.5 h-5 w-5 text-slate-400" />
                <div><dt className="text-xs text-slate-500">Khu vực</dt><dd className="font-medium">{p.city}</dd></div>
              </div>
              <div className="flex gap-3 sm:col-span-2">
                <GraduationCap className="mt-0.5 h-5 w-5 text-slate-400" />
                <div>
                  <dt className="text-xs text-slate-500">Học vấn</dt>
                  <dd className="font-medium">{[p.major, p.studyYear && `năm ${p.studyYear}`, p.school].filter(Boolean).join(' · ') || 'Chưa cập nhật'}</dd>
                </div>
              </div>
            </dl>
            <div className="mt-5 flex flex-wrap gap-1.5">
              <Chip>{p.category}</Chip>
              {p.shifts.map(s => <Chip key={s}>Ca {SHIFT_LABEL[s].toLowerCase()}</Chip>)}
            </div>
          </section>

          <section className="card space-y-6 p-6">
            <div>
              <h2 className="mb-2 text-lg font-semibold">Giới thiệu</h2>
              <p className="whitespace-pre-line text-slate-700">{p.description}</p>
            </div>
            {p.skills.length > 0 && (
              <div>
                <h2 className="mb-2 text-lg font-semibold">Kỹ năng</h2>
                <div className="flex flex-wrap gap-2">
                  {p.skills.map(s => <span key={s} className="rounded-full bg-brand-50 px-3 py-1 text-sm text-brand-800">{s}</span>)}
                </div>
              </div>
            )}
            <p className="text-xs text-slate-500">Đăng ngày {formatDate(p.postedAt)}</p>
          </section>

          {/* Đánh giá của các nhà tuyển dụng trước: chỉ nhà tuyển dụng, quản trị viên và chính sinh viên này xem được */}
          {canSeeContact && (
            <ReviewsSection
              title="Đánh giá từ nhà tuyển dụng đã thuê"
              load={() => reviewApi.ofStudent(p.studentId)}
              emptyText="Chưa có nhà tuyển dụng nào đánh giá sinh viên này."
            />
          )}
        </div>

        <aside className="lg:w-80 lg:shrink-0">
          <div className="card p-5">
            <h2 className="mb-3 font-semibold">{user?.role === 'employer' ? 'Chốt ứng viên, liên hệ và CV' : 'Liên hệ và CV'}</h2>
            {p.mine ? (
              <div className="space-y-3">
                <p className="text-sm text-slate-500">Đây là tin của bạn. Nhà tuyển dụng sẽ thấy thông tin liên hệ và CV dưới đây.</p>
                <ContactPanel postId={p.id} hasCv={p.hasCv} autoLoad />
              </div>
            ) : canSeeContact ? (
              <div className="space-y-4">
                {user?.role === 'employer' && <PickPanel postId={p.id} />}
                <ContactPanel postId={p.id} hasCv={p.hasCv} />
              </div>
            ) : (
              <div className="space-y-3">
                <Notice tone="amber">Để bảo vệ thông tin cá nhân của sinh viên, chỉ tài khoản nhà tuyển dụng mới xem được số điện thoại, email và CV.</Notice>
                {!user && <Link to="/login" state={{ from: `/candidates/${p.id}` }} className="btn btn-primary w-full">Đăng nhập nhà tuyển dụng</Link>}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}
