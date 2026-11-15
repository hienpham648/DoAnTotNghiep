import { BadgeCheck } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import avatarEmployer from '../assets/avatar-employer.png'
import avatarStudent from '../assets/avatar-student.png'
import { useAvatarUrl } from '../lib/avatar'
import type { Tone } from '../lib/labels'

const TONE_CLASS: Record<Tone, string> = {
  green: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  amber: 'bg-amber-50 text-amber-800 ring-amber-200',
  red: 'bg-red-50 text-red-700 ring-red-200',
  slate: 'bg-slate-100 text-slate-600 ring-slate-200',
  blue: 'bg-sky-50 text-sky-700 ring-sky-200',
}

export function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center whitespace-nowrap px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${TONE_CLASS[tone]}`}>
      {children}
    </span>
  )
}

/**
 * Huy hiệu loại tài khoản: Sinh viên (đăng ký bằng email trường .edu.vn), Đã tốt nghiệp hoặc Tự do
 * (email cá nhân, người dùng tự chọn). Chưa chọn thì không có huy hiệu.
 */
export function KindBadge({ kind }: { kind: 'student' | 'graduate' | 'free' | null | undefined }) {
  if (!kind) return null
  const meta = {
    student: { label: 'Sinh viên', title: 'Đăng ký bằng email trường', cls: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
    graduate: { label: 'Đã tốt nghiệp', title: 'Đã tốt nghiệp một trường đại học hoặc cao đẳng', cls: 'bg-sky-50 text-sky-700 ring-sky-200' },
    free: { label: 'Tự do', title: 'Người tìm việc tự do, không thuộc trường nào', cls: 'bg-slate-100 text-slate-600 ring-slate-200' },
  }[kind]
  return (
    <span
      title={meta.title}
      className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${meta.cls}`}
    >
      <BadgeCheck className="h-3.5 w-3.5" />{meta.label}
    </span>
  )
}

/** Dòng học vấn ngắn gọn theo loại tài khoản (sinh viên: ngành, năm, trường; đã tốt nghiệp: trường, năm tốt nghiệp). */
export function educationLine(p: { profileKind: string | null; major: string | null; studyYear: number | null; school: string | null; graduationYear: number | null }) {
  if (p.profileKind === 'graduate') {
    return [p.major, p.school, p.graduationYear ? `tốt nghiệp ${p.graduationYear}` : 'đã tốt nghiệp'].filter(Boolean).join(' · ')
  }
  if (p.profileKind === 'free') return 'Tự do'
  return [p.major, p.studyYear ? `năm ${p.studyYear}` : null, p.school].filter(Boolean).join(' · ')
}

export function Chip({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
      {children}
    </span>
  )
}

type AvatarProps = { role: 'student' | 'employer'; name: string; size?: 'sm' | 'md' | 'lg' | 'xl' }

const AVATAR_SIZE = { sm: 'h-8 w-8', md: 'h-12 w-12', lg: 'h-16 w-16', xl: 'h-24 w-24' }

// Nền trắng cố định (#fff) để chế độ tối vẫn thấy rõ hình mặc định màu đen
const avatarCls = (size: keyof typeof AVATAR_SIZE) =>
  `shrink-0 rounded-lg bg-[#fff] object-cover ring-1 ring-slate-200 ${AVATAR_SIZE[size]}`

/**
 * Ảnh đại diện. Có userId thì lấy ảnh của người đó từ server (ảnh họ tải lên, chưa tải thì server trả hình
 * mặc định); không có userId thì hiện luôn hình mặc định theo vai trò: sinh viên hình người, nhà tuyển dụng hình tòa nhà.
 */
export function Avatar({ userId, ...props }: AvatarProps & { userId?: number | null }) {
  return userId == null ? <DefaultAvatar {...props} /> : <UserAvatar userId={userId} {...props} />
}

function DefaultAvatar({ role, name, size = 'md' }: AvatarProps) {
  return <img src={role === 'student' ? avatarStudent : avatarEmployer} alt={name} title={name} className={avatarCls(size)} />
}

function UserAvatar({ userId, ...props }: AvatarProps & { userId: number }) {
  const url = useAvatarUrl(userId)
  // Đường dẫn ảnh nào đã tải lỗi (mất mạng, dịch vụ tài khoản đang ngừng): hiện hình mặc định thay cho ảnh vỡ
  const [failedUrl, setFailedUrl] = useState('')
  if (failedUrl === url) return <DefaultAvatar {...props} />
  return (
    <img src={url} alt={props.name} title={props.name} loading="lazy" className={avatarCls(props.size ?? 'md')} onError={() => setFailedUrl(url)} />
  )
}

