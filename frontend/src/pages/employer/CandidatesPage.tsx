import { Check, Eye, FileText, Lock, LockOpen, MapPin, Star, Target } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import PaymentDialog from '../../components/PaymentDialog'
import { Avatar, Badge, Chip, EmptyState, ErrorBox, Loading, KindBadge, educationLine } from '../../components/ui'
import { employerApi } from '../../lib/endpoints'
import { formatDate } from '../../lib/format'
import { formatDateTime } from '../../components/PaymentTable'
import { SHIFT_LABEL } from '../../lib/labels'
import { useApi } from '../../lib/useApi'
import { usePagedApi } from '../../lib/usePaged'
import type { CandidateCard, Job, Shift } from '../../types'

const SHIFTS: Shift[] = ['morning', 'afternoon', 'evening', 'night']

/** Tin đang tuyển, còn hạn nộp và chưa đủ người: chọn được để xếp ứng viên theo mức phù hợp và để mời ứng tuyển. */
export function openJobs(list: { job: Job; accepted: number }[] | undefined) {
  const today = new Date().toISOString().slice(0, 10)
  return (list ?? []).filter(m => m.job.status === 'approved' && m.job.deadline >= today && m.accepted < m.job.slots)
    .map(m => m.job)
}

/**
 * Số hồ sơ còn xem được hôm nay, hoặc hạn của gói mở khóa. Xem hết thì có nút mở khóa 24 giờ (10.000 đ, qua payOS).
 * Dùng chung cho trang danh sách và trang hồ sơ chi tiết.
 */
export function ViewQuota({ viewsLeft, passUntil, onUnlocked }: { viewsLeft: number; passUntil: string | null; onUnlocked: () => void }) {
  const [paying, setPaying] = useState(false)
  // Trả tiền xong thì đợi người dùng đóng hộp thanh toán mới tải lại trang, để màn hình "thành công" không bị tắt ngang
  const bought = useRef(false)
  function closeDialog() {
    setPaying(false)
    if (!bought.current) return
    bought.current = false
    onUnlocked()
  }
  return (
    <>
      {passUntil ? (
        <span className="inline-flex items-center gap-1.5 text-emerald-700"><LockOpen className="h-4 w-4" />Xem không giới hạn đến {formatDateTime(passUntil)}</span>
      ) : (
        <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1">
          Hôm nay còn xem được {viewsLeft} hồ sơ
          {viewsLeft <= 0 && (
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setPaying(true)}>
              <LockOpen className="h-4 w-4" />Mở khóa 24 giờ · 10.000 đ
            </button>
          )}
        </span>
      )}
      {paying && <PaymentDialog candidatePass onClose={closeDialog} onPaid={() => { bought.current = true }} />}
    </>
  )
}

