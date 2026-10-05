import { Bookmark, BriefcaseBusiness, Building2, FileCheck2, Flag, KeyRound, LayoutDashboard, LifeBuoy, Megaphone, MessageCircle, ShieldCheck, Sparkles, UserCheck, UserRound, Users } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { DashboardLayout, PublicLayout, RequireRole, type NavItem } from './components/Layouts'
import { EmptyState } from './components/ui'
import { useAuth } from './context/AuthContext'
import { ROLE_HOME } from './lib/labels'
import { session } from './lib/session'
import ChangePasswordPage from './pages/account/ChangePasswordPage'
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminJobsPage from './pages/admin/AdminJobsPage'
import AdminSupportPage from './pages/admin/AdminSupportPage'
import AdminPostsPage from './pages/admin/AdminPostsPage'
import AdminReportsPage from './pages/admin/AdminReportsPage'
import AdminUsersPage from './pages/admin/AdminUsersPage'
import MessagesPage from './pages/chat/MessagesPage'
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage'
import LoginPage from './pages/auth/LoginPage'
import RegisterPage from './pages/auth/RegisterPage'
import ApplicantsPage from './pages/employer/ApplicantsPage'
import CompanyProfilePage from './pages/employer/CompanyProfilePage'
import EmployerDashboard from './pages/employer/EmployerDashboard'
import EmployerLayout from './pages/employer/EmployerLayout'
import EmployerJobsPage from './pages/employer/EmployerJobsPage'
import JobFormPage from './pages/employer/JobFormPage'
import PicksPage from './pages/employer/PicksPage'
import CandidateDetailPage from './pages/public/CandidateDetailPage'
import CandidatesPage from './pages/public/CandidatesPage'
import CompanyPage from './pages/public/CompanyPage'
import HomePage from './pages/public/HomePage'
import JobDetailPage from './pages/public/JobDetailPage'
import JobListPage from './pages/public/JobListPage'
import ApplicationsPage from './pages/student/ApplicationsPage'
import MyPostsPage from './pages/student/MyPostsPage'
import PostFormPage from './pages/student/PostFormPage'
import ProfilePage from './pages/student/ProfilePage'
import RecommendationsPage from './pages/student/RecommendationsPage'
import SavedJobsPage from './pages/student/SavedJobsPage'
import LockedPage from './pages/support/LockedPage'
import SupportPage from './pages/support/SupportPage'

const STUDENT_NAV: NavItem[] = [
  { to: '/student/recommended', label: 'Gợi ý cho bạn', icon: Sparkles },
  { to: '/student/applications', label: 'Việc đã ứng tuyển', icon: FileCheck2 },
  { to: '/student/messages', label: 'Tin nhắn', icon: MessageCircle, badge: 'messages' },
  { to: '/student/saved', label: 'Việc đã lưu', icon: Bookmark },
  { to: '/student/posts', label: 'Tin tìm việc của tôi', icon: Megaphone },
  { to: '/student/profile', label: 'Hồ sơ của tôi', icon: UserRound },
  { to: '/student/support', label: 'Liên hệ quản trị viên', icon: LifeBuoy, badge: 'support' },
  { to: '/student/password', label: 'Đổi mật khẩu', icon: KeyRound },
]

const EMPLOYER_NAV: NavItem[] = [
  { to: '/employer', label: 'Tổng quan', icon: LayoutDashboard, end: true },
  { to: '/employer/jobs', label: 'Tin tuyển dụng', icon: BriefcaseBusiness },
  { to: '/employer/picks', label: 'Ứng viên đã chốt', icon: UserCheck },
  { to: '/employer/messages', label: 'Tin nhắn', icon: MessageCircle, badge: 'messages' },
  { to: '/employer/profile', label: 'Hồ sơ doanh nghiệp', icon: Building2 },
  { to: '/employer/support', label: 'Liên hệ quản trị viên', icon: LifeBuoy, badge: 'support' },
  { to: '/employer/password', label: 'Đổi mật khẩu', icon: KeyRound },
]

