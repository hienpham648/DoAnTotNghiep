import type { ApplicationStage, ApplicationStatus, EmploymentType, FeedbackKind, FeedbackStatus, JobStatus, JobTier, PaymentStatus, ProfileKind, SalaryUnit, Shift } from './types'

export const SHIFT_LABEL: Record<Shift, string> = {
  morning: 'Sáng',
  afternoon: 'Chiều',
  evening: 'Tối',
  night: 'Đêm',
}

export const EMPLOYMENT_TYPE_LABEL: Record<EmploymentType, string> = {
  part_time: 'Bán thời gian',
  seasonal: 'Thời vụ',
}

export const SALARY_UNIT_LABEL: Record<SalaryUnit, string> = {
  hour: 'giờ',
  shift: 'ca',
  month: 'tháng',
}

export const TIER_LABEL: Partial<Record<JobTier, string>> = {
  urgent: 'Tuyển gấp',
  featured: 'Nổi bật',
}

export const SHIFTS: Shift[] = ['morning', 'afternoon', 'evening', 'night']

export type Tone = 'green' | 'amber' | 'red' | 'slate' | 'blue'

/** Trạng thái hồ sơ ứng tuyển như sinh viên thấy (giống web). */
export function applicationLabel(app: { status: ApplicationStatus; stage: ApplicationStage | null; viewedAt?: string | null; completedAt?: string | null }): { label: string; tone: Tone } {
  if (app.status === 'accepted' && app.completedAt) return { label: 'Đã hoàn thành', tone: 'blue' }
  if (app.status === 'accepted') return { label: 'Được nhận', tone: 'green' }
  if (app.status === 'rejected') return { label: 'Chưa phù hợp', tone: 'red' }
  if (app.status === 'cancelled') return { label: 'Đã rút hồ sơ', tone: 'slate' }
  if (app.stage === 'interviewed') return { label: 'Đã phỏng vấn', tone: 'blue' }
  if (app.stage === 'reviewed') return { label: 'Đã được xem xét', tone: 'blue' }
  return app.viewedAt ? { label: 'Nhà tuyển dụng đã xem', tone: 'blue' } : { label: 'Đã ứng tuyển', tone: 'amber' }
}

/** Trạng thái hồ sơ ứng tuyển như nhà tuyển dụng thấy. */
export function employerApplicationLabel(app: { status: ApplicationStatus; stage: ApplicationStage | null; completedAt?: string | null }): { label: string; tone: Tone } {
  if (app.status === 'accepted' && app.completedAt) return { label: 'Đã hoàn thành', tone: 'blue' }
  if (app.status === 'accepted') return { label: 'Đã tuyển dụng', tone: 'green' }
  if (app.status === 'rejected') return { label: 'Đã từ chối', tone: 'red' }
  if (app.status === 'cancelled') return { label: 'Đã rút hồ sơ', tone: 'slate' }
  if (app.stage === 'interviewed') return { label: 'Đã phỏng vấn', tone: 'blue' }
  if (app.stage === 'reviewed') return { label: 'Đã xem xét', tone: 'blue' }
  return { label: 'Chưa xem xét', tone: 'amber' }
}

export const JOB_STATUS: Record<JobStatus, { label: string; tone: Tone }> = {
  pending: { label: 'Chờ duyệt', tone: 'amber' },
  awaiting_payment: { label: 'Chờ thanh toán', tone: 'blue' },
  approved: { label: 'Đang tuyển', tone: 'green' },
  rejected: { label: 'Bị từ chối', tone: 'red' },
  closed: { label: 'Đã đóng', tone: 'slate' },
}

export const JOB_TIER: Record<JobTier, { label: string; description: string }> = {
  standard: { label: 'Tin thường', description: 'Hiển thị trong kết quả tìm việc cho tới hạn nộp hồ sơ.' },
  featured: { label: 'Tin nổi bật', description: 'Gắn nhãn "Nổi bật" và xếp trên tin thường trong kết quả tìm việc.' },
  urgent: { label: 'Tin tuyển gấp', description: 'Gắn nhãn "Tuyển gấp", xếp trên cùng và hiện ở mục "Việc làm tuyển gấp" của trang chủ.' },
}

export const PAYMENT_STATUS: Record<PaymentStatus, { label: string; tone: Tone }> = {
  pending: { label: 'Đang chờ', tone: 'blue' },
  paid: { label: 'Đã thanh toán', tone: 'green' },
  expired: { label: 'Hết hạn', tone: 'slate' },
  cancelled: { label: 'Đã hủy', tone: 'slate' },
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

export const COMPANY_SIZES = [
  { value: '1-9', label: '1-9 nhân viên' },
  { value: '10-49', label: '10-49 nhân viên' },
  { value: '50-199', label: '50-199 nhân viên' },
  { value: '200+', label: 'Trên 200 nhân viên' },
] as const

export const PROFILE_KIND_LABEL: Record<ProfileKind, string> = {
  student: 'Sinh viên',
  graduate: 'Đã tốt nghiệp',
  free: 'Tự do',
}

/** Dòng học vấn ngắn gọn theo loại tài khoản. */
export function educationLine(p: { profileKind: string | null; major: string | null; studyYear: number | null; school: string | null; graduationYear: number | null }) {
  if (p.profileKind === 'graduate') {
    return [p.major, p.school, p.graduationYear ? `tốt nghiệp ${p.graduationYear}` : 'đã tốt nghiệp'].filter(Boolean).join(' · ')
  }
  if (p.profileKind === 'free') return 'Tự do'
  return [p.major, p.studyYear ? `năm ${p.studyYear}` : null, p.school].filter(Boolean).join(' · ')
}