export function PageHeader({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold">{title}</h1>
        {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
      </div>
      {action}
    </div>
  )
}

export function StatCard({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div className="card p-5">
      <div className="text-sm text-slate-500">{label}</div>
      <div className="mt-1 text-3xl font-bold tabular-nums text-slate-900">{value}</div>
      {hint && <div className="mt-1 text-xs text-slate-500">{hint}</div>}
    </div>
  )
}

/**
 * Dải số liệu liền nhau ở đầu trang (thay cho nhiều ô rời giống hệt nhau): các ô cách nhau 1px trên nền màu viền
 * nên thành đường kẻ ở mọi bề rộng. 2 cột trên điện thoại, đủ cột từ màn hình lớn.
 */
export function StatStrip({ items }: { items: { label: string; value: ReactNode; note?: ReactNode }[] }) {
  const cols = items.length === 3 ? 'sm:grid-cols-3' : 'lg:grid-cols-4'
  return (
    <section className={`card grid grid-cols-2 gap-px overflow-hidden bg-slate-200 ${cols}`}>
      {items.map((it, i) => (
        <div key={it.label} className={`bg-white px-5 py-4 ${items.length === 3 && i === 0 ? 'col-span-2 sm:col-span-1' : ''}`}>
          <p className="text-sm text-slate-500">{it.label}</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">{it.value}</p>
          {it.note && <p className="mt-0.5 text-xs">{it.note}</p>}
        </div>
      ))}
    </section>
  )
}

export function EmptyState({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center px-6 py-12 text-center">
      <p className="font-semibold text-slate-900">{title}</p>
      {description && <p className="mt-1 max-w-md text-sm text-slate-500">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Notice({ tone = 'green', children }: { tone?: 'green' | 'amber'; children: ReactNode }) {
  const cls = tone === 'green'
    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
    : 'border-amber-200 bg-amber-50 text-amber-900'
  return <div className={`rounded-lg border px-4 py-3 text-sm ${cls}`}>{children}</div>
}

export function Loading({ text = 'Đang tải…' }: { text?: string }) {
  return <div className="py-12 text-center text-sm text-slate-500">{text}</div>
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
      {message}
      {onRetry && (
        <button type="button" onClick={onRetry} className="ml-3 font-semibold underline">Thử lại</button>
      )}
    </div>
  )
}

/**
 * Thanh chuyển trang: nút trước / sau và các số trang. Nhiều trang thì chỉ hiện trang đầu, trang cuối
 * và các trang quanh trang đang xem, phần bỏ qua thay bằng dấu "…". Chỉ có một trang thì không hiện gì.
 */
export function Pagination({ page, totalPages, onChange }: { page: number; totalPages: number; onChange: (page: number) => void }) {
  if (totalPages <= 1) return null
  const shown = new Set([1, totalPages, page - 1, page, page + 1])
  const pages = [...shown].filter(p => p >= 1 && p <= totalPages).sort((a, b) => a - b)
  const cell = 'flex h-9 min-w-9 items-center justify-center rounded-lg border px-2 text-sm font-medium'
  const idle = 'border-slate-200 bg-white text-slate-700 hover:border-brand-200 hover:bg-brand-50'
  return (
    <nav aria-label="Chuyển trang" className="mt-6 flex flex-wrap items-center justify-center gap-1.5">
      <button type="button" className={`${cell} ${idle} disabled:opacity-40`} disabled={page <= 1} onClick={() => onChange(page - 1)}>
        Trước
      </button>
      {pages.map((p, i) => (
        <span key={p} className="flex items-center gap-1.5">
          {i > 0 && p - pages[i - 1] > 1 && <span className="px-1 text-slate-400">…</span>}
          <button
            type="button"
            aria-current={p === page ? 'page' : undefined}
            className={`${cell} tabular-nums ${p === page ? 'border-brand-600 bg-brand-600 text-on-brand' : idle}`}
            onClick={() => onChange(p)}
          >
            {p}
          </button>
        </span>
      ))}
      <button type="button" className={`${cell} ${idle} disabled:opacity-40`} disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
        Sau
      </button>
    </nav>
  )
}
