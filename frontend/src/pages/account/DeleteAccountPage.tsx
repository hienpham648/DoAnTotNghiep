import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ErrorBox, Loading, PageHeader } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { errorMessage } from '../../lib/api'
import { accountApi } from '../../lib/endpoints'
import { useApi } from '../../lib/useApi'

/**
 * Xóa tài khoản (sinh viên, nhà tuyển dụng): nhập lý do (gửi cho quản trị viên biết), nhận mã xác nhận qua email,
 * nhập mã là xóa. Còn việc dang dở (đang làm việc, tin đang hiển thị) thì chưa xóa được.
 */
export default function DeleteAccountPage() {
  const status = useApi(() => accountApi.deletionStatus(), [])
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [reason, setReason] = useState('')
  const [code, setCode] = useState('')
  const [codeSent, setCodeSent] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (status.loading) return <Loading />
  if (status.error || !status.data) return <ErrorBox message={status.error} onRetry={status.reload} />
  const { blockers } = status.data
  const reviewsLink = user?.role === 'employer' ? '/employer/reviews' : '/student/reviews'
  const reasonOk = reason.trim().length >= 10

  async function sendCode() {
    setError('')
    setBusy(true)
    try {
      await accountApi.sendDeletionOtp(reason.trim())
      setCodeSent(true)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  async function onConfirm(e: FormEvent) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await accountApi.confirmDeletion(code.trim(), reason.trim())
      await logout().catch(() => undefined)
      navigate('/', { replace: true })
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <>
      <PageHeader title="Xóa tài khoản" />
      <div className="max-w-2xl space-y-4">
        <div className="card space-y-2 p-5 text-sm text-slate-700">
          <p className="font-semibold text-slate-900">Khi tài khoản bị xóa</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>Bạn không đăng nhập được nữa. Hồ sơ, CV, ảnh đại diện, số điện thoại bị xóa.</li>
            <li>Đánh giá bạn đã viết, tin nhắn và giao dịch đã thanh toán vẫn được giữ nhưng không còn ghi tên bạn.</li>
            <li>Email và số điện thoại này không đăng ký lại được trong <b>90 ngày</b>.</li>
            <li>Phí đã thanh toán không được hoàn lại. Việc xóa không khôi phục được.</li>
          </ul>
        </div>

        {blockers.length > 0 ? (
          <div className="card border-l-4 border-l-red-500 p-5 text-sm">
            <p className="font-semibold text-slate-900">Chưa xóa được tài khoản</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-slate-700">
              {blockers.map(b => <li key={b}>{b}</li>)}
            </ul>
            <div className="mt-2 flex flex-wrap gap-4">
              {blockers.some(b => b.includes('Đã làm xong')) && (
                <Link to={reviewsLink} className="text-brand-700 hover:underline">Tới mục Đánh giá</Link>
              )}
              {blockers.some(b => b.includes('tin tuyển dụng')) && (
                <Link to="/employer/jobs" className="text-brand-700 hover:underline">Tới mục Tin tuyển dụng</Link>
              )}
            </div>
          </div>
        ) : (
          <form onSubmit={onConfirm} className="card space-y-3 p-5 text-sm">
            <div>
              <label htmlFor="del-reason" className="label">Lý do bạn muốn xóa tài khoản</label>
              <textarea id="del-reason" rows={3} maxLength={500} className="input" value={reason} disabled={codeSent}
                onChange={e => setReason(e.target.value)} placeholder="Ví dụ: tôi đã tìm được việc lâu dài, không dùng ViệcSV nữa." />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" className="btn btn-outline btn-sm" disabled={busy || !reasonOk} onClick={() => void sendCode()}>
                {codeSent ? 'Gửi lại mã' : 'Gửi mã xác nhận'}
              </button>
              {codeSent && <span className="text-xs text-slate-500">Đã gửi mã về email của bạn, hãy kiểm tra cả mục Thư rác.</span>}
            </div>
            {codeSent && (
              <>
                <div>
                  <label htmlFor="del-code" className="label">Mã xác nhận</label>
                  <input id="del-code" inputMode="numeric" maxLength={6} className="input w-40 tracking-widest" value={code}
                    onChange={e => setCode(e.target.value.replace(/\D/g, ''))} />
                </div>
                <button className="btn btn-danger" disabled={busy || code.length !== 6}>Xóa tài khoản vĩnh viễn</button>
              </>
            )}
          </form>
        )}
        {error && <p className="text-sm text-red-600">{error}</p>}
      </div>
    </>
  )
}
