import { BarChart3, Bookmark, BriefcaseBusiness, Building2, Eye, FileCheck2, FilePen, Flag, KeyRound, LayoutDashboard, LifeBuoy, Lightbulb, MapPin, MessageCircle, Receipt, ShieldCheck, Star, Tags, Target, ThumbsUp, UserRound, UserSearch, UserX, Users } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import AssistantWidget from './components/AssistantWidget'
import { DashboardLayout, PublicLayout, RequireRole, type NavItem } from './components/Layouts'
import { EmptyState } from './components/ui'
import { useAuth } from './context/AuthContext'
import { ROLE_HOME } from './lib/labels'
import { session } from './lib/session'
import ChangePasswordPage from './pages/account/ChangePasswordPage'
import DeleteAccountPage from './pages/account/DeleteAccountPage'
import AdminDeletionRequestsPage from './pages/admin/AdminDeletionRequestsPage'
import ReviewsPage from './pages/account/ReviewsPage'
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminCategoriesPage from './pages/admin/AdminCategoriesPage'
import AdminCitiesPage from './pages/admin/AdminCitiesPage'
import AdminFeedbackPage from './pages/admin/AdminFeedbackPage'
import AdminJobsPage from './pages/admin/AdminJobsPage'
import AdminPaymentsPage from './pages/admin/AdminPaymentsPage'
import AdminServiceRatingsPage from './pages/admin/AdminServiceRatingsPage'
import AdminSupportPage from './pages/admin/AdminSupportPage'
import AdminReportsPage from './pages/admin/AdminReportsPage'
import AdminReviewsPage from './pages/admin/AdminReviewsPage'
import AdminStatsPage from './pages/admin/AdminStatsPage'
import AdminUsersPage from './pages/admin/AdminUsersPage'
import MessagesPage from './pages/chat/MessagesPage'
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage'
import LoginPage from './pages/auth/LoginPage'
import RegisterPage from './pages/auth/RegisterPage'
import ApplicantsPage from './pages/employer/ApplicantsPage'
import CandidateDetailPage from './pages/employer/CandidateDetailPage'
import CandidatesPage from './pages/employer/CandidatesPage'
import CompanyProfilePage from './pages/employer/CompanyProfilePage'
import EmployerDashboard from './pages/employer/EmployerDashboard'
import EmployerLayout from './pages/employer/EmployerLayout'
import EmployerJobsPage from './pages/employer/EmployerJobsPage'
import EmployerPaymentsPage from './pages/employer/EmployerPaymentsPage'
import EmployerStatsPage from './pages/employer/EmployerStatsPage'
import FeedbackPage from './pages/employer/FeedbackPage'
import JobFormPage from './pages/employer/JobFormPage'
import CompanyPage from './pages/public/CompanyPage'
import GuidePage from './pages/public/GuidePage'
import LegalPage from './pages/public/LegalPage'
import HomePage from './pages/public/HomePage'
import JobDetailPage from './pages/public/JobDetailPage'
import JobListPage from './pages/public/JobListPage'
import ViewersPage from './pages/student/ViewersPage'
import RecommendedPage from './pages/student/RecommendedPage'
import CvBuilderPage from './pages/student/CvBuilderPage'
import ApplicationsPage from './pages/student/ApplicationsPage'
import ProfilePage from './pages/student/ProfilePage'
import SavedJobsPage from './pages/student/SavedJobsPage'
import LockedPage from './pages/support/LockedPage'

const STUDENT_NAV: NavItem[] = [
  { to: '/student/recommended', label: 'Việc làm phù hợp', icon: Target },
  { to: '/student/applications', label: 'Việc đã ứng tuyển', icon: FileCheck2 },
  { to: '/student/viewers', label: 'Lượt xem hồ sơ', icon: Eye },
  { to: '/student/messages', label: 'Tin nhắn', icon: MessageCircle, badge: 'messages' },
  { to: '/student/saved', label: 'Việc đã lưu', icon: Bookmark },
  { to: '/student/reviews', label: 'Đánh giá', icon: Star },
  { to: '/student/profile', label: 'Hồ sơ của tôi', icon: UserRound },
  { to: '/student/cv-builder', label: 'Tạo CV', icon: FilePen },
  { to: '/student/password', label: 'Đổi mật khẩu', icon: KeyRound },
  { to: '/student/delete-account', label: 'Xóa tài khoản', icon: UserX },
]

const EMPLOYER_NAV: NavItem[] = [
  { to: '/employer', label: 'Tổng quan', icon: LayoutDashboard, end: true },
  { to: '/employer/jobs', label: 'Tin tuyển dụng', icon: BriefcaseBusiness },
  { to: '/employer/candidates', label: 'Tìm ứng viên', icon: UserSearch },
  { to: '/employer/stats', label: 'Theo dõi tuyển dụng', icon: BarChart3 },
  { to: '/employer/payments', label: 'Lịch sử thanh toán', icon: Receipt },
  { to: '/employer/reviews', label: 'Đánh giá', icon: Star },
  { to: '/employer/messages', label: 'Tin nhắn', icon: MessageCircle, badge: 'messages' },
  { to: '/employer/profile', label: 'Hồ sơ doanh nghiệp', icon: Building2 },
  { to: '/employer/feedback', label: 'Góp ý', icon: Lightbulb },
  { to: '/employer/password', label: 'Đổi mật khẩu', icon: KeyRound },
  { to: '/employer/delete-account', label: 'Xóa tài khoản', icon: UserX },
]

