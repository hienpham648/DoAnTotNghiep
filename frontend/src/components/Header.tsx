import { BriefcaseBusiness, Building2, ChevronDown, GraduationCap, Home, LogOut, Menu, MessageCircle, Search, Smartphone, Users, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import logo from '../assets/logo.png'
import { useAuth } from '../context/AuthContext'
import { APP_PAGE, device } from '../lib/appDownload'
import { useMessagesPath, useUnreadMessages } from '../lib/chat'
import { ACCOUNT_HOME, ROLE_LABEL } from '../lib/labels'
import { session } from '../lib/session'
import NotificationBell from './NotificationBell'
import ThemeToggle from './ThemeToggle'
import { Avatar } from './ui'

/** large: bản to dùng ở các trang đăng nhập / đăng ký, nơi logo đứng một mình phía trên khung. */
export function Logo({ large = false }: { large?: boolean }) {
  return (
    <Link to="/" className={`flex items-center font-bold text-brand-600 ${large ? 'gap-3' : 'gap-2'}`}>
      <img src={logo} alt="" className={large ? 'h-20 w-20 rounded-2xl' : 'h-9 w-9 rounded-lg'} />
      <span className={large ? 'text-4xl' : 'text-lg'}>ViệcSV</span>
    </Link>
  )
}

const navCls = ({ isActive }: { isActive: boolean }) =>
  `rounded-md px-2 py-2 text-sm font-medium whitespace-nowrap lg:px-3 ${isActive ? 'text-brand-700' : 'text-slate-600 hover:text-slate-900'}`

// Mục con của "Quản lý việc làm": các trang của sinh viên (khách bấm vào sẽ được đưa sang đăng nhập)
const JOB_MANAGE_LINKS = [
  { to: '/student/recommended', label: 'Việc làm quanh bạn' },
  { to: '/student/applications', label: 'Việc làm đã ứng tuyển' },
  { to: '/student/saved', label: 'Việc làm đã lưu' },
  { to: '/student/viewers', label: 'Lượt xem hồ sơ' },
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

/** Menu "Hướng dẫn": hai trang hướng dẫn sử dụng, ai cũng xem được. Đóng mở giống menu "Việc làm". */
function GuideMenu() {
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

  const itemCls = 'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-brand-50 hover:text-brand-700'

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen(o => !o)}
        className={`inline-flex items-center gap-1 ${navCls({ isActive: open || pathname.startsWith('/guide') })}`}
      >
        Hướng dẫn
        <ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="card absolute top-full left-0 z-30 mt-2 w-72 p-2 shadow-lg">
          <Link to="/guide/student" className={itemCls}>
            <GraduationCap className="h-5 w-5 shrink-0 text-brand-600" />Hướng dẫn cho sinh viên
          </Link>
          <Link to="/guide/employer" className={itemCls}>
            <Building2 className="h-5 w-5 shrink-0 text-brand-600" />Hướng dẫn cho nhà tuyển dụng
          </Link>
        </div>
      )}
    </div>
  )
}

/** Menu ☰ cho màn hình hẹp (dưới md, nơi thanh điều hướng ngang bị ẩn): trượt xuống dưới thanh đầu trang, bấm ra ngoài / Esc / chuyển trang thì đóng. */
function MobileMenu() {
  const { user } = useAuth()
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    if (!open) return
    const onDown = (e: Event) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const showManage = !user || user.role === 'student'
  const itemCls = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 rounded-lg px-3 py-3 text-base font-medium ${isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-700 hover:bg-slate-100'}`
  const groupCls = 'px-3 pt-4 pb-1 text-xs font-semibold tracking-wide text-slate-500 uppercase'

  return (
    <div ref={box} className="md:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-label={open ? 'Đóng menu' : 'Mở menu'}
        onClick={() => setOpen(o => !o)}
        className="-ml-2 rounded-lg p-2 text-slate-600 hover:bg-slate-100"
      >
        {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
      </button>
      {open && (
        <nav className="absolute inset-x-0 top-full z-30 max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-slate-200 bg-white px-4 pt-2 pb-4 shadow-lg">
          <NavLink to="/" end className={itemCls}><Home className="h-5 w-5 shrink-0 text-brand-600" />Trang chủ</NavLink>
          <NavLink to="/jobs" end className={itemCls}><Search className="h-5 w-5 shrink-0 text-brand-600" />Tìm việc làm</NavLink>
          {user?.role === 'employer' && (
            <NavLink to="/employer/candidates" className={itemCls}><Users className="h-5 w-5 shrink-0 text-brand-600" />Tìm ứng viên</NavLink>
          )}
          {showManage && (
            <>
              <div className={groupCls}>Quản lý việc làm</div>
              {JOB_MANAGE_LINKS.map(l => <NavLink key={l.to} to={l.to} className={itemCls}><span className="pl-8">{l.label}</span></NavLink>)}
            </>
          )}
          <div className={groupCls}>Hướng dẫn</div>
          <NavLink to="/guide/student" className={itemCls}><GraduationCap className="h-5 w-5 shrink-0 text-brand-600" />Dành cho sinh viên</NavLink>
          <NavLink to="/guide/employer" className={itemCls}><Building2 className="h-5 w-5 shrink-0 text-brand-600" />Dành cho nhà tuyển dụng</NavLink>
          {device() === 'android' && (
            <NavLink to={APP_PAGE} className={itemCls}><Smartphone className="h-5 w-5 shrink-0 text-brand-600" />Tải app</NavLink>
          )}
          {!user && (
            <div className="mt-4 flex gap-2">
              <Link to="/login" className="btn btn-outline flex-1">Đăng nhập</Link>
              <Link to="/register" className="btn btn-primary flex-1">Đăng ký</Link>
            </div>
          )}
        </nav>
      )}
    </div>
  )
}

export default function Header() {
  const { user, logout } = useAuth()
  const unread = useUnreadMessages()
  const messagesPath = useMessagesPath()

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white print:hidden">
      <div className="relative mx-auto flex h-16 max-w-7xl items-center gap-2 px-4 lg:gap-4">
        {!user?.locked && <MobileMenu />}
        <Logo />
        {/* Tài khoản bị khóa chỉ ở trang giải trình với quản trị viên: ẩn các mục điều hướng */}
        {!user?.locked && (
          <nav className="hidden items-center md:flex lg:ml-4 lg:gap-1">
            <NavLink to="/" end className={navCls}>Trang chủ</NavLink>
            <JobsMenu />
            <GuideMenu />
            {user?.role === 'employer' && <NavLink to="/employer/candidates" className={navCls}>Tìm ứng viên</NavLink>}
          </nav>
        )}

        <div className="ml-auto flex items-center gap-1 lg:gap-2">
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
                // Màn hình hẹp không đủ chỗ hiện tên, nên hình đại diện cũng dẫn về trang tài khoản
                <Link to={ACCOUNT_HOME[user.role]} title={user.name}>
                  <Avatar role={user.role} userId={user.id} name={user.name} size="sm" />
                </Link>
              )}
              <Link to={ACCOUNT_HOME[user.role]} className="hidden text-right whitespace-nowrap lg:block">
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
