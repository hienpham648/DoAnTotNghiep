// Kiểu dữ liệu khớp với dữ liệu backend trả về (xem các file *Dtos.java trong backend/)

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
// Góp ý của nhà tuyển dụng: đề xuất ngành nghề mới hoặc góp ý khác; chờ xem, đã tiếp nhận, không tiếp nhận
export type FeedbackKind = 'category' | 'city' | 'other'
export type FeedbackStatus = 'pending' | 'accepted' | 'declined'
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
  /** Số tin đang hiển thị và còn hạn của ngành này */
  openJobs: number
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
  // Tin yêu cầu ứng viên có file CV; false là việc không cần CV
  cvRequired: boolean
  // Số giờ mỗi ca, số buổi mỗi tuần (từ, đến); tin cũ để trống
  hoursPerShift: number | null
  daysMin: number | null
  daysMax: number | null
  // Ước tính thu nhập mỗi tuần (đồng), null khi trả lương theo tháng hoặc thiếu số liệu
  weeklyMin: number | null
  weeklyMax: number | null
}

/** Một trang kết quả tìm việc. total: tổng số tin khớp trên mọi trang; page bắt đầu từ 1. */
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
  filled: boolean // đã nhận đủ số lượng cần tuyển
  imageCount: number
  targetMajors: string[]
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
  // Lúc nhà tuyển dụng xem hồ sơ lần đầu (null là chưa xem)
  viewedAt: string | null
  // Trạng thái nhà tuyển dụng gắn khi hồ sơ còn chờ: reviewed (đã xem xét), interviewed (đã phỏng vấn)
  stage: ApplicationStage | null
  // Lần gần nhất nhà tuyển dụng gửi email mời phỏng vấn
  interviewInvitedAt: string | null
  // Cách liên hệ nhà tuyển dụng, chỉ có khi đã được nhận
  contact: EmployerContact | null
  // Lúc rút hồ sơ và lý do (chỉ có khi đã rút)
  cancelledAt: string | null
  cancelReason: string | null
  // Còn rút được: đơn đang chờ và chưa từng rút hồ sơ khỏi tin này
  withdrawable: boolean
  // Lúc công việc hoàn thành (hai bên xác nhận làm xong, hoặc bên kia quá hạn tự xác nhận); null là chưa xong
  completedAt: string | null
}

/** Trạng thái nhà tuyển dụng gắn cho hồ sơ đang chờ (giống TopCV). Đã tuyển dụng / đã từ chối nằm ở status. */
export type ApplicationStage = 'reviewed' | 'interviewed'

export interface EmployerContact {
  contactName: string | null
  phone: string | null
  email: string | null
  address: string | null
}

/** Một lần nhà tuyển dụng xem hồ sơ (trang "Nhà tuyển dụng xem hồ sơ" của sinh viên). */
/** Một việc được gợi ý: điểm phù hợp 0–100 và các lý do chính. */
export interface Recommendation {
  job: Job
  score: number
  reasons: string[]
}

/** Tùy chỉnh gợi ý của sinh viên: ca muốn làm. */
export interface JobPrefs {
  shifts: Shift[]
}

/**
 * Danh sách việc làm phù hợp. missing: thông tin còn thiếu làm gợi ý kém chính xác (city, major, shifts);
 * cold: chưa biết gì về sinh viên nên đang gợi ý tin được xem nhiều;
 * ai: phần "hợp hồ sơ" được AI (Gemini) so theo nghĩa, false là đang so bằng bảng từ khóa.
 */
export interface RecommendationResult {
  missing: ('city' | 'major' | 'shifts')[]
  cold: boolean
  ai: boolean
  prefs: JobPrefs
  items: Recommendation[]
}

/** Độ phù hợp với một tin (trang chi tiết tin): điểm, điểm cộng, điều còn thiếu. */
export interface JobMatch {
  jobId: number
  score: number
  ai: boolean
  reasons: string[]
  gaps: string[]
}

/** Số liệu đo chất lượng gợi ý (quản trị viên). */
export interface RecommendationMetrics {
  shown: number
  clicked: number
  applied: number
  students: number
}