/** Bốn ca trong ngày, ca ứng viên muốn làm được tô màu. */
function ShiftStrip({ shifts }: { shifts: Shift[] }) {
  return (
    <div className="flex gap-1" aria-label={shifts.length ? `Muốn làm ca ${shifts.map(x => SHIFT_LABEL[x].toLowerCase()).join(', ')}` : 'Chưa chọn ca'}>
      {SHIFTS.map(x => {
        const on = shifts.includes(x)
        return (
          <span key={x} className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${on ? 'bg-brand-100 text-brand-700' : 'bg-slate-100 text-slate-400'}`}>
            {SHIFT_LABEL[x]}
          </span>
        )
      })}
    </div>
  )
}

/**
 * Thẻ một ứng viên; bấm vào bất cứ đâu trên thẻ là mở hồ sơ.
 * jobId: tin đang chọn ở ô "Phù hợp với tin của tôi", mở hồ sơ thì ô mời ứng tuyển chọn sẵn tin này.
 */
function Card({ c, jobId }: { c: CandidateCard; jobId: string }) {
  return (
    <li className="min-w-0">
      <Link
        to={`/employer/candidates/${c.studentId}`}
        state={{ jobId }}
        className="card flex h-full flex-col p-4 transition-colors hover:border-brand-500"
      >
        <div className="flex items-start gap-3">
          {/* Chưa mở hồ sơ thì chưa hiện ảnh, tên chỉ còn chữ cái đầu (backend đã giấu tên, trường, đánh giá) */}
          {c.viewedAt ? (
            <Avatar role="student" userId={c.studentId} name={c.fullName} size="lg" />
          ) : (
            <Avatar role="student" name="Ứng viên" size="lg" />
          )}
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <p className="truncate font-semibold text-slate-900">{c.fullName}</p>
                <KindBadge kind={c.profileKind} />
              </div>
              {c.viewedAt && (
                <span className="inline-flex shrink-0 items-center gap-1 text-xs text-slate-400" title={`Bạn đã xem ngày ${formatDate(c.viewedAt)}`}>
                  <Eye className="h-3.5 w-3.5" />Đã xem
                </span>
              )}
            </div>
            <p className="truncate text-sm text-slate-600">
              {[c.major, c.studyYear ? `năm ${c.studyYear}` : null].filter(Boolean).join(' · ')}
            </p>
            {c.viewedAt && <p className="truncate text-sm text-slate-500">{c.profileKind === 'graduate' ? educationLine(c) : c.profileKind === 'free' ? '' : c.school}</p>}
            <p className="mt-1 flex flex-wrap items-center gap-x-3 text-xs text-slate-500">
              {c.city && <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{c.city}</span>}
              {c.reviewCount > 0 && c.rating != null && (
                <span className="inline-flex items-center gap-1">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />{c.rating.toFixed(1)} ({c.reviewCount})
                </span>
              )}
              <span className={`inline-flex items-center gap-1 ${c.hasCv ? 'text-slate-600' : 'text-slate-400'}`}>
                <FileText className="h-3.5 w-3.5" />{c.hasCv ? 'Có CV' : 'Chưa có CV'}
              </span>
            </p>
          </div>
        </div>

        {(c.applied || c.reasons.length > 0) && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {c.applied && <Badge tone="amber">Đã ứng tuyển tin này</Badge>}
            {c.reasons.map(x => (
              <span key={x} className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-xs text-emerald-700">
                <Check className="h-3 w-3" />{x}
              </span>
            ))}
          </div>
        )}

        {c.skills.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {c.skills.slice(0, 6).map(k => <Chip key={k}>{k}</Chip>)}
            {c.skills.length > 6 && <span className="text-xs text-slate-500">+{c.skills.length - 6}</span>}
          </div>
        )}

        <div className="mt-auto flex items-center justify-between gap-3 pt-4">
          <ShiftStrip shifts={c.shifts} />
          <span className="inline-flex items-center gap-1 text-sm font-medium text-brand-700">
            {c.viewedAt ? 'Xem hồ sơ' : <><Lock className="h-3.5 w-3.5" />Mở hồ sơ</>}
          </span>
        </div>
      </Link>
    </li>
  )
}

/**
 * Tìm ứng viên: hồ sơ của sinh viên đã cho phép nhà tuyển dụng tìm thấy (mặc định bật) và đã điền đủ thông tin.
 * Chọn một tin đang tuyển thì xếp theo mức phù hợp với tin đó. Tin đang chọn nằm trên đường dẫn, nên quay lại
 * từ trang hồ sơ chi tiết vẫn giữ đúng kết quả.
 */
export default function CandidatesPage() {
  const [params, setParams] = useSearchParams()
  const jobId = params.get('job') ?? ''
  const [quota, setQuota] = useState<{ viewsLeft: number; passUntil: string | null }>({ viewsLeft: 0, passUntil: null })
  // Quay lại từ trang của cổng thanh toán: đường dẫn có ?payment=<mã giao dịch>
  const returnedPaymentId = Number(params.get('payment')) || null
  const jobs = useApi(() => employerApi.jobs(), [])
  const open = openJobs(jobs.data)

  const list = usePagedApi(
    (page, size) => employerApi.candidates({ jobId: jobId ? Number(jobId) : undefined, page, size })
      .then(r => { setQuota({ viewsLeft: r.viewsLeft, passUntil: r.passUntil }); return r }),
    [jobId],
  )

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900">Tìm ứng viên</h1>
        {list.data && (
          <div className="border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-600">
            <ViewQuota viewsLeft={quota.viewsLeft} passUntil={quota.passUntil} onUnlocked={list.reload} />
          </div>
        )}
      </div>

      <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-center">
        <label htmlFor="c-job" className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-slate-700">
          <Target className="h-4 w-4 text-brand-600" />Phù hợp với tin
        </label>
        <select id="c-job" className="input sm:max-w-sm" value={jobId}
          onChange={e => setParams(e.target.value ? { job: e.target.value } : {}, { replace: true })}>
          <option value="">Tất cả ứng viên</option>
          {open.map(j => <option key={j.id} value={j.id}>{j.title}</option>)}
        </select>
      </div>

      {list.loading && !list.data ? (
        <Loading />
      ) : list.error ? (
        <ErrorBox message={list.error} onRetry={list.reload} />
      ) : list.data?.length ? (
        <ul className="grid gap-4 lg:grid-cols-2">
          {list.data.map(c => <Card key={c.studentId} c={c} jobId={jobId} />)}
        </ul>
      ) : (
        <EmptyState title="Chưa có ứng viên nào" />
      )}
      {list.pager}
      {returnedPaymentId != null && (
        <PaymentDialog paymentId={returnedPaymentId} onPaid={list.reload}
          onClose={() => setParams(jobId ? { job: jobId } : {}, { replace: true })} />
      )}
    </>
  )
}
