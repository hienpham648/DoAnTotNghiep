import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Notice } from '../../components/ui'
import { authApi, errorCode, errorMessage } from '../../lib/api'
import AuthShell, { OtpField } from './AuthShell'

// email: nhập email → code: nhập mã → password: đặt mật khẩu mới → done
type Step = 'email' | 'code' | 'password' | 'done'

export default function ForgotPasswordPage() {
  const [step, setStep] = useState<Step>('email')
  const [email, setEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [resetToken, setResetToken] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [loading, setLoading] = useState(false)
  const [cooldown, setCooldown] = useState(0)

  useEffect(() => {
    if (cooldown <= 0) return
    const t = setTimeout(() => setCooldown(c => c - 1), 1000)
    return () => clearTimeout(t)
  }, [cooldown])

  async function sendCode() {
    const res = await authApi.forgotPassword(email)
    setEmail(res.email)
    setCooldown(res.resendAfterSeconds)
  }

  async function run(action: () => Promise<void>) {
    setError('')
    setInfo('')
    setLoading(true)
    try {
      await action()
    } catch (err) {
      setError(errorMessage(err))
      // Vé đổi mật khẩu hết hạn (quá 10 phút): quay lại bước nhập mã
      if (errorCode(err) === 'RESET_EXPIRED') {
        setOtp('')
        setStep('code')
      }
    } finally {
      setLoading(false)
    }
  }

  function onSubmitEmail(e: FormEvent) {
    e.preventDefault()
    void run(async () => {
      await sendCode()
      setStep('code')
    })
  }

  function onSubmitCode(e: FormEvent) {
    e.preventDefault()
    void run(async () => {
      const res = await authApi.verifyResetCode({ email, code: otp })
      setResetToken(res.resetToken)
      setStep('password')
    })
  }

  function onSubmitPassword(e: FormEvent) {
    e.preventDefault()
    if (password.length < 8) return setError('Mật khẩu mới cần ít nhất 8 ký tự.')
    if (password !== confirm) return setError('Mật khẩu nhập lại không khớp.')
    void run(async () => {
      await authApi.resetPassword({ resetToken, newPassword: password })
      setStep('done')
    })
  }

  function onResend() {
    void run(async () => {
      await sendCode()
      setOtp('')
      setInfo('Nếu email đã đăng ký, một mã mới vừa được gửi. Mã cũ không còn dùng được.')
    })
  }

  if (step === 'done') {
    return (
      <AuthShell title="Đã đổi mật khẩu">
        <div className="space-y-4">
          <Notice>Bạn có thể đăng nhập bằng mật khẩu mới. Tài khoản đã được đăng xuất khỏi mọi thiết bị khác.</Notice>
          <Link to="/login" className="btn btn-primary w-full">Đăng nhập</Link>
        </div>
      </AuthShell>
    )
  }

  if (step === 'password') {
    return (
      <AuthShell title="Đặt mật khẩu mới" subtitle={`Cho tài khoản ${email}. Hoàn tất trong 10 phút.`}>
        <form onSubmit={onSubmitPassword} className="space-y-4">
          <div>
            <label htmlFor="fp-pw" className="label">Mật khẩu mới</label>
            <input id="fp-pw" type="password" required autoFocus className="input" value={password} onChange={e => setPassword(e.target.value)} />
            <p className="mt-1 text-xs text-slate-500">Tối thiểu 8 ký tự.</p>
          </div>
          <div>
            <label htmlFor="fp-pw2" className="label">Nhập lại mật khẩu mới</label>
            <input id="fp-pw2" type="password" required className="input" value={confirm} onChange={e => setConfirm(e.target.value)} />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button className="btn btn-primary w-full" disabled={loading}>{loading ? 'Đang đổi mật khẩu…' : 'Đổi mật khẩu'}</button>
        </form>
      </AuthShell>
    )
  }

  if (step === 'code') {
    return (
      <AuthShell title="Nhập mã xác thực">
        <form onSubmit={onSubmitCode} className="space-y-4">
          {/* Thông báo chung chung, không để lộ email nào đã đăng ký */}
          <Notice>
            Nếu <b>{email}</b> đã đăng ký, một mã 6 số vừa được gửi tới email này. Mã có hiệu lực 5 phút, nhớ xem cả thư mục Spam.
          </Notice>
          <OtpField value={otp} onChange={setOtp} />
          {error && <p className="text-sm text-red-600">{error}</p>}
          {info && <p className="text-sm text-emerald-700">{info}</p>}
          <button className="btn btn-primary w-full" disabled={otp.length !== 6 || loading}>
            {loading ? 'Đang kiểm tra…' : 'Tiếp tục'}
          </button>
          <p className="text-center text-sm text-slate-600">
            Chưa nhận được mã?{' '}
            {cooldown > 0 ? (
              <span className="text-slate-400">Gửi lại sau {cooldown}s</span>
            ) : (
              <button type="button" className="font-semibold text-brand-700 hover:underline" onClick={onResend}>
                Gửi lại mã
              </button>
            )}
          </p>
          <button type="button" className="block w-full text-center text-sm text-slate-500 hover:text-slate-800" onClick={() => { setStep('email'); setError(''); setInfo('') }}>
            Dùng email khác
          </button>
        </form>
      </AuthShell>
    )
  }

  return (
    <AuthShell title="Quên mật khẩu" subtitle="Nhập email đã đăng ký, chúng tôi sẽ gửi mã để đặt lại mật khẩu.">
      <form onSubmit={onSubmitEmail} className="space-y-4">
        <div>
          <label htmlFor="fp-email" className="label">Email</label>
          <input id="fp-email" type="email" required className="input" value={email} onChange={e => setEmail(e.target.value)} />
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button className="btn btn-primary w-full" disabled={loading}>{loading ? 'Đang gửi…' : 'Gửi mã xác thực'}</button>
      </form>
      <p className="mt-5 text-center text-sm">
        <Link to="/login" className="font-semibold text-brand-700 hover:underline">Quay lại đăng nhập</Link>
      </p>
    </AuthShell>
  )
}
