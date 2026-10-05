// Kiểu dữ liệu khớp với dữ liệu backend trả về (xem backend/.../JobDtos, StudentDtos, EmployerDtos, AdminDtos)

export type Role = 'student' | 'employer' | 'admin'
export type Shift = 'morning' | 'afternoon' | 'evening' | 'night'
export type SalaryUnit = 'hour' | 'shift' | 'month'
// Hình thức làm việc: bán thời gian (làm lâu dài theo ca) hoặc thời vụ (làm ngắn hạn theo đợt)
export type EmploymentType = 'part_time' | 'seasonal'
// awaiting_payment: quản trị viên đã duyệt, chờ nhà tuyển dụng thanh toán phí đăng tin
export type JobStatus = 'pending' | 'awaiting_payment' | 'approved' | 'rejected' | 'closed'
// Loại tin: thường, nổi bật, tuyển gấp
export type JobTier = 'standard' | 'featured' | 'urgent'
export type PaymentStatus = 'pending' | 'paid' | 'cancelled' | 'expired'
export type ApplicationStatus = 'pending' | 'accepted' | 'rejected' | 'cancelled'
// Báo xấu tin tuyển dụng: chờ xem xét, đã xử lý (gỡ tin), đã bỏ qua
export type ReportStatus = 'pending' | 'resolved' | 'dismissed'
export type UserStatus = 'active' | 'locked' | 'unverified'

export interface CurrentUser {
  id?: number
  name: string
  email: string
  role: Role
  // Tài khoản bị khóa: vẫn đăng nhập được nhưng chỉ nhắn tin với quản trị viên
  locked?: boolean
  lockReason?: string | null
  // Bị khóa tin nhắn: không nhắn được cho quản trị viên (spam / quấy rối), chức năng khác vẫn dùng bình thường
  chatLocked?: boolean
  chatLockReason?: string | null
}

export interface Category {
  id: number
  name: string
}

export interface Company {
  id: number
  name: string
  industry: string | null
  size: string | null
  address: string | null
  city: string | null
  description: string | null
  contactName: string | null
  contactEmail: string | null
  phone: string | null
  website: string | null
  verified: boolean
  verificationStatus: 'pending' | 'verified' | 'rejected'
  rejectReason: string | null
}

export interface Job {
  id: number
  title: string
  companyId: number
  companyName: string
  companyVerified: boolean
  categoryId: number
  category: string
  city: string
  address: string
  latitude: number | null
  longitude: number | null
  // Khoảng cách (km) tới vị trí người tìm, chỉ có khi tìm việc gần
  distanceKm: number | null
  salaryMin: number
  salaryMax: number
  salaryUnit: SalaryUnit
  employmentType: EmploymentType
  shifts: Shift[]
  slots: number
  deadline: string
  postedAt: string
  status: JobStatus
  rejectReason: string | null
  tier: JobTier
  // Phí đăng tin của loại này (đồng)
  price: number
  // Tin dùng lượt miễn phí của tài khoản
  freePost: boolean
}

export interface JobDetail {
  job: Job
  description: string
  requirements: string[]
  benefits: string[]
  company: Company
  filled: boolean // đã nhận đủ số lượng cần tuyển
}

export interface MyApplication {
  id: number
  status: ApplicationStatus
  message: string | null
  feedback: string | null
  appliedAt: string
  // Tên file CV đã gửi kèm lúc ứng tuyển (null nếu không có)
  cvFileName: string | null
  job: Job
}

export interface StudentProfile {
  fullName: string
  email: string
  phone: string | null
  dateOfBirth: string | null
  school: string | null
  major: string | null
  studyYear: number | null
  city: string | null
  bio: string | null
  skills: string[]
  availability: { day: number; shift: Shift }[]
  cvFileName: string | null
  cvUploadedAt: string | null
}

// Bảng giá đăng tin; freePostAvailable: tài khoản còn lượt đăng tin thường miễn phí
export interface Pricing {
  tiers: { tier: JobTier; price: number }[]
  freePostAvailable: boolean
}

// Một giao dịch thanh toán phí đăng tin, kèm thông tin để hiện mã QR chuyển khoản
export interface PaymentInfo {
  id: number
  jobId: number
  jobTitle: string
  tier: JobTier
  amount: number
  status: PaymentStatus
  // Nội dung chuyển khoản
  description: string
  // Chuỗi mã VietQR, vẽ thành hình QR
  qrCode: string | null
  checkoutUrl: string | null
  accountName: string | null
  accountNumber: string | null
  expiresAt: string
  paidAt: string | null
}

export interface MyJob {
  job: Job
  applicants: number
  accepted: number
}

export interface Applicant {
  id: number
  status: ApplicationStatus
  message: string | null
  feedback: string | null
  appliedAt: string
  studentName: string
  email: string | null
  phone: string | null
  school: string | null
  major: string | null
  availability: Shift[]
  cvFileName: string | null
}

