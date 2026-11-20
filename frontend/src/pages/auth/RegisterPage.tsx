import { GraduationCap, Store } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { Notice } from '../../components/ui'
import { authApi, errorMessage } from '../../lib/api'
import AuthShell, { OtpField } from './AuthShell'
import { LegalLink } from '../public/LegalPage'
import { isValidPhone, PHONE_HINT } from '../../lib/phone'

type Step = 'form' | 'otp' | 'done'
type RegisterRole = 'student' | 'employer'

export default function RegisterPage() {
  const [params] = useSearchParams()
  const location = useLocation()
  // Từ trang đăng nhập chuyển sang khi tài khoản chưa xác thực: vào thẳng bước nhập mã
  const verifyEmail = (location.state as { verifyEmail?: string } | null)?.verifyEmail
  const [role, setRole] = useState<RegisterRole>(params.get('role') === 'employer' ? 'employer' : 'student')
  const [step, setStep] = useState<Step>(verifyEmail ? 'otp' : 'form')
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '' })
  const [agreed, setAgreed] = useState(false)
  // Email backend đã chuẩn hóa (chữ thường), dùng cho các bước sau
  const [email, setEmail] = useState(verifyEmail ?? '')
  const [otp, setOtp] = useState('')
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [loading, setLoading] = useState(false)
  const [cooldown, setCooldown] = useState(0)

  useEffect(() => {
    if (cooldown <= 0) return
    const t = setTimeout(() => setCooldown(c => c - 1), 1000)
    return () => clearTimeout(t)
  }, [cooldown])

  // Gửi mã một lần khi vào từ trang đăng nhập (ref chặn gửi 2 lần do StrictMode chạy effect 2 lần)
  const resentOnce = useRef(false)
  useEffect(() => {
    if (!verifyEmail || resentOnce.current) return
    resentOnce.current = true
    void onResend()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [verifyEmail])

  function set(field: keyof typeof form, value: string) {
    setForm(f => ({ ...f, [field]: value }))
  }

  async function onSubmitForm(e: FormEvent) {
    e.preventDefault()
    if (!isValidPhone(form.phone)) return setError('Số điện thoại không hợp lệ. ' + PHONE_HINT)
    if (form.password.length < 8) return setError('Mật khẩu cần ít nhất 8 ký tự.')
    if (form.password !== form.confirm) return setError('Mật khẩu nhập lại không khớp.')
    if (!agreed) return setError('Vui lòng đồng ý với Điều khoản sử dụng và Chính sách bảo mật.')
    setError('')
    setLoading(true)
    try {
      const res = await authApi.register({ role, name: form.name, email: form.email, phone: form.phone.trim(), password: form.password, acceptTerms: agreed })
      setEmail(res.email)
      setCooldown(res.resendAfterSeconds)
      setStep('otp')
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  async function onSubmitOtp(e: FormEvent) {
    e.preventDefault()
    setError('')
    setInfo('')
    setLoading(true)
    try {
      await authApi.verifyEmail({ email, code: otp })
      setStep('done')
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  async function onResend() {
    setError('')
    setInfo('')
    try {
      const res = await authApi.resendOtp(email)
      setCooldown(res.resendAfterSeconds)
      setOtp('')
      setInfo('Đã gửi mã mới. Mã cũ không còn dùng được.')
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  if (step === 'done') {
    return (
      <AuthShell title="Đăng ký thành công">
        <div className="space-y-4">
          <Notice>
            Email <b>{email}</b> đã được xác thực.
            {role === 'employer' && ' Tài khoản nhà tuyển dụng sẽ được quản trị viên xác minh trước khi đăng tin.'}
          </Notice>
          <Link to="/login" className="btn btn-primary w-full">Đăng nhập</Link>
        </div>
      </AuthShell>
    )
  }

  if (step === 'otp') {
    return (
      <AuthShell title="Xác thực email" subtitle={`Nhập mã 6 số đã gửi tới ${email}. Mã có hiệu lực trong 5 phút. Nếu không thấy, hãy xem cả thư mục Spam.`}>
        <form onSubmit={onSubmitOtp} className="space-y-4">
          <OtpField value={otp} onChange={setOtp} />
          {error && <p className="text-sm text-red-600">{error}</p>}
          {info && <p className="text-sm text-emerald-700">{info}</p>}
          <button className="btn btn-primary w-full" disabled={otp.length !== 6 || loading}>
            {loading ? 'Đang kiểm tra…' : 'Xác thực'}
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
        </form>
      </AuthShell>
    )
  }

  const roleOptions = [
    { value: 'student' as const, label: 'Sinh viên', desc: 'Tìm việc làm thêm', icon: GraduationCap },
    { value: 'employer' as const, label: 'Nhà tuyển dụng', desc: 'Đăng tin, tìm ứng viên', icon: Store },
  ]

  return (
    <AuthShell title="Tạo tài khoản" subtitle="Miễn phí cho cả sinh viên và nhà tuyển dụng">
      <div className="mb-5 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Loại tài khoản">
        {roleOptions.map(({ value, label, desc, icon: Icon }) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={role === value}
            onClick={() => setRole(value)}
            className={`rounded-lg border p-3 text-left transition-colors ${
              role === value ? 'border-brand-500 bg-brand-50 ring-1 ring-brand-500' : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <Icon className={`h-5 w-5 ${role === value ? 'text-brand-600' : 'text-slate-400'}`} />
            <div className="mt-2 text-sm font-semibold text-slate-900">{label}</div>
            <div className="text-xs text-slate-500">{desc}</div>
          </button>
        ))}
      </div>

      <form onSubmit={onSubmitForm} className="space-y-4">
        <div>
          <label htmlFor="reg-name" className="label">{role === 'student' ? 'Họ và tên' : 'Tên cửa hàng / doanh nghiệp'}</label>
          <input id="reg-name" required className="input" value={form.name} onChange={e => set('name', e.target.value)} />
        </div>
        <div>
          <label htmlFor="reg-email" className="label">Email</label>
          <input id="reg-email" type="email" required className="input" value={form.email} onChange={e => set('email', e.target.value)} placeholder="viecsinhvien@gmail.com" />
          {role === 'student' && (
            /@.+\.(edu|udn)\.vn$/i.test(form.email.trim()) ? (
              <p className="mt-1.5 text-xs font-medium text-emerald-700">Đây là email trường. Sau khi xác thực, tài khoản của bạn sẽ có huy hiệu Sinh viên.</p>
            ) : (
              <p className="mt-1.5 text-xs text-slate-500">
                <b>Nên dùng email trường (đuôi .edu.vn hoặc .udn.vn)</b> để được gắn huy hiệu Sinh viên và được nhà tuyển dụng ưu tiên. Email cá nhân khác vẫn đăng ký được nhưng không có huy hiệu.
              </p>
            )
          )}
        </div>
        <div>
          <label htmlFor="reg-phone" className="label">Số điện thoại</label>
          <input id="reg-phone" type="tel" autoComplete="tel" required className="input" value={form.phone} onChange={e => set('phone', e.target.value)} placeholder="0584154218" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="reg-pw" className="label">Mật khẩu</label>
            <input id="reg-pw" type="password" required className="input" value={form.password} onChange={e => set('password', e.target.value)} />
          </div>
          <div>
            <label htmlFor="reg-pw2" className="label">Nhập lại mật khẩu</label>
            <input id="reg-pw2" type="password" required className="input" value={form.confirm} onChange={e => set('confirm', e.target.value)} />
          </div>
        </div>

        <label className="flex items-start gap-2.5 text-sm text-slate-700">
          <input type="checkbox" checked={agreed} onChange={e => setAgreed(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-brand-600" />
          <span>
            Tôi đã đọc và đồng ý với{' '}
            <LegalLink doc="terms" className="font-semibold text-brand-700 hover:underline">Điều khoản sử dụng</LegalLink>
            {' '}và{' '}
            <LegalLink doc="privacy" className="font-semibold text-brand-700 hover:underline">Chính sách bảo mật</LegalLink>
            {' '}của ViệcSV.
          </span>
        </label>

        {error && <p className="text-sm text-red-600">{error}</p>}
        <button className="btn btn-primary w-full" disabled={loading || !agreed}>{loading ? 'Đang gửi mã…' : 'Tiếp tục'}</button>
      </form>

      <p className="mt-5 text-center text-sm text-slate-600">
        Đã có tài khoản? <Link to="/login" className="font-semibold text-brand-700 hover:underline">Đăng nhập</Link>
      </p>
    </AuthShell>
  )
}
