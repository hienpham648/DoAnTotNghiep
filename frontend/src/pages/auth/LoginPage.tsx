import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { errorCode, errorMessage } from '../../lib/api'
import { ROLE_HOME } from '../../lib/labels'
import AuthShell from './AuthShell'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [unverified, setUnverified] = useState(false)
  const [loading, setLoading] = useState(false)

  async function enter(loginEmail: string, loginPassword: string) {
    setError('')
    setUnverified(false)
    setLoading(true)
    try {
      const user = await login(loginEmail, loginPassword)
      navigate(from ?? ROLE_HOME[user.role], { replace: true })
    } catch (err) {
      setError(errorMessage(err))
      setUnverified(errorCode(err) === 'EMAIL_NOT_VERIFIED')
    } finally {
      setLoading(false)
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    void enter(email, password)
  }

  return (
    <AuthShell title="Đăng nhập" subtitle="Chào mừng bạn quay lại ViệcSV">
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label htmlFor="login-email" className="label">Email</label>
          <input id="login-email" type="email" required className="input" value={email} onChange={e => setEmail(e.target.value)} placeholder="viecsinhvien@gmail.com" />
        </div>
        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="login-pw" className="label">Mật khẩu</label>
            <Link to="/forgot-password" className="mb-1.5 text-sm text-brand-700 hover:underline">Quên mật khẩu?</Link>
          </div>
          <input id="login-pw" type="password" required className="input" value={password} onChange={e => setPassword(e.target.value)} />
        </div>
        {error && (
          <div className="space-y-2">
            <p className="text-sm text-red-600">{error}</p>
            {unverified && (
              <Link to="/register" state={{ verifyEmail: email.trim().toLowerCase() }} className="btn btn-outline btn-sm">
                Gửi mã và xác thực email
              </Link>
            )}
          </div>
        )}
        <button className="btn btn-primary w-full" disabled={loading}>{loading ? 'Đang đăng nhập…' : 'Đăng nhập'}</button>
      </form>

      <p className="mt-5 text-center text-sm text-slate-600">
        Chưa có tài khoản? <Link to="/register" className="font-semibold text-brand-700 hover:underline">Đăng ký</Link>
      </p>
    </AuthShell>
  )
}