const ADMIN_NAV: NavItem[] = [
  { to: '/admin', label: 'Tổng quan', icon: LayoutDashboard, end: true },
  { to: '/admin/stats', label: 'Thống kê, báo cáo', icon: BarChart3 },
  { to: '/admin/payments', label: 'Giao dịch', icon: Receipt },
  { to: '/admin/jobs', label: 'Kiểm duyệt tin', icon: ShieldCheck },
  { to: '/admin/reports', label: 'Báo xấu', icon: Flag },
  { to: '/admin/reviews', label: 'Đánh giá', icon: Star },
  { to: '/admin/service-ratings', label: 'Phản hồi dịch vụ', icon: ThumbsUp },
  { to: '/admin/categories', label: 'Ngành nghề', icon: Tags },
  { to: '/admin/cities', label: 'Địa điểm', icon: MapPin },
  { to: '/admin/feedback', label: 'Góp ý', icon: Lightbulb },
  { to: '/admin/users', label: 'Người dùng', icon: Users },
  { to: '/admin/deletion-requests', label: 'Tài khoản đã xóa', icon: UserX },
  { to: '/admin/support', label: 'Giải trình tài khoản bị khóa', icon: LifeBuoy, badge: 'adminSupport' },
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
        {/* Tin tìm việc của sinh viên đã bỏ (23/10/2026): đường dẫn cũ đưa về trang tìm việc */}
        <Route path="candidates/*" element={<Navigate to="/jobs" replace />} />
        <Route path="guide" element={<Navigate to="/guide/student" replace />} />
        <Route path="guide/student" element={<GuidePage audience="student" />} />
        <Route path="guide/employer" element={<GuidePage audience="employer" />} />
        <Route path="dieu-khoan-su-dung" element={<LegalPage doc="terms" />} />
        <Route path="chinh-sach-bao-mat" element={<LegalPage doc="privacy" />} />
        <Route path="*" element={<NotFound />} />
      </Route>

      <Route path="login" element={<LoginPage />} />
      <Route path="register" element={<RegisterPage />} />
      <Route path="forgot-password" element={<ForgotPasswordPage />} />
      <Route path="locked" element={<LockedPage />} />

      <Route path="student" element={<RequireRole role="student"><DashboardLayout items={STUDENT_NAV} /></RequireRole>}>
        <Route path="recommended" element={<RecommendedPage />} />
        <Route path="applications" element={<ApplicationsPage />} />
        <Route path="viewers" element={<ViewersPage />} />
        <Route path="saved" element={<SavedJobsPage />} />
        <Route path="reviews" element={<ReviewsPage />} />
        <Route path="posts/*" element={<Navigate to="/jobs" replace />} />
        <Route path="messages" element={<MessagesPage />} />
        <Route path="messages/:id" element={<MessagesPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="cv-builder" element={<CvBuilderPage />} />
        <Route path="support" element={<Navigate to="/jobs" replace />} />
        <Route path="password" element={<ChangePasswordPage />} />
        <Route path="delete-account" element={<DeleteAccountPage />} />
      </Route>

      <Route path="employer" element={<RequireRole role="employer"><EmployerLayout items={EMPLOYER_NAV} /></RequireRole>}>
        <Route index element={<EmployerDashboard />} />
        <Route path="jobs" element={<EmployerJobsPage />} />
        <Route path="stats" element={<EmployerStatsPage />} />
        {/* Trang lịch phỏng vấn đã bỏ (lời mời phỏng vấn gửi qua email, giống TopCV) */}
        <Route path="interviews" element={<Navigate to="/employer/jobs" replace />} />
        <Route path="payments" element={<EmployerPaymentsPage />} />
        <Route path="jobs/new" element={<JobFormPage />} />
        <Route path="jobs/:id/edit" element={<JobFormPage />} />
        <Route path="jobs/:id/applicants" element={<ApplicantsPage />} />
        <Route path="candidates" element={<CandidatesPage />} />
        <Route path="candidates/:id" element={<CandidateDetailPage />} />
        <Route path="profile" element={<CompanyProfilePage />} />
        <Route path="picks" element={<Navigate to="/employer" replace />} />
        <Route path="reviews" element={<ReviewsPage />} />
        <Route path="messages" element={<MessagesPage />} />
        <Route path="messages/:id" element={<MessagesPage />} />
        <Route path="support" element={<Navigate to="/employer" replace />} />
        <Route path="feedback" element={<FeedbackPage />} />
        <Route path="password" element={<ChangePasswordPage />} />
        <Route path="delete-account" element={<DeleteAccountPage />} />
      </Route>

      <Route path="admin" element={<RequireRole role="admin"><DashboardLayout items={ADMIN_NAV} /></RequireRole>}>
        <Route index element={<AdminDashboard />} />
        <Route path="stats" element={<AdminStatsPage />} />
        <Route path="payments" element={<AdminPaymentsPage />} />
        <Route path="jobs" element={<AdminJobsPage />} />
        <Route path="posts" element={<Navigate to="/admin" replace />} />
        <Route path="reports" element={<AdminReportsPage />} />
        <Route path="reviews" element={<AdminReviewsPage />} />
        <Route path="service-ratings" element={<AdminServiceRatingsPage />} />
        <Route path="categories" element={<AdminCategoriesPage />} />
        <Route path="cities" element={<AdminCitiesPage />} />
        <Route path="feedback" element={<AdminFeedbackPage />} />
        <Route path="users" element={<AdminUsersPage />} />
        <Route path="deletion-requests" element={<AdminDeletionRequestsPage />} />
        <Route path="support" element={<AdminSupportPage />} />
        <Route path="support/:id" element={<AdminSupportPage />} />
        <Route path="password" element={<ChangePasswordPage />} />
      </Route>
    </Routes>
    <AssistantWidget />
    </LockGate>
  )
}
