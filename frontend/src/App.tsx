import { BarChart3, Bookmark, BriefcaseBusiness, Building2, Eye, FileCheck2, FilePen, Flag, KeyRound, LayoutDashboard, LifeBuoy, Lightbulb, MapPin, MessageCircle, Receipt, ShieldCheck, Star, Tags, Target, ThumbsUp, UserRound, UserSearch, UserX, Users } from 'lucide-react'
import { lazy, Suspense, type ReactNode } from 'react'
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import AssistantWidget from './components/AssistantWidget'
import { DashboardLayout, PublicLayout, RequireRole, type NavItem } from './components/Layouts'
import { EmptyState, Loading } from './components/ui'
import { useAuth } from './context/AuthContext'
import { ROLE_HOME } from './lib/labels'
import { session } from './lib/session'
import HomePage from './pages/public/HomePage'

// Mỗi trang tách thành một file riêng, chỉ tải khi người dùng mở trang đó, để lần mở web đầu tiên nhẹ hơn.
// Trang chủ tải ngay cùng gói chính vì là trang mở đầu tiên.
const ChangePasswordPage = lazy(() => import('./pages/account/ChangePasswordPage'))
const DeleteAccountPage = lazy(() => import('./pages/account/DeleteAccountPage'))
const AdminDeletionRequestsPage = lazy(() => import('./pages/admin/AdminDeletionRequestsPage'))
const ReviewsPage = lazy(() => import('./pages/account/ReviewsPage'))
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'))
const AdminCategoriesPage = lazy(() => import('./pages/admin/AdminCategoriesPage'))
const AdminCitiesPage = lazy(() => import('./pages/admin/AdminCitiesPage'))
const AdminFeedbackPage = lazy(() => import('./pages/admin/AdminFeedbackPage'))
const AdminJobsPage = lazy(() => import('./pages/admin/AdminJobsPage'))
const AdminPaymentsPage = lazy(() => import('./pages/admin/AdminPaymentsPage'))
const AdminServiceRatingsPage = lazy(() => import('./pages/admin/AdminServiceRatingsPage'))
const AdminSupportPage = lazy(() => import('./pages/admin/AdminSupportPage'))
const AdminReportsPage = lazy(() => import('./pages/admin/AdminReportsPage'))
const AdminReviewsPage = lazy(() => import('./pages/admin/AdminReviewsPage'))
const AdminStatsPage = lazy(() => import('./pages/admin/AdminStatsPage'))
const AdminUsersPage = lazy(() => import('./pages/admin/AdminUsersPage'))
const MessagesPage = lazy(() => import('./pages/chat/MessagesPage'))
const ForgotPasswordPage = lazy(() => import('./pages/auth/ForgotPasswordPage'))
const LoginPage = lazy(() => import('./pages/auth/LoginPage'))
const RegisterPage = lazy(() => import('./pages/auth/RegisterPage'))
const ApplicantsPage = lazy(() => import('./pages/employer/ApplicantsPage'))
const CandidateDetailPage = lazy(() => import('./pages/employer/CandidateDetailPage'))
const CandidatesPage = lazy(() => import('./pages/employer/CandidatesPage'))
const CompanyProfilePage = lazy(() => import('./pages/employer/CompanyProfilePage'))
const EmployerDashboard = lazy(() => import('./pages/employer/EmployerDashboard'))
const EmployerLayout = lazy(() => import('./pages/employer/EmployerLayout'))
const EmployerJobsPage = lazy(() => import('./pages/employer/EmployerJobsPage'))
const EmployerPaymentsPage = lazy(() => import('./pages/employer/EmployerPaymentsPage'))
const EmployerStatsPage = lazy(() => import('./pages/employer/EmployerStatsPage'))
const FeedbackPage = lazy(() => import('./pages/employer/FeedbackPage'))
const JobFormPage = lazy(() => import('./pages/employer/JobFormPage'))
const CompanyPage = lazy(() => import('./pages/public/CompanyPage'))
const GuidePage = lazy(() => import('./pages/public/GuidePage'))
const LegalPage = lazy(() => import('./pages/public/LegalPage'))
const DownloadAppPage = lazy(() => import('./pages/public/DownloadAppPage'))
const JobDetailPage = lazy(() => import('./pages/public/JobDetailPage'))
const JobListPage = lazy(() => import('./pages/public/JobListPage'))
const NearPage = lazy(() => import('./pages/public/NearPage'))
const ViewersPage = lazy(() => import('./pages/student/ViewersPage'))
const RecommendedPage = lazy(() => import('./pages/student/RecommendedPage'))
const CvBuilderPage = lazy(() => import('./pages/student/CvBuilderPage'))
const ApplicationsPage = lazy(() => import('./pages/student/ApplicationsPage'))
const ProfilePage = lazy(() => import('./pages/student/ProfilePage'))
const SavedJobsPage = lazy(() => import('./pages/student/SavedJobsPage'))
const LockedPage = lazy(() => import('./pages/support/LockedPage'))

const STUDENT_NAV: NavItem[] = [
  { to: '/student/recommended', label: 'Việc làm quanh bạn', icon: Target },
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
    <Suspense fallback={<Loading />}>
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<HomePage />} />
        <Route path="jobs" element={<JobListPage />} />
        <Route path="jobs/near" element={<NearPage />} />
        <Route path="jobs/:id" element={<JobDetailPage />} />
        <Route path="companies/:id" element={<CompanyPage />} />
        <Route path="guide" element={<Navigate to="/guide/student" replace />} />
        <Route path="guide/student" element={<GuidePage audience="student" />} />
        <Route path="guide/employer" element={<GuidePage audience="employer" />} />
        <Route path="terms-of-service" element={<LegalPage doc="terms" />} />
        <Route path="privacy-policy" element={<LegalPage doc="privacy" />} />
        <Route path="download-app" element={<DownloadAppPage />} />
        {/* Đường dẫn cũ (đã in trong tài liệu, đã gửi đi): tự chuyển sang đường dẫn mới */}
        <Route path="dieu-khoan-su-dung" element={<Navigate to="/terms-of-service" replace />} />
        <Route path="chinh-sach-bao-mat" element={<Navigate to="/privacy-policy" replace />} />
        <Route path="tai-app" element={<Navigate to="/download-app" replace />} />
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
    </Suspense>
    <AssistantWidget />
    </LockGate>
  )
}
