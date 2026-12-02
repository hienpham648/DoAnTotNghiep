// Kiểu dữ liệu dùng chung với web (sao chép từ frontend/src/types.ts, chỉ lấy phần app cần).

export type Role = 'student' | 'employer' | 'admin'
export type Shift = 'morning' | 'afternoon' | 'evening' | 'night'
export type SalaryUnit = 'hour' | 'shift' | 'month'
export type EmploymentType = 'part_time' | 'seasonal'
export type JobTier = 'standard' | 'featured' | 'urgent'
export type JobStatus = 'pending' | 'awaiting_payment' | 'approved' | 'rejected' | 'closed'
export type PaymentStatus = 'pending' | 'paid' | 'cancelled' | 'expired'
export type FeedbackKind = 'category' | 'city' | 'other'
export type FeedbackStatus = 'pending' | 'accepted' | 'declined'

export interface CurrentUser {
  id?: number
  name: string
  email: string
  role: Role
  locked?: boolean
  lockReason?: string | null
  chatLocked?: boolean
  chatLockReason?: string | null
}

export interface Company {
  id: number
  name: string
  industry: string | null
  size: string | null
  address: string | null
  city: string | null
  description: string | null
  contactName?: string | null
  contactEmail?: string | null
  phone?: string | null
  website?: string | null
  verified: boolean
}

export interface Job {
  id: number
  title: string
  companyId: number
  companyName: string
  companyVerified: boolean
  category: string
  categoryId?: number
  city: string
  address: string
  latitude: number | null
  longitude: number | null
  distanceKm: number | null
  salaryMin: number
  salaryMax: number
  salaryUnit: SalaryUnit
  employmentType: EmploymentType
  shifts: Shift[]
  slots: number
  deadline: string
  postedAt: string
  tier: JobTier
  cvRequired: boolean
  weeklyMin: number | null
  weeklyMax: number | null
  // Chỉ có khi nhà tuyển dụng xem tin của mình
  status?: JobStatus
  rejectReason?: string | null
  price?: number
  freePost?: boolean
  hoursPerShift?: number | null
  daysMin?: number | null
  daysMax?: number | null
}

/** Một trang kết quả tìm việc. page bắt đầu từ 1. */
export interface JobPage {
  items: Job[]
  total: number
  page: number
  size: number
  totalPages: number
}

export interface JobDetail {
  job: Job
  description: string
  requirements: string[]
  benefits: string[]
  company: Company
  filled: boolean
  imageCount: number
  targetMajors: string[]
}

export type ApplicationStatus = 'pending' | 'accepted' | 'rejected' | 'cancelled'
export type ApplicationStage = 'reviewed' | 'interviewed'
export type ProfileKind = 'student' | 'graduate' | 'free'

export interface EmployerContact {
  contactName: string | null
  phone: string | null
  email: string | null
  address: string | null
}

export interface MyApplication {
  id: number
  status: ApplicationStatus
  message: string | null
  feedback: string | null
  appliedAt: string
  cvFileName: string | null
  job: Job
  viewedAt: string | null
  stage: ApplicationStage | null
  interviewInvitedAt: string | null
  contact: EmployerContact | null
  cancelledAt: string | null
  cancelReason: string | null
  withdrawable: boolean
  // Lúc công việc hoàn thành (hai bên xác nhận làm xong); null là chưa xong
  completedAt: string | null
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
  searchable: boolean
  schoolVerified: boolean
  profileKind: ProfileKind | null
  graduationYear: number | null
}

export interface Recommendation {
  job: Job
  score: number
  reasons: string[]
}

export interface JobPrefs {
  shifts: Shift[]
}

export interface RecommendationResult {
  missing: ('city' | 'major' | 'shifts')[]
  cold: boolean
  ai: boolean
  prefs: JobPrefs
  items: Recommendation[]
}

