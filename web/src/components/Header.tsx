import { BriefcaseBusiness, ChevronDown, LogOut, MessageCircle, Search } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import logo from '../assets/logo.png'
import { useAuth } from '../context/AuthContext'
import { useMessagesPath, useUnreadMessages } from '../lib/chat'
import { ROLE_HOME, ROLE_LABEL } from '../lib/labels'
import { session } from '../lib/session'
import NotificationBell from './NotificationBell'
import ThemeToggle from './ThemeToggle'
import { Avatar } from './ui'

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2 font-bold text-slate-900">
      {/* Nền trắng cố định (#fff): chế độ tối vẫn thấy rõ logo đen */}
      <img src={logo} alt="" className="h-9 w-9 rounded-lg bg-[#fff] p-0.5 ring-1 ring-slate-200" />
      <span className="text-lg">Việc<span className="text-brand-600">SV</span></span>
    </Link>
  )
}

const navCls = ({ isActive }: { isActive: boolean }) =>
  `rounded-md px-3 py-2 text-sm font-medium ${isActive ? 'text-brand-700' : 'text-slate-600 hover:text-slate-900'}`

// Mục con của "Quản lý việc làm": các trang của sinh viên (khách bấm vào sẽ được đưa sang đăng nhập)
const JOB_MANAGE_LINKS = [
  { to: '/student/recommended', label: 'Việc làm dành riêng cho bạn' },
  { to: '/student/applications', label: 'Việc làm đã ứng tuyển' },
  { to: '/student/saved', label: 'Việc làm đã lưu' },
  { to: '/student/posts', label: 'Tin tìm việc của tôi' },
]

/** Menu "Việc làm" cạnh logo: bấm để mở, bấm ra ngoài / nhấn Esc / chuyển trang thì đóng. */
function JobsMenu() {
  const { user } = useAuth()
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const showManage = !user || user.role === 'student'
  const itemCls = 'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-brand-50 hover:text-brand-700'

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen(o => !o)}
        className={`inline-flex items-center gap-1 ${navCls({ isActive: open || pathname.startsWith('/jobs') })}`}
      >
        Việc làm
        <ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="card absolute top-full left-0 z-30 mt-2 w-72 p-2 shadow-lg">
          <Link to="/jobs" className={itemCls}>
            <Search className="h-5 w-5 shrink-0 text-brand-600" />Tìm việc làm
          </Link>
          {showManage && (
            <>
              <div className="flex items-center gap-3 px-3 pt-2.5 pb-1 text-sm font-semibold text-slate-900">
                <BriefcaseBusiness className="h-5 w-5 shrink-0 text-brand-600" />Quản lý việc làm
              </div>
              <ul>
                {JOB_MANAGE_LINKS.map(l => (
                  <li key={l.to}>
                    <Link to={l.to} className={`${itemCls} pl-11`}>{l.label}</Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  )
}

export default function Header() {
  const { user, logout } = useAuth()
  const unread = useUnreadMessages()
  const messagesPath = useMessagesPath()

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4">
        <Logo />
        {/* Tài khoản bị khóa chỉ ở trang liên hệ quản trị viên: ẩn các mục điều hướng */}
        {!user?.locked && (
          <nav className="ml-4 hidden items-center gap-1 md:flex">
            <JobsMenu />
            <NavLink to="/candidates" className={navCls}>Danh sách ứng viên</NavLink>
          </nav>
        )}

        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />
          {user ? (
            <>
              {(user.role === 'student' || user.role === 'employer') && !user.locked && (
                <Link to={messagesPath} className="relative rounded-lg p-2 text-slate-500 hover:bg-slate-100" title="Tin nhắn">
                  <MessageCircle className="h-5 w-5" />
                  {unread > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-4.5 rounded-full bg-red-500 px-1 text-center text-[11px] leading-4.5 font-semibold text-white tabular-nums">
                      {unread > 99 ? '99+' : unread}
                    </span>
                  )}
                  <span className="sr-only">Tin nhắn{unread > 0 ? ` (${unread} chưa đọc)` : ''}</span>
                </Link>
              )}
              {!user.locked && <NotificationBell />}
              {(user.role === 'student' || user.role === 'employer') && (
                <Avatar role={user.role} name={user.name} size="sm" />
              )}
              <Link to={ROLE_HOME[user.role]} className="hidden text-right sm:block">
                <div className="text-sm font-semibold text-slate-900">{user.name}</div>
                <div className="text-xs text-slate-500">{ROLE_LABEL[user.role]}</div>
              </Link>
              {/* Đăng xuất nằm ở menu bên trái; trang "Tài khoản bị khóa" không có menu nên giữ nút ở đây */}
              {user.locked && (
                <button
                  type="button"
                  onClick={() => { session.markManualLogout(); void logout() }}
                  className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                  title="Đăng xuất"
                >
                  <LogOut className="h-5 w-5" />
                  <span className="sr-only">Đăng xuất</span>
                </button>
              )}
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-outline">Đăng nhập</Link>
              <Link to="/register" className="btn btn-primary hidden sm:inline-flex">Đăng ký</Link>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