export interface EmployerDashboard {
  openJobs: number
  pendingJobs: number
  pendingApplications: number
  acceptedApplications: number
  recent: { id: number; studentName: string; jobId: number; jobTitle: string; appliedAt: string; status: ApplicationStatus }[]
  verificationStatus: 'pending' | 'verified' | 'rejected'
  rejectReason: string | null
}

export type CompanySize = '1-9' | '10-49' | '50-199' | '200+'

// Hồ sơ doanh nghiệp chủ tài khoản thấy (có mã số thuế, email đăng nhập)
export interface CompanyProfile {
  companyName: string
  accountEmail: string
  taxCode: string | null
  industry: string | null
  companySize: CompanySize | null
  contactName: string | null
  contactEmail: string | null
  phone: string | null
  website: string | null
  address: string | null
  city: string | null
  description: string | null
  verificationStatus: 'pending' | 'verified' | 'rejected'
  rejectReason: string | null
}

export interface AdminDashboard {
  students: number
  employers: number
  openJobs: number
  applications: number
  pendingJobs: Job[]
  pendingPosts: number // tin tìm việc của sinh viên chờ duyệt
  applicationsByCategory: { name: string; count: number }[]
  companiesToVerify: Company[]
  awaitingPaymentJobs: number
  // Số giao dịch đã thanh toán và tổng tiền thu được (đồng)
  paidPayments: number
  revenue: number
}

export interface UserRow {
  id: number
  name: string
  email: string
  role: Role
  status: UserStatus
  createdAt: string
  lockReason: string | null
  chatLocked: boolean
  chatLockReason: string | null
}

// Việc làm gợi ý cho sinh viên: điểm phù hợp (0–100) và lý do
export interface Recommendation {
  job: Job
  score: number
  reasons: string[]
}

export interface Recommendations {
  // Thông tin hồ sơ còn thiếu làm gợi ý kém chính xác
  missing: ('city' | 'major')[]
  items: Recommendation[]
}

// Tin tìm việc của sinh viên (không có email, SĐT, CV: nhà tuyển dụng lấy qua API riêng)
export interface TalentPost {
  id: number
  title: string
  description: string
  categoryId: number
  category: string
  city: string
  expectedSalary: number | null
  salaryUnit: SalaryUnit | null
  shifts: Shift[]
  hasCv: boolean
  postedAt: string
  status: JobStatus
  rejectReason: string | null
  studentName: string
  school: string | null
  major: string | null
  studyYear: number | null
  skills: string[]
  mine: boolean // người đang xem là chủ tin (chỉ có ở trang chi tiết)
}

export interface TalentContact {
  name: string
  email: string | null
  phone: string | null
}

// Nhắn tin giữa sinh viên và nhà tuyển dụng (nhìn từ phía người đang đăng nhập)
export interface Conversation {
  id: number
  partnerName: string
  partnerDetail: string | null
  partnerCompanyId: number | null // sinh viên xem: id nhà tuyển dụng để mở trang công ty
  topic: string
  lastMessage: string | null
  lastFromMe: boolean
  lastMessageAt: string | null
  unread: number
  createdAt: string
}

export interface ChatMessage {
  id: number
  mine: boolean
  content: string
  sentAt: string
}

// Ứng viên nhà tuyển dụng đã chốt từ tin tìm việc
export interface CandidatePick {
  id: number
  studentName: string
  school: string | null
  major: string | null
  postId: number | null
  postTitle: string | null
  postOpen: boolean
  pickedAt: string
  conversationId: number | null
}

// Liên hệ quản trị viên
export interface SupportMessage {
  id: number
  mine: boolean
  fromAdmin: boolean
  senderName: string | null // tên quản trị viên đã trả lời
  content: string
  sentAt: string
}

export interface SupportThread {
  id: number
  userId: number
  userName: string
  email: string
  role: Role
  locked: boolean
  lockReason: string | null
  chatLocked: boolean
  chatLockReason: string | null
  lastMessage: string | null
  lastFromAdmin: boolean
  lastMessageAt: string | null
  unread: number
  createdAt: string
}

// Thông báo (cái chuông)
export interface AppNotification {
  id: number
  type: string
  title: string
  body: string | null
  link: string | null // trang mở khi bấm vào
  read: boolean
  createdAt: string
}

/** Một báo xấu tin tuyển dụng, quản trị viên xem ở trang Báo xấu. reportsOnJob: số lượt báo xấu của tin đó. */
export interface JobReport {
  id: number
  status: ReportStatus
  reason: string
  adminNote: string | null
  createdAt: string
  handledAt: string | null
  job: Job
  reporterName: string
  reporterEmail: string | null
  reportsOnJob: number
}
