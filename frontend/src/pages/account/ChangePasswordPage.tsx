import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Notice, PageHeader } from '../../components/ui'
import { authApi, errorMessage } from '../../lib/api'

// UC09: đổi mật khẩu khi đang đăng nhập. Dùng chung cho cả 3 vai trò.
export default function ChangePasswordPage() {
  const [current, setCurrent] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const [loading, setLoading] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setDone(false)
    if (password.length < 8) return setError('Mật khẩu mới cần ít nhất 8 ký tự.')
    if (password !== confirm) return setError('Mật khẩu nhập lại không khớp.')
    if (password === current) return setError('Mật khẩu mới phải khác mật khẩu hiện tại.')
    setError('')
    setLoading(true)
    try {
      await authApi.changePassword(current, password)
      setDone(true)
      setCurrent('')
      setPassword('')
      setConfirm('')
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <PageHeader title="Đổi mật khẩu" description="Sau khi đổi, tài khoản sẽ tự đăng xuất khỏi các thiết bị khác." />
      <form onSubmit={onSubmit} className="card max-w-md space-y-4 p-6">
        <div>
          <label htmlFor="cp-current" className="label">Mật khẩu hiện tại</label>
          <input id="cp-current" type="password" required autoComplete="current-password" className="input" value={current} onChange={e => setCurrent(e.target.value)} />
          <Link to="/forgot-password" className="mt-1 inline-block text-xs text-brand-700 hover:underline">Không nhớ mật khẩu hiện tại?</Link>
        </div>
        <div>
          <label htmlFor="cp-new" className="label">Mật khẩu mới</label>
          <input id="cp-new" type="password" required autoComplete="new-password" className="input" value={password} onChange={e => setPassword(e.target.value)} />
          <p className="mt-1 text-xs text-slate-500">Tối thiểu 8 ký tự.</p>
        </div>
        <div>
          <label htmlFor="cp-confirm" className="label">Nhập lại mật khẩu mới</label>
          <input id="cp-confirm" type="password" required autoComplete="new-password" className="input" value={confirm} onChange={e => setConfirm(e.target.value)} />
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        {done && <Notice>Đã đổi mật khẩu. Các thiết bị khác đã được đăng xuất.</Notice>}
        <button className="btn btn-primary" disabled={loading}>{loading ? 'Đang đổi…' : 'Đổi mật khẩu'}</button>
      </form>
    </>
  )
}