export interface Conversation {
  id: number
  partnerId: number
  partnerName: string
  partnerDetail: string | null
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

export interface AppNotification {
  id: number
  type: string
  title: string
  body: string | null
  link: string | null
  read: boolean
  createdAt: string
}

/** Các phần giấy tờ nhà tuyển dụng xin xem được (CV đã gửi kèm hồ sơ ứng tuyển). */
export type DossierSharePart = 'resume' | 'degrees' | 'id' | 'health'

/** Quyền xem giấy tờ giữa một sinh viên và một nhà tuyển dụng. available: chỉ có khi người hỏi là sinh viên. */
export interface ShareView {
  status: 'none' | 'requested' | 'granted' | 'declined' | 'revoked' | 'expired'
  requested: DossierSharePart[]
  granted: DossierSharePart[]
  available: DossierSharePart[]
  expiresAt: string | null
  viewedAt: string | null
  canRequest: boolean
}

export type SharedDoc = Pick<DossierDoc, 'id' | 'kind' | 'title' | 'issuer' | 'issuedYear' | 'fileName' | 'contentType'>

/** Những gì nhà tuyển dụng được xem; ô không được cho phép thì null. */
export interface SharedDossier {
  studentName: string
  parts: DossierSharePart[]
  info: DossierInfo & { dateOfBirth: string | null; phone: string | null; email: string | null }
  documents: SharedDoc[]
  expiresAt: string
}

// Hồ sơ giấy tờ (của chính chủ)
export type DossierKind = 'degree' | 'id_front' | 'id_back' | 'health'

export interface DossierInfo {
  gender: 'male' | 'female' | null
  ethnicity: string | null
  hometown: string | null
  currentAddress: string | null
  permanentAddress: string | null
  idNumber: string | null
  emergencyName: string | null
  emergencyPhone: string | null
  healthExamDate: string | null
}

export interface DossierDoc {
  id: number
  kind: DossierKind
  title: string | null
  issuer: string | null
  issuedYear: number | null
  fileName: string
  contentType: string
  sizeBytes: number
  createdAt: string
}

export interface Dossier {
  info: DossierInfo
  documents: DossierDoc[]
  hasCv: boolean
}

export type DossierPart = 'resume' | 'cv' | 'degrees' | 'id' | 'health'
export type DossierFormat = 'pdf' | 'zip' | 'docx'

/** Độ phù hợp của sinh viên với một tin (trang chi tiết tin): điểm, điểm cộng, điều còn thiếu. */
export interface JobMatch {
  jobId: number
  score: number
  ai: boolean
  reasons: string[]
  gaps: string[]
}

export interface Category {
  id: number
  name: string
  openJobs: number
}

export interface Review {
  id: number
  direction: 'to_student' | 'to_employer'
  rating: number
  criterion1: number | null
  criterion2: number | null
  comment: string | null
  createdAt: string
  authorId: number | null
  authorName: string | null
  subjectId: number
  subjectName: string
  context: string
  reply: string | null
  repliedAt: string | null
  published: boolean
  publishAt: string | null
  hidden: boolean
  hiddenReason: string | null
  reportState?: 'pending' | 'removed' | 'kept' | null
  reportNote?: string | null
  reportImages?: number
}

export interface ReviewSummary {
  average: number | null
  count: number
  criterion1: number | null
  criterion2: number | null
  items: Review[]
}

/** Một lần làm việc chờ mình đánh giá: cả hai bên bấm "Đã làm xong" rồi có 7 ngày để đánh giá nhau. */
export interface ReviewEngagement {
  kind: 'application'
  id: number
  partnerId: number
  partnerName: string
  context: string
  since: string
  ready: boolean
  confirmed: boolean
  partnerConfirmed: boolean
  doneAt: string | null
  deadline: string | null
  partnerReviewed: boolean
}

export interface ReviewBoard {
  received: ReviewSummary
  pending: ReviewEngagement[]
  given: Review[]
}

export interface ProfileViewer {
  companyId: number
  companyName: string
  jobId: number | null
  jobTitle: string | null
  viewedAt: string
  source: 'application' | 'search'
}

export interface JobInvite {
  companyId: number
  companyName: string
  jobId: number
  jobTitle: string
  invitedAt: string
  applied: boolean
  open: boolean
}

// Tạo CV trực tuyến
export type CvTemplate = 'classic' | 'modern' | 'photo'

export interface CvItem {
  title: string | null
  subtitle: string | null
  time: string | null
  description: string | null
}

export interface CvContent {
  template: CvTemplate
  fullName: string | null
  position: string | null
  phone: string | null
  email: string | null
  address: string | null
  dateOfBirth: string | null
  objective: string | null
  education: CvItem[]
  experience: CvItem[]
  activities: CvItem[]
  certificates: CvItem[]
  skills: string[]
}

export interface CvDraft {
  content: CvContent
  savedAt: string | null
}

// Đánh giá dịch vụ của hệ thống
export type ServiceKey = 'job_fee' | 'candidate_pass' | 'assistant' | 'recommendation'

export interface MyServiceRating {
  service: ServiceKey
  refKey: string
  rating: number
}

export interface DeletionStatus {
  blockers: string[]
}

// Tài khoản bị khóa chỉ nhắn được với quản trị viên
export interface SupportMessage {
  id: number
  mine: boolean
  content: string
  sentAt: string
}

// ---------------------------------------------------------------------
// Nhà tuyển dụng

export interface EmployerDashboard {
  openJobs: number
  pendingJobs: number
  pendingApplications: number
  acceptedApplications: number
  recent: {
    id: number; studentId: number; studentName: string; school: string | null; major: string | null
    jobId: number; jobTitle: string; appliedAt: string
    status: ApplicationStatus; stage: ApplicationStage | null; viewedAt: string | null
  }[]
  verificationStatus: 'pending' | 'verified' | 'rejected'
  rejectReason: string | null
}

export interface EmployerStats {
  totals: { openJobs: number; views: number; applications: number; pending: number; accepted: number }
  days: number
  daily: { date: string; applications: number }[]
  jobs: {
    id: number; title: string; status: JobStatus; tier: JobTier; deadline: string; postedAt: string
    slots: number; views: number; applications: number; pending: number; accepted: number; rejected: number
  }[]
}

export interface MyJob {
  job: Job
  applicants: number
  accepted: number
}

export interface JobEdit {
  job: Job
  description: string
  requirements: string | null
  benefits: string | null
  feeLocked: boolean
  accepted: number
  imageSizes: number[]
  targetMajors: string | null
}

export interface JobCreateBody {
  title: string
  categoryId: number
  city: string
  address: string
  salaryMin: number
  salaryMax: number
  salaryUnit: SalaryUnit
  employmentType: EmploymentType
  tier: JobTier
  cvRequired: boolean
  shifts: Shift[]
  slots: number
  deadline: string
  description: string
  requirements: string
  benefits: string
  latitude: number | null
  longitude: number | null
  targetMajors: string | null
  hoursPerShift: number | null
  daysMin: number
  daysMax: number
}

export interface FeeRules {
  maxDays: number
  freePostMaxDays: number
  imagePrice: number
  imageUnitBytes: number
  maxImages: number
  maxImageBytes: number
  minFee: number
}

export interface Pricing {
  tiers: { tier: JobTier; perDay: number }[]
  freePostAvailable: boolean
  rules: FeeRules
}

export type PaymentKind = 'job_fee' | 'candidate_pass'

export interface PaymentInfo {
  id: number
  kind: PaymentKind
  jobId: number | null
  jobTitle: string
  tier: JobTier | null
  amount: number
  status: PaymentStatus
  description: string
  qrCode: string | null
  checkoutUrl: string | null
  accountName: string | null
  accountNumber: string | null
  expiresAt: string
  paidAt: string | null
}

export interface PaymentRow {
  id: number
  kind: PaymentKind
  jobId: number | null
  jobTitle: string
  companyId: number
  companyName: string
  tier: JobTier | null
  amount: number
  status: PaymentStatus
  description: string
  orderCode: number
  createdAt: string
  paidAt: string | null
  expiresAt: string
}

export interface Applicant {
  id: number
  schoolVerified: boolean
  profileKind: ProfileKind | null
  graduationYear: number | null
  status: ApplicationStatus
  message: string | null
  feedback: string | null
  appliedAt: string
  studentName: string
  email: string | null
  phone: string | null
  school: string | null
  major: string | null
  studyYear: number | null
  city: string | null
  dateOfBirth: string | null
  bio: string | null
  skills: string[]
  availability: Shift[]
  cvFileName: string | null
  studentId: number
  rating: number | null
  reviewCount: number
  stage: ApplicationStage | null
  interviewInvitedAt: string | null
  completedAt?: string | null
}

export interface CandidateCard {
  studentId: number
  schoolVerified: boolean
  profileKind: ProfileKind | null
  graduationYear: number | null
  fullName: string
  school: string | null
  major: string | null
  studyYear: number | null
  city: string | null
  skills: string[]
  shifts: Shift[]
  hasCv: boolean
  rating: number | null
  reviewCount: number
  score: number | null
  reasons: string[]
  applied: boolean
  viewedAt: string | null
}

export interface CandidateSearch {
  items: CandidateCard[]
  total: number
  ai: boolean
  viewsLeft: number
  passUntil: string | null
}

export interface CandidateDetail {
  studentId: number
  schoolVerified: boolean
  profileKind: ProfileKind | null
  graduationYear: number | null
  fullName: string
  email: string | null
  phone: string | null
  school: string | null
  major: string | null
  studyYear: number | null
  city: string | null
  dateOfBirth: string | null
  bio: string | null
  skills: string[]
  shifts: Shift[]
  cvFileName: string | null
  rating: number | null
  reviewCount: number
  invites: { jobId: number; jobTitle: string; invitedAt: string }[]
  appliedJobIds: number[]
  viewsLeft: number
  passUntil: string | null
}

export type CompanySize = '1-9' | '10-49' | '50-199' | '200+'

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

export interface Feedback {
  id: number
  kind: FeedbackKind
  suggestedName: string | null
  content: string
  status: FeedbackStatus
  adminNote: string | null
  createdAt: string
  handledAt: string | null
  companyId: number
  companyName: string
}

// ---------------------------------------------------------------- Quản trị viên (dùng chung API với trang web)

export type UserStatus = 'active' | 'locked' | 'unverified'
export type ReportStatus = 'pending' | 'resolved' | 'dismissed'
export type AdminPaymentStatus = 'pending' | 'paid' | 'cancelled' | 'expired'

export interface AdminDashboard {
  students: number
  employers: number
  openJobs: number
  applications: number
  pendingJobs: Job[]
  applicationsByCategory: { name: string; count: number }[]
  // Kèm mã số thuế (hoặc CCCD) và email đăng nhập, chỉ quản trị viên nhận được
  companiesToVerify: { company: Company; taxCode: string | null; loginEmail: string | null }[]
  awaitingPaymentJobs: number
  // Null khi dịch vụ thanh toán tạm ngừng
  paidPayments: number | null
  revenue: number | null
  passRevenue: number | null
}

export interface AdminUserRow {
  id: number
  name: string
  email: string
  role: Role
  status: UserStatus
  createdAt: string
  lockReason: string | null
  chatLocked: boolean
  chatLockReason: string | null
  deleted: boolean
}

export interface AdminReviewJob {
  job: Job
  description: string
  requirements: string | null
  benefits: string | null
  edited: boolean
  changes: { field: string; before: string | null; after: string | null }[]
  imageCount: number
  targetMajors: string | null
}

export interface AdminJobReport {
  id: number
  status: ReportStatus
  reason: string
  adminNote: string | null
  createdAt: string
  handledAt: string | null
  // Máy chủ chỉ trả tóm tắt của tin (không có mức lương, địa điểm)
  job: { id: number; title: string; companyId: number; companyName: string; status: JobStatus; rejectReason: string | null }
  reporterName: string
  reporterEmail: string | null
  reportsOnJob: number
  images: number
}

export interface AdminPaymentRow {
  id: number
  kind: string
  jobId: number | null
  jobTitle: string
  companyId: number
  companyName: string
  tier: JobTier | null
  amount: number
  status: AdminPaymentStatus
  description: string
  orderCode: number
  createdAt: string
  paidAt: string | null
  expiresAt: string
}

export interface AdminPaymentList {
  items: AdminPaymentRow[]
  revenue: number
  paidCount: number
  totalCount: number
  passRevenue: number
  passCount: number
}

/** Đánh giá nhìn từ phía quản trị viên (kèm báo cáo của người bị đánh giá). */
export interface AdminReview {
  id: number
  direction: 'to_student' | 'to_employer'
  rating: number
  comment: string | null
  createdAt: string
  authorId: number | null
  authorName: string | null
  subjectId: number
  subjectName: string
  context: string
  hidden: boolean
  hiddenReason: string | null
  reportState: 'pending' | 'removed' | 'kept' | null
  reportReason: string | null
  reportNote: string | null
  reportedAt: string | null
  reportImages: number
  evidenceImages: number
}

export interface AdminCategoryRow { id: number; name: string; jobs: number }
export interface AdminCityRow { id: number; name: string; jobs: number; profiles: number }

/** Góp ý của nhà tuyển dụng nhìn từ phía quản trị viên. */
export interface AdminFeedback {
  id: number
  kind: FeedbackKind
  suggestedName: string | null
  content: string
  status: FeedbackStatus
  adminNote: string | null
  createdAt: string
  handledAt: string | null
  companyId: number
  companyName: string
}

export interface AdminSupportThread {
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

export interface AdminSupportMessage { id: number; mine: boolean; content: string; sentAt: string }

export interface AdminServiceRatingRow {
  id: number
  service: ServiceKey
  serviceLabel: string
  refKey: string
  rating: number
  comment: string | null
  createdAt: string
  userRole: 'student' | 'employer'
  userId: number
  userName: string
}

export interface AdminServiceRatingOverview {
  summary: { service: ServiceKey; label: string; count: number; average: number | null; low: number }[]
  items: AdminServiceRatingRow[]
}

export interface AdminDeletionRow {
  id: number
  userId: number
  role: 'student' | 'employer' | null
  name: string | null
  email: string | null
  reason: string
  status: 'pending' | 'approved' | 'rejected' | 'cancelled' | 'done'
  adminNote: string | null
  createdAt: string
  decidedAt: string | null
  blockers: string[]
}

export interface AdminStatsTotals { jobs: number; applications: number; students: number; employers: number; payments: number; revenue: number; passRevenue: number }
export interface AdminStats {
  from: string
  to: string
  bucket: 'day' | 'month'
  points: (AdminStatsTotals & { date: string })[]
  totals: AdminStatsTotals
  previous: AdminStatsTotals
  byCategory: { name: string; jobs: number; applications: number }[]
  jobsByCity: { name: string; count: number }[]
  jobsByStatus: { name: string; count: number }[]
  jobsByTier: { name: string; count: number }[]
  applicationsByStatus: { name: string; count: number }[]
  topCompanies: { id: number; name: string; jobs: number; applications: number; accepted: number }[]
}
