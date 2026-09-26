import { LogOut, MessageCircle } from 'lucide-react'
import { Link, NavLink } from 'react-router-dom'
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
            <NavLink to="/jobs" className={navCls}>Danh sách việc làm</NavLink>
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