const ADMIN_NAV: NavItem[] = [
  { to: '/admin', label: 'Tổng quan', icon: LayoutDashboard, end: true },
  { to: '/admin/jobs', label: 'Kiểm duyệt tin', icon: ShieldCheck },
  { to: '/admin/posts', label: 'Duyệt tin tìm việc', icon: Megaphone },
  { to: '/admin/reports', label: 'Báo xấu', icon: Flag },
  { to: '/admin/users', label: 'Người dùng', icon: Users },
  { to: '/admin/support', label: 'Hỗ trợ người dùng', icon: LifeBuoy, badge: 'adminSupport' },
  { to: '/admin/password', label: 'Đổi mật khẩu', icon: KeyRound },
]

function NotFound() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <EmptyState title="Không tìm thấy trang" action={<Link to="/" className="btn btn-primary">Về trang chủ</Link>} />
    </div>
  )
}

/**
 * Tài khoản bị khóa: mọi trang đều chuyển về /locked (chỉ nhắn tin với quản trị viên).
 * Được mở khóa (hoặc đăng xuất) thì rời /locked về trang chính.
 */
function LockGate({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const { pathname } = useLocation()
  if (user?.locked && pathname !== '/locked') return <Navigate to="/locked" replace />
  if (!user?.locked && pathname === '/locked') {
    if (!user) return <Navigate to={session.wasManualLogout() ? '/' : '/login'} replace />
    return <Navigate to={ROLE_HOME[user.role]} replace state={{ notice: 'Tài khoản của bạn đã được mở khóa.' }} />
  }
  return <>{children}</>
}

export default function App() {
  return (
    <LockGate>
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<HomePage />} />
        <Route path="jobs" element={<JobListPage />} />
        <Route path="jobs/near" element={<JobListPage mapOnly />} />
        <Route path="jobs/:id" element={<JobDetailPage />} />
        <Route path="companies/:id" element={<CompanyPage />} />
        <Route path="candidates" element={<CandidatesPage />} />
        <Route path="candidates/:id" element={<CandidateDetailPage />} />
        <Route path="*" element={<NotFound />} />
      </Route>

      <Route path="login" element={<LoginPage />} />
      <Route path="register" element={<RegisterPage />} />
      <Route path="forgot-password" element={<ForgotPasswordPage />} />
      <Route path="locked" element={<LockedPage />} />

      <Route path="student" element={<RequireRole role="student"><DashboardLayout items={STUDENT_NAV} /></RequireRole>}>
        <Route path="recommended" element={<RecommendationsPage />} />
        <Route path="applications" element={<ApplicationsPage />} />
        <Route path="saved" element={<SavedJobsPage />} />
        <Route path="posts" element={<MyPostsPage />} />
        <Route path="posts/new" element={<PostFormPage />} />
        <Route path="messages" element={<MessagesPage />} />
        <Route path="messages/:id" element={<MessagesPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="support" element={<SupportPage />} />
        <Route path="password" element={<ChangePasswordPage />} />
      </Route>

      <Route path="employer" element={<RequireRole role="employer"><EmployerLayout items={EMPLOYER_NAV} /></RequireRole>}>
        <Route index element={<EmployerDashboard />} />
        <Route path="jobs" element={<EmployerJobsPage />} />
        <Route path="jobs/new" element={<JobFormPage />} />
        <Route path="jobs/:id/applicants" element={<ApplicantsPage />} />
        <Route path="profile" element={<CompanyProfilePage />} />
        <Route path="picks" element={<PicksPage />} />
        <Route path="messages" element={<MessagesPage />} />
        <Route path="messages/:id" element={<MessagesPage />} />
        <Route path="support" element={<SupportPage />} />
        <Route path="password" element={<ChangePasswordPage />} />
      </Route>

      <Route path="admin" element={<RequireRole role="admin"><DashboardLayout items={ADMIN_NAV} /></RequireRole>}>
        <Route index element={<AdminDashboard />} />
        <Route path="jobs" element={<AdminJobsPage />} />
        <Route path="posts" element={<AdminPostsPage />} />
        <Route path="reports" element={<AdminReportsPage />} />
        <Route path="users" element={<AdminUsersPage />} />
        <Route path="support" element={<AdminSupportPage />} />
        <Route path="support/:id" element={<AdminSupportPage />} />
        <Route path="password" element={<ChangePasswordPage />} />
      </Route>
    </Routes>
    </LockGate>
  )
}
