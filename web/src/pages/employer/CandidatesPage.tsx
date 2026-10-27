import { FileText, LockOpen, Target } from 'lucide-react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import PaymentDialog from '../../components/PaymentDialog'
import { Avatar, Badge, Chip, EmptyState, ErrorBox, Loading, PageHeader } from '../../components/ui'
import { employerApi } from '../../lib/endpoints'
import { formatDate } from '../../lib/format'
import { formatDateTime } from '../../components/PaymentTable'
import { SHIFT_LABEL } from '../../lib/labels'
import { useApi } from '../../lib/useApi'
import { usePagedApi } from '../../lib/usePaged'
import type { CandidateCard, Job } from '../../types'

/** Tin đang tuyển, còn hạn nộp: chọn được để xếp ứng viên theo mức phù hợp và để mời ứng tuyển. */
export function openJobs(list: { job: Job }[] | undefined) {
  const today = new Date().toISOString().slice(0, 10)
  return (list ?? []).map(m => m.job).filter(j => j.status === 'approved' && j.deadline >= today)
}

/**
 * Số hồ sơ còn xem được hôm nay, hoặc hạn của gói mở khóa. Xem hết thì có nút mở khóa 24 giờ (10.000 đ, qua payOS).
 * Dùng chung cho trang danh sách và trang hồ sơ chi tiết.
 */
export function ViewQuota({ viewsLeft, passUntil, onUnlocked }: { viewsLeft: number; passUntil: string | null; onUnlocked: () => void }) {
  const [paying, setPaying] = useState(false)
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
      {paying && <PaymentDialog candidatePass onClose={() => setPaying(false)} onPaid={onUnlocked} />}
    </>
  )
}

/** jobId: tin đang chọn ở ô "Phù hợp với tin của tôi", mở hồ sơ thì ô mời ứng tuyển chọn sẵn tin này. */
function Card({ c, jobId }: { c: CandidateCard; jobId: string }) {
  const link = `/employer/candidates/${c.studentId}`
  return (
    <li className="card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <Avatar role="student" userId={c.studentId} name={c.fullName} />
          <div className="min-w-0">
            <Link to={link} state={{ jobId }} className="font-semibold text-slate-900 hover:text-brand-700">{c.fullName}</Link>
            <p className="text-sm text-slate-500">
              {[c.major, c.studyYear ? `năm ${c.studyYear}` : null, c.school].filter(Boolean).join(' · ')}
            </p>
            <p className="text-sm text-slate-500">
              {c.city}
              {c.reviewCount > 0 && ` · ${c.rating != null ? `${c.rating.toFixed(1)} sao, ` : ''}${c.reviewCount} đánh giá`}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {c.applied && <Badge tone="amber">Đã ứng tuyển tin này</Badge>}
        </div>
      </div>

      {c.reasons.length > 0 && <p className="mt-2 text-sm text-emerald-700">{c.reasons.join(' · ')}</p>}
      {c.skills.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {c.skills.slice(0, 8).map(k => <Chip key={k}>{k}</Chip>)}
          {c.skills.length > 8 && <span className="text-xs text-slate-500">+{c.skills.length - 8}</span>}
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-100 pt-3 text-sm text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <FileText className={`h-4 w-4 ${c.hasCv ? 'text-red-500' : 'text-slate-300'}`} />{c.hasCv ? 'Có CV' : 'Chưa có CV'}
        </span>
        {c.shifts.length > 0 && <span>Muốn làm ca {c.shifts.map(s => SHIFT_LABEL[s].toLowerCase()).join(', ')}</span>}
        {c.viewedAt && <span>Bạn đã xem {formatDate(c.viewedAt)}</span>}
        <Link to={link} state={{ jobId }} className="btn btn-outline btn-sm ml-auto">Xem hồ sơ</Link>
      </div>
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
      <PageHeader title="Tìm ứng viên" />

      <div className="card mb-4 flex flex-col gap-2 p-4 sm:flex-row sm:items-center">
        <label htmlFor="c-job" className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-slate-700">
          <Target className="h-4 w-4 text-brand-600" />Phù hợp với tin của tôi
        </label>
        <select id="c-job" className="input sm:max-w-md" value={jobId}
          onChange={e => setParams(e.target.value ? { job: e.target.value } : {}, { replace: true })}>
          <option value="">Không chọn</option>
          {open.map(j => <option key={j.id} value={j.id}>{j.title}</option>)}
        </select>
      </div>

      {list.loading && !list.data ? (
        <Loading />
      ) : list.error ? (
        <ErrorBox message={list.error} onRetry={list.reload} />
      ) : list.data?.length ? (
        <>
          <div className="mb-3 text-sm text-slate-500">
            <ViewQuota viewsLeft={quota.viewsLeft} passUntil={quota.passUntil} onUnlocked={list.reload} />
          </div>
          <ul className="space-y-3">
            {list.data.map(c => <Card key={c.studentId} c={c} jobId={jobId} />)}
          </ul>
        </>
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
