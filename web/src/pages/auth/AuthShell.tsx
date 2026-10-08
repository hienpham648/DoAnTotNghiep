import type { ReactNode } from 'react'
import { Logo } from '../../components/Header'
import ThemeToggle from '../../components/ThemeToggle'

export default function AuthShell({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col items-center bg-slate-50 px-4 py-10">
      <div className="absolute top-4 right-4"><ThemeToggle /></div>
      <Logo large />
      <div className="card mt-8 w-full max-w-md p-6 sm:p-8">
        <h1 className="text-xl font-bold">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
        <div className="mt-6">{children}</div>
      </div>
    </div>
  )
}

// Ô nhập mã OTP 6 số, dùng chung cho đăng ký và quên mật khẩu
export function OtpField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label htmlFor="otp" className="label">Mã xác thực (6 số)</label>
      <input
        id="otp"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        value={value}
        onChange={e => onChange(e.target.value.replace(/\D/g, ''))}
        className="input text-center text-2xl tracking-[0.5em] tabular-nums"
        placeholder="••••••"
      />
    </div>
  )
}