/** source: application = xem hồ sơ ứng tuyển tin jobId; search = xem qua mục Tìm ứng viên (không có jobId) */
export interface ProfileViewer {
  companyId: number
  companyName: string
  jobId: number | null
  jobTitle: string | null
  viewedAt: string
  source: 'application' | 'search'
}

/** Lời mời ứng tuyển nhà tuyển dụng gửi qua mục Tìm ứng viên. open: tin còn nhận hồ sơ */
export interface JobInvite {
  companyId: number
  companyName: string
  jobId: number
  jobTitle: string
  invitedAt: string
  applied: boolean
  open: boolean
}

/** Một sinh viên trong mục Tìm ứng viên. score: mức phù hợp với tin đang chọn (null khi không chọn tin) */
export type ProfileKind = 'student' | 'graduate' | 'free'

export interface CandidateCard {
  studentId: number
  schoolVerified: boolean
  // student (email trường), graduate (đã tốt nghiệp), free (tự do); null khi chưa chọn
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
  // Hạn của gói mở khóa xem không giới hạn (null là không có gói còn hạn)
  passUntil: string | null
}

export interface CandidateDetail {
  studentId: number
  schoolVerified: boolean
  // student (email trường), graduate (đã tốt nghiệp), free (tự do); null khi chưa chọn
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

/** Một dòng trong các mục nhiều dòng của CV (học vấn, kinh nghiệm, hoạt động, chứng chỉ). */
export interface CvItem {
  title: string | null
  subtitle: string | null
  time: string | null
  description: string | null
}

/** Mẫu CV: cổ điển, hiện đại (cột màu bên trái), có ảnh đại diện. */
export type CvTemplate = 'classic' | 'modern' | 'photo'

/** Nội dung CV soạn trên web (Tạo CV trực tuyến). Mục để trống thì không hiện trên CV. */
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

/** Bản nháp CV; savedAt null là chưa lưu lần nào (đang điền sẵn từ hồ sơ). */
export interface CvDraft {
  content: CvContent
  savedAt: string | null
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
  // Cho phép nhà tuyển dụng tìm thấy hồ sơ ở mục Tìm ứng viên
  searchable: boolean
  // Đăng ký bằng email trường (.edu.vn): được gắn huy hiệu Sinh viên
  schoolVerified: boolean
  // student (email trường), graduate (đã tốt nghiệp), free (tự do); null khi chưa chọn
  profileKind: ProfileKind | null
  graduationYear: number | null
}

// Bảng giá đăng tin; freePostAvailable: tài khoản còn lượt đăng tin thường miễn phí
export interface Pricing {
  // perDay: đơn giá mỗi ngày tin hiển thị (đồng)
  tiers: { tier: JobTier; perDay: number }[]
  freePostAvailable: boolean
  rules: FeeRules
}

/**
 * Quy tắc tính phí: phí = đơn giá mỗi ngày × số ngày hiển thị + phí ảnh.
 * imagePrice: giá cho mỗi imageUnitBytes (100 KB) của ảnh, làm tròn lên theo từng ảnh (ảnh dưới 100 KB tính 1 đơn vị).
 * Không đăng ảnh thì không tính.
 */
export interface FeeRules {
  maxDays: number
  freePostMaxDays: number
  imagePrice: number
  imageUnitBytes: number
  maxImages: number
  maxImageBytes: number
  minFee: number
}

// Một giao dịch thanh toán phí đăng tin, kèm thông tin để hiện mã QR chuyển khoản
/** job_fee: phí đăng tin; candidate_pass: mở khóa xem hồ sơ ứng viên 24 giờ (không gắn với tin, không có loại tin) */
export type PaymentKind = 'job_fee' | 'candidate_pass'

export interface PaymentInfo {
  id: number
  kind: PaymentKind
  jobId: number | null
  jobTitle: string
  tier: JobTier | null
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
  schoolVerified: boolean
  // student (email trường), graduate (đã tốt nghiệp), free (tự do); null khi chưa chọn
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
  dateOfBirth: string | null // yyyy-mm-dd
  bio: string | null
  skills: string[]
  availability: Shift[]
  cvFileName: string | null // CV gửi kèm lúc nộp; null = không có CV
  studentId: number
  // Điểm trung bình các nhà tuyển dụng đã đánh giá sinh viên này (null khi chưa có) và số lượt
  rating: number | null
  reviewCount: number
  stage: ApplicationStage | null
  interviewInvitedAt: string | null
  // Lúc công việc hoàn thành; null là chưa xong
  completedAt: string | null
}

export interface EmployerDashboard {
  openJobs: number
  pendingJobs: number
  pendingApplications: number
  acceptedApplications: number
  // Hồ sơ mới nhận, kèm trường, ngành của sinh viên
  recent: {
    id: number; studentId: number; studentName: string; school: string | null; major: string | null
    jobId: number; jobTitle: string; appliedAt: string
    status: ApplicationStatus; stage: ApplicationStage | null; viewedAt: string | null
  }[]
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
  applicationsByCategory: { name: string; count: number }[]
  // Kèm mã số thuế (hoặc CCCD) và email đăng nhập, chỉ quản trị viên nhận được
  companiesToVerify: { company: Company; taxCode: string | null; loginEmail: string | null }[]
  awaitingPaymentJobs: number
  // Số giao dịch đã thanh toán và tổng tiền thu được (đồng); null khi dịch vụ thanh toán tạm ngừng
  paidPayments: number | null
  revenue: number | null
  // Phần doanh thu từ gói mở khóa xem hồ sơ, còn lại là phí đăng tin
  passRevenue: number | null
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
  deleted: boolean // đã tự xóa tài khoản: email là email trước khi xóa (rỗng nếu không còn lưu)
}

// Nhắn tin giữa sinh viên và nhà tuyển dụng (nhìn từ phía người đang đăng nhập)
export interface Conversation {
  id: number
  partnerId: number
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

// Giải trình của tài khoản bị khóa (chỉ tài khoản đang bị khóa mới nhắn được cho quản trị viên)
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
  // Số ảnh minh chứng sinh viên gửi kèm
  images: number
}

/** Một góp ý của nhà tuyển dụng gửi quản trị viên. suggestedName: tên ngành nghề / địa điểm đề xuất. */
export interface Feedback {
  id: number
  kind: FeedbackKind
  suggestedName: string | null
  content: string
  status: FeedbackStatus
  // Phản hồi của quản trị viên
  adminNote: string | null
  createdAt: string
  handledAt: string | null
  companyId: number
  companyName: string
}

/** Một ngành nghề trong trang quản lý danh mục, kèm số tin đang dùng (có tin dùng thì không xóa được). */
export interface CategoryRow {
  id: number
  name: string
  jobs: number
}

/** Một thành phố trong trang quản lý địa điểm. profiles: số hồ sơ sinh viên và doanh nghiệp đang chọn. */
export interface CityRow {
  id: number
  name: string
  jobs: number
  profiles: number
}

/**
 * Một đánh giá sau khi làm việc. to_student: nhà tuyển dụng đánh giá sinh viên (chiều duy nhất đang dùng).
 * to_employer chỉ còn trong dữ liệu cũ, backend không trả về nữa.
 * context: việc mà đánh giá nói tới (tên tin tuyển dụng).
 */
export interface Review {
  id: number
  direction: 'to_student' | 'to_employer'
  rating: number
  // Hai tiêu chí chấm riêng (null với đánh giá cũ). to_student: đúng giờ, thái độ;
  // to_employer: trả lương đúng hẹn, công việc đúng mô tả
  criterion1: number | null
  criterion2: number | null
  comment: string | null
  createdAt: string
  authorId: number | null
  authorName: string | null
  subjectId: number
  subjectName: string
  context: string
  // Phản hồi công khai của người bị đánh giá
  reply: string | null
  repliedAt: string | null
  // Đã công bố: cả hai bên cùng đánh giá xong, hoặc hết hạn đánh giá. Chưa công bố thì publishAt là lúc sẽ tự hiện
  published: boolean
  publishAt: string | null
  // Đã bị quản trị viên gỡ
  hidden: boolean
  hiddenReason: string | null
  // Báo cáo của người bị đánh giá (chỉ người bị đánh giá và quản trị viên nhận được):
  // pending = chờ quản trị viên xem, removed = đã gỡ đánh giá, kept = quản trị viên giữ lại
  reportState: 'pending' | 'removed' | 'kept' | null
  reportReason: string | null
  reportNote: string | null
  reportedAt: string | null
  /** Số ảnh minh chứng kèm báo cáo */
  reportImages: number
  // Số ảnh minh chứng nhà tuyển dụng gửi kèm khi chấm từ 2 sao trở xuống
  // (chỉ người viết, người bị đánh giá và quản trị viên thấy; người khác luôn là 0)
  evidenceImages: number
}

/** Điểm và các đánh giá đang hiển thị về một người. Các điểm là null khi chưa có đánh giá. */
export interface ReviewSummary {
  average: number | null
  count: number
  criterion1: number | null
  criterion2: number | null
  items: Review[]
}

/**
 * Một lần làm việc chưa được mình đánh giá: một đơn ứng tuyển đã được nhận (application).
 * Hai bên cùng bấm "Đã làm xong" (một bên bấm thì bên kia có 7 ngày, quá hạn tự tính) rồi có 7 ngày để đánh giá.
 */
export interface ReviewEngagement {
  kind: 'application'
  id: number
  partnerId: number
  partnerName: string
  context: string
  since: string
  // Đánh giá được ngay (đã làm xong, còn hạn)
  ready: boolean
  // Mình đã bấm "Đã làm xong"
  confirmed: boolean
  // Bên kia đã bấm "Đã làm xong"
  partnerConfirmed: boolean
  // Lúc làm xong; mới một bên bấm thì là lúc bên kia hết hạn bấm theo; chưa ai bấm thì null
  doneAt: string | null
  // Hạn cuối để đánh giá (null khi chưa ai bấm)
  deadline: string | null
  // Bên kia đã đánh giá (chưa cho xem nội dung)
  partnerReviewed: boolean
}

/** Trang "Đánh giá": đánh giá nhận được, các lần làm việc chờ đánh giá, đánh giá đã viết. */
export interface ReviewBoard {
  received: ReviewSummary
  pending: ReviewEngagement[]
  given: Review[]
}

/** Tổng số liệu trong một kỳ thống kê. */
export interface StatsTotals {
  jobs: number
  applications: number
  students: number
  employers: number
  payments: number
  revenue: number
  passRevenue: number
}

/**
 * Thống kê hoạt động của hệ thống trong một khoảng ngày (trang Thống kê của quản trị viên).
 * bucket: mỗi phần tử của points là một ngày (day) hay một tháng (month, date là ngày đầu tháng).
 * previous: tổng của kỳ liền trước có cùng độ dài, để so sánh tăng giảm.
 */
export interface AdminStats {
  from: string
  to: string
  bucket: 'day' | 'month'
  points: (StatsTotals & { date: string })[]
  totals: StatsTotals
  previous: StatsTotals
  byCategory: { name: string; jobs: number; applications: number }[]
  jobsByCity: { name: string; count: number }[]
  jobsByStatus: { name: string; count: number }[]
  jobsByTier: { name: string; count: number }[]
  applicationsByStatus: { name: string; count: number }[]
  topCompanies: { id: number; name: string; jobs: number; applications: number; accepted: number }[]
}

/**
 * Theo dõi tuyển dụng của nhà tuyển dụng: tổng trên mọi tin, số hồ sơ nhận được mỗi ngày (days ngày gần nhất),
 * và tiến độ từng tin (lượt xem, hồ sơ, đã nhận trên số cần tuyển).
 */
export interface EmployerStats {
  totals: { openJobs: number; views: number; applications: number; pending: number; accepted: number }
  days: number
  daily: { date: string; applications: number }[]
  jobs: {
    id: number
    title: string
    status: JobStatus
    tier: JobTier
    deadline: string
    postedAt: string
    slots: number
    views: number
    // Số hồ sơ đã nhận (không tính đơn sinh viên tự hủy), trong đó pending là chưa xử lý
    applications: number
    pending: number
    accepted: number
    rejected: number
  }[]
}

/**
 * Một tin để nhà tuyển dụng sửa. requirements, benefits: nguyên văn nhiều dòng như lúc nhập.
 * feeLocked: tin đã tính phí nên không đổi được loại tin và hạn nộp. accepted: số người đã nhận.
 */
export interface JobEdit {
  job: Job
  description: string
  requirements: string | null
  benefits: string | null
  feeLocked: boolean
  accepted: number
  // Dung lượng từng ảnh đính kèm (byte), đúng thứ tự ảnh
  imageSizes: number[]
  // Ngành học phù hợp, cách nhau bằng dấu phẩy
  targetMajors: string | null
}

/**
 * Một tin trong trang kiểm duyệt. edited: nhà tuyển dụng đã sửa tin sau lần quản trị viên xem gần nhất;
 * changes: các mục đã đổi so với bản quản trị viên đã xem (field là tên mục, before / after là giá trị thô).
 */
export interface ReviewJob {
  job: Job
  description: string
  requirements: string | null
  benefits: string | null
  edited: boolean
  changes: { field: string; before: string | null; after: string | null }[]
  imageCount: number
  targetMajors: string | null
}

/** Một dòng trong lịch sử giao dịch thanh toán phí đăng tin. orderCode: mã đơn bên cổng thanh toán. */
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
  // Nội dung chuyển khoản
  description: string
  orderCode: number
  createdAt: string
  paidAt: string | null
  expiresAt: string
}

