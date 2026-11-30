import { Lock, LogOut, type LucideIcon } from 'lucide-react'
import { Suspense, type ReactNode } from 'react'
import { Link, Navigate, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useUnread } from '../lib/chat'
import { session } from '../lib/session'
import type { Role } from '../types'
import { FooterAppDownload } from './AppDownload'
import Header from './Header'
import { Loading } from './ui'

function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-sm text-slate-500">
        <FooterAppDownload />
        <span className="flex flex-wrap gap-x-4 gap-y-1">
          <Link to="/dieu-khoan-su-dung" className="hover:text-slate-700 hover:underline">Điều khoản sử dụng</Link>
          <Link to="/chinh-sach-bao-mat" className="hover:text-slate-700 hover:underline">Chính sách bảo mật</Link>
        </span>
      </div>
    </footer>
  )
}

export function PublicLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">
        <Suspense fallback={<Loading />}><Outlet /></Suspense>
      </main>
      <Footer />
    </div>
  )
}

export interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  end?: boolean
  badge?: 'messages' | 'adminSupport' // hiện số tin chưa đọc loại này
}

/**
 * banner: dải thông báo hiện trên mọi trang; lockedPaths: mục menu bị khóa (hiện mờ kèm ổ khóa);
 * replaceContent: nội dung thay cho trang đang mở (khi trang đó đang bị khóa).
 */
export function DashboardLayout({ items, banner, lockedPaths = [], replaceContent }: {
  items: NavItem[]
  banner?: ReactNode
  lockedPaths?: string[]
  replaceContent?: ReactNode
}) {
  const { logout } = useAuth()
  // Gọi đủ 3 loại (hook không gọi có điều kiện được); loại không dùng với vai trò này luôn là 0, không hỏi server
  const unread = { messages: useUnread('messages'), adminSupport: useUnread('adminSupport') }
  return (
    <div className="min-h-screen">
      <Header />
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 md:flex-row md:py-8">
        <aside className="md:w-56 md:shrink-0 print:hidden">
          <nav className="flex gap-1 overflow-x-auto md:sticky md:top-24 md:flex-col">
            {items.map(({ to, label, icon: Icon, end, badge }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium ${
                    isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100'
                  }`
                }
              >
                <Icon className="h-4.5 w-4.5" />
                <span className={lockedPaths.includes(to) ? 'opacity-50' : undefined}>{label}</span>
                {lockedPaths.includes(to) && <Lock className="ml-auto h-3.5 w-3.5 text-slate-400" aria-label="Chưa dùng được" />}
                {badge && unread[badge] > 0 && (
                  <span className="ml-auto rounded-full bg-red-500 px-1.5 text-xs font-semibold text-white tabular-nums">{unread[badge]}</span>
                )}
              </NavLink>
            ))}
            {/* Đăng xuất: cuối menu, dưới "Đổi mật khẩu" */}
            <button
              type="button"
              onClick={() => { session.markManualLogout(); void logout() }}
              className="flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-600 hover:bg-red-50 hover:text-red-600"
            >
              <LogOut className="h-4.5 w-4.5" />
              Đăng xuất
            </button>
          </nav>
        </aside>
        <main className="min-w-0 flex-1">
          {banner}
          {replaceContent ?? <Suspense fallback={<Loading />}><Outlet /></Suspense>}
        </main>
      </div>
    </div>
  )
}

// Chặn truy cập khi chưa đăng nhập hoặc sai vai trò
export function RequireRole({ role, children }: { role: Role; children: ReactNode }) {
  const { user } = useAuth()
  const location = useLocation()
  if (!user) {
    // Tự bấm đăng xuất: về trang chủ; hết phiên: sang trang đăng nhập, đăng nhập lại thì quay về trang đang xem
    return session.wasManualLogout()
      ? <Navigate to="/" replace />
      : <Navigate to="/login" replace state={{ from: location.pathname }} />
  }
  if (user.role !== role) return <Navigate to="/" replace />
  return <>{children}</>
}
