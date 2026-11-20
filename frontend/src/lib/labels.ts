import type { ApplicationStage, ApplicationStatus, CompanySize, EmploymentType, FeedbackKind, FeedbackStatus, JobStatus, JobTier, PaymentStatus, ReportStatus, Role, SalaryUnit, Shift, UserStatus } from '../types'

export type Tone = 'green' | 'amber' | 'red' | 'slate' | 'blue'

export const SHIFTS: Shift[] = ['morning', 'afternoon', 'evening', 'night']

export const SHIFT_LABEL: Record<Shift, string> = {
  morning: 'Sáng',
  afternoon: 'Chiều',
  evening: 'Tối',
  night: 'Đêm',
}

export const EMPLOYMENT_TYPES: EmploymentType[] = ['part_time', 'seasonal']

export const EMPLOYMENT_TYPE_LABEL: Record<EmploymentType, string> = {
  part_time: 'Bán thời gian',
  seasonal: 'Thời vụ',
}

export const JOB_TIERS: JobTier[] = ['standard', 'featured', 'urgent']

export const JOB_TIER: Record<JobTier, { label: string; short: string; description: string }> = {
  standard: { label: 'Tin thường', short: 'Thường', description: 'Hiển thị trong kết quả tìm việc cho tới hạn nộp hồ sơ.' },
  featured: { label: 'Tin nổi bật', short: 'Nổi bật', description: 'Gắn nhãn "Nổi bật" và xếp trên tin thường trong kết quả tìm việc.' },
  urgent: { label: 'Tin tuyển gấp', short: 'Tuyển gấp', description: 'Gắn nhãn "Tuyển gấp", xếp trên cùng và hiện ở mục "Việc làm tuyển gấp" của trang chủ.' },
}

export const SALARY_UNIT_LABEL: Record<SalaryUnit, string> = {
  hour: 'giờ',
  shift: 'ca',
  month: 'tháng',
}

export const JOB_STATUS: Record<JobStatus, { label: string; tone: Tone }> = {
  pending: { label: 'Chờ duyệt', tone: 'amber' },
  awaiting_payment: { label: 'Chờ thanh toán', tone: 'blue' },
  approved: { label: 'Đang tuyển', tone: 'green' },
  rejected: { label: 'Bị từ chối', tone: 'red' },
  closed: { label: 'Đã đóng', tone: 'slate' },
}

// Tin tìm việc của sinh viên dùng chung trạng thái với tin tuyển dụng, chỉ khác chữ "Đang tuyển"
export const POST_STATUS: Record<JobStatus, { label: string; tone: Tone }> = {
  ...JOB_STATUS,
  approved: { label: 'Đang hiển thị', tone: 'green' },
}

export const APPLICATION_STATUS: Record<ApplicationStatus, { label: string; tone: Tone }> = {
  pending: { label: 'Đang chờ duyệt', tone: 'amber' },
  accepted: { label: 'Được nhận', tone: 'green' },
  rejected: { label: 'Không phù hợp', tone: 'red' },
  cancelled: { label: 'Đã rút hồ sơ', tone: 'slate' },
}


/**
 * Trạng thái hồ sơ hiện cho sinh viên và cho nhà tuyển dụng, theo cách TopCV gọi:
 * nhà tuyển dụng gắn "đã xem xét", "đã phỏng vấn", rồi tuyển dụng hoặc từ chối.
 */
export function applicationLabel(
  app: { status: ApplicationStatus; stage: ApplicationStage | null; viewedAt?: string | null },
  viewer: 'student' | 'employer',
): { label: string; tone: Tone } {
  if (app.status === 'accepted') return { label: viewer === 'student' ? 'Được nhận' : 'Đã tuyển dụng', tone: 'green' }
  if (app.status === 'rejected') return { label: viewer === 'student' ? 'Chưa phù hợp' : 'Đã từ chối', tone: 'red' }
  if (app.status === 'cancelled') return { label: 'Đã rút hồ sơ', tone: 'slate' }
  if (app.stage === 'interviewed') return { label: 'Đã phỏng vấn', tone: 'blue' }
  if (app.stage === 'reviewed') return { label: viewer === 'student' ? 'Đã được xem xét' : 'Đã xem xét', tone: 'blue' }
  if (viewer === 'student') return app.viewedAt ? { label: 'Nhà tuyển dụng đã xem', tone: 'blue' } : { label: 'Đã ứng tuyển', tone: 'amber' }
  return { label: 'Chưa xem xét', tone: 'amber' }
}

export const FEEDBACK_STATUS: Record<FeedbackStatus, { label: string; tone: Tone }> = {
  pending: { label: 'Chờ xem xét', tone: 'amber' },
  accepted: { label: 'Đã tiếp nhận', tone: 'green' },
  declined: { label: 'Không tiếp nhận', tone: 'slate' },
}

export const FEEDBACK_KIND_LABEL: Record<FeedbackKind, string> = {
  category: 'Đề xuất ngành nghề mới',
  city: 'Đề xuất địa điểm mới',
  other: 'Góp ý khác',
}

export const PAYMENT_STATUS: Record<PaymentStatus, { label: string; tone: Tone }> = {
  pending: { label: 'Đang chờ', tone: 'blue' },
  paid: { label: 'Đã thanh toán', tone: 'green' },
  expired: { label: 'Hết hạn', tone: 'slate' },
  cancelled: { label: 'Đã hủy', tone: 'slate' },
}

export const REPORT_STATUS: Record<ReportStatus, { label: string; tone: Tone }> = {
  pending: { label: 'Chờ xem xét', tone: 'amber' },
  resolved: { label: 'Đã gỡ tin', tone: 'green' },
  dismissed: { label: 'Đã bỏ qua', tone: 'slate' },
}

export const USER_STATUS: Record<UserStatus, { label: string; tone: Tone }> = {
  active: { label: 'Hoạt động', tone: 'green' },
  unverified: { label: 'Chưa xác thực email', tone: 'amber' },
  locked: { label: 'Đã khóa', tone: 'red' },
}

export const ROLE_LABEL: Record<Role, string> = {
  student: 'Sinh viên',
  employer: 'Nhà tuyển dụng',
  admin: 'Quản trị viên',
}

// Trang quản lý của từng vai trò (có menu bên trái: hồ sơ, đổi mật khẩu, đăng xuất...), mở khi bấm vào tên trên thanh đầu trang
export const ACCOUNT_HOME: Record<Role, string> = {
  student: '/student/profile',
  employer: '/employer',
  admin: '/admin',
}

// Trang mở ra sau khi đăng nhập
export const ROLE_HOME: Record<Role, string> = {
  student: '/jobs',
  employer: '/employer',
  admin: '/admin',
}

export const COMPANY_SIZES: { value: CompanySize; label: string }[] = [
  { value: '1-9', label: '1-9 nhân viên' },
  { value: '10-49', label: '10-49 nhân viên' },
  { value: '50-199', label: '50-199 nhân viên' },
  { value: '200+', label: 'Trên 200 nhân viên' },
]
