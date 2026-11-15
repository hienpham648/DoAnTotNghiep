import { Flag } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { errorMessage } from '../lib/api'
import { studentApi } from '../lib/endpoints'
import { EvidencePicker } from './ReportEvidence'
import { useApi } from '../lib/useApi'

const MIN_REASON = 10

/**
 * Nút "Báo xấu" trên trang chi tiết tin: sinh viên báo cho quản trị viên biết tin có dấu hiệu lừa đảo.
 * Khách chưa đăng nhập bấm thì sang trang đăng nhập; nhà tuyển dụng và quản trị viên không thấy nút.
 * Mỗi sinh viên báo một tin một lần; đã báo thì nút đổi thành "Đã báo xấu".
 */
export default function ReportJobButton({ jobId, jobTitle }: { jobId: number; jobTitle: string }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  if (user && user.role !== 'student') return null
  if (!user) {
    return (
      <button
        type="button"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-red-600"
        onClick={() => navigate('/login', { state: { from: location.pathname } })}
      >
        <Flag className="h-4 w-4" />Báo xấu
      </button>
    )
  }
  return <StudentReport jobId={jobId} jobTitle={jobTitle} userName={user.name} />
}

function StudentReport({ jobId, jobTitle, userName }: { jobId: number; jobTitle: string; userName: string }) {
  const state = useApi(() => studentApi.reportState(jobId), [jobId])
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [images, setImages] = useState<File[]>([])
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const [justSent, setJustSent] = useState(false)

  // Nhấn Esc để đóng hộp thoại
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  if (state.data?.reported) {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm text-slate-500" title="Quản trị viên sẽ xem xét báo xấu của bạn">
        <Flag className="h-4 w-4" fill="currentColor" />
        {justSent ? 'Đã gửi báo xấu cho quản trị viên' : 'Bạn đã báo xấu tin này'}
      </span>
    )
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setSending(true)
    try {
      const result = await studentApi.reportJob(jobId, reason.trim(), images)
      state.setData(() => result)
      setJustSent(true)
      setOpen(false)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSending(false)
    }
  }

  return (
    <>
      <button
        type="button"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-red-600"
        onClick={() => setOpen(true)}
      >
        <Flag className="h-4 w-4" />Báo xấu
      </button>

      {open && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4"
          onMouseDown={e => { if (e.target === e.currentTarget) setOpen(false) }}
        >
          <form
            onSubmit={onSubmit}
            role="dialog"
            aria-modal="true"
            aria-labelledby="report-title"
            className="card w-full max-w-xl space-y-4 p-6 shadow-xl"
          >
            <h2 id="report-title" className="text-lg font-semibold">Báo tin có dấu hiệu không an toàn</h2>
            <div className="space-y-3 text-sm text-slate-700">
              <p>
                <b>{userName}</b> ơi, nếu bạn thấy tin <b>{jobTitle}</b> có điều bất thường, hãy cho quản trị viên biết
                để kiểm tra và bảo vệ các bạn sinh viên khác.
              </p>
              <p>
                Những trường hợp nên báo: bị yêu cầu nộp tiền trước khi đi làm, bị giữ giấy tờ, công việc thực tế khác
                hẳn mô tả, không trả lương như đã hứa.
              </p>
            </div>
            <div>
              <label htmlFor="report-reason" className="label">Bạn đã gặp chuyện gì? <span className="text-red-500">*</span></label>
              <textarea
                id="report-reason"
                rows={4}
                maxLength={1000}
                required
                autoFocus
                className="input"
                value={reason}
                onChange={e => setReason(e.target.value)}
                placeholder="Kể lại sự việc càng cụ thể càng tốt, ví dụ: tới nơi thì bị yêu cầu đóng 200.000 đ tiền đồng phục"
              />
              <p className="mt-1 text-xs text-slate-500">Viết tối thiểu {MIN_REASON} ký tự. Tên của bạn được giữ kín với nhà tuyển dụng.</p>
            </div>
            <div>
              <span className="label">Ảnh minh chứng (không bắt buộc)</span>
              <EvidencePicker files={images} onChange={setImages} note="Ảnh chụp tin nhắn, cuộc gọi, phiếu thu… tối đa 3 ảnh, chỉ quản trị viên xem được." />
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <div className="flex flex-col gap-2 sm:flex-row-reverse">
              <button className="btn btn-primary sm:flex-1" disabled={sending || reason.trim().length < MIN_REASON}>
                {sending ? 'Đang gửi…' : 'Gửi cho quản trị viên'}
              </button>
              <button type="button" className="btn btn-outline sm:flex-1" onClick={() => setOpen(false)}>Không báo nữa</button>
            </div>
          </form>
        </div>
      )}
    </>
  )
}