/** Giao dịch của mọi nhà tuyển dụng (trang Giao dịch của quản trị viên); các tổng tính trên mọi giao dịch. */
export interface PaymentList {
  items: PaymentRow[]
  revenue: number
  paidCount: number
  totalCount: number
  // Riêng gói mở khóa xem hồ sơ, còn lại là phí đăng tin
  passRevenue: number
  passCount: number
}

/** Dịch vụ của hệ thống có mục đánh giá: đăng tin trả phí, gói mở khóa xem hồ sơ, trợ lý AI, gợi ý việc làm. */
export type ServiceKey = 'job_fee' | 'candidate_pass' | 'assistant' | 'recommendation'

/** Một đánh giá dịch vụ mình đã gửi (để không hỏi lại). */
export interface MyServiceRating {
  service: ServiceKey
  refKey: string
  rating: number
}

export interface ServiceRatingRow {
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

/** Điểm từng dịch vụ: số đánh giá, điểm trung bình, số đánh giá thấp (1-2 sao). */
export interface ServiceRatingSummary {
  service: ServiceKey
  label: string
  count: number
  average: number | null
  low: number
}

export interface ServiceRatingOverview {
  summary: ServiceRatingSummary[]
  items: ServiceRatingRow[]
}

/** Yêu cầu xóa tài khoản của chính mình. */
export interface DeletionRequest {
  id: number
  reason: string
  status: 'pending' | 'approved' | 'rejected' | 'cancelled' | 'done'
  adminNote: string | null
  createdAt: string
  decidedAt: string | null
}

/** Trang "Xóa tài khoản": yêu cầu gần nhất và các lý do đang chặn việc xóa. */
export interface DeletionStatus {
  request: DeletionRequest | null
  blockers: string[]
}

/** Một yêu cầu xóa tài khoản ở trang của quản trị viên. */
export interface DeletionRequestRow {
  id: number
  userId: number
  role: 'student' | 'employer' | null
  name: string | null
  email: string | null
  reason: string
  status: DeletionRequest['status']
  adminNote: string | null
  createdAt: string
  decidedAt: string | null
  blockers: string[]
}

// ---------------------------------------------------------------- Hồ sơ giấy tờ của sinh viên (chỉ chính chủ xem)

export type DossierKind = 'degree' | 'id_front' | 'id_back' | 'health'

/** Lý lịch bổ sung. Ô nào cũng không bắt buộc. */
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

/** Một giấy tờ đã tải lên: văn bằng (nhiều), CCCD hai mặt, giấy khám sức khỏe (mỗi loại một). */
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

/** Các phần đưa vào hồ sơ khi xuất. */
export type DossierPart = 'resume' | 'cv' | 'degrees' | 'id' | 'health'
export type DossierFormat = 'pdf' | 'zip' | 'docx'
