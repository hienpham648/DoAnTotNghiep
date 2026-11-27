import type {
  AdminDashboard, AdminStats, AppNotification, Applicant, ChatMessage, Conversation, ApplicationStatus, Category, Company, CompanyProfile, EmployerDashboard, EmployerStats, Job, JobDetail, JobStatus,
  ApplicationStage, MyApplication, MyJob, ProfileViewer, JobInvite, CandidateDetail, CandidateSearch, CvContent, CvDraft, JobMatch, JobPrefs, RecommendationMetrics, RecommendationResult, Dossier, DossierDoc, DossierFormat, DossierInfo, DossierKind, DossierPart, DossierSharePart, SharedDossier, ShareView, Role, SalaryUnit, ServiceKey, MyServiceRating, ServiceRatingOverview, Shift, StudentProfile, SupportMessage, SupportThread, UserRow,
  EmploymentType,
  JobPage,
  JobEdit,
  JobTier,
  PaymentInfo,
  PaymentList,
  PaymentRow,
  PaymentStatus,
  Pricing,
  JobReport,
  Review,
  ReviewJob,
  ReviewBoard,
  ReviewEngagement,
  DeletionRequestRow,
  DeletionStatus,
  ReviewSummary,
  CategoryRow,
  CityRow,
  Feedback,
  FeedbackKind,
  FeedbackStatus,
  ReportStatus,
} from '../types'
import { api } from './api'

// Các API dữ liệu (ngoài phần đăng nhập / đăng ký ở api.ts). Mỗi hàm trả thẳng dữ liệu.
const get = <T>(url: string, params?: object) => api.get<T>(url, { params }).then(r => r.data)
// Danh sách phân trang ở server: thân là các dòng của một trang, tổng số dòng nằm trong header X-Total-Count
const getPaged = <T>(url: string, params: object) =>
  api.get<T[]>(url, { params }).then(r => ({ items: r.data, total: Number(r.headers['x-total-count'] ?? r.data.length) }))
const post = <T>(url: string, body?: unknown) => api.post<T>(url, body).then(r => r.data)
const put = <T>(url: string, body?: unknown) => api.put<T>(url, body).then(r => r.data)
const del = (url: string) => api.delete(url).then(() => undefined)

export interface JobQuery {
  q?: string
  city?: string
  category?: string
  minHourly?: number
  // Trả lương theo giờ, theo ca hoặc theo tháng
  unit?: SalaryUnit
  employmentType?: EmploymentType
  tier?: JobTier
  // true: chỉ tin yêu cầu CV; false: chỉ việc không cần CV
  cvRequired?: boolean
  shifts?: Shift[]
  sort?: 'new' | 'deadline'
  limit?: number
  // Việc gần tôi: vị trí người tìm và bán kính (km)
  lat?: number
  lng?: number
  radiusKm?: number
}

export const publicApi = {
  // Ảnh đính kèm tin (thứ tự từ 0), tải thành file ảnh
  jobImage: (id: number, index: number) =>
    api.get<Blob>(`/jobs/${id}/images/${index}`, { responseType: 'blob' }).then(r => r.data),
  categories: () => get<Category[]>('/categories'),
  cities: () => get<string[]>('/cities'),
  // shifts gửi dạng ?shifts=morning,evening để Spring đọc thành danh sách
  jobs: ({ shifts, ...rest }: JobQuery = {}) =>
    get<Job[]>('/jobs', { ...rest, shifts: shifts?.length ? shifts.join(',') : undefined }),
  // Tìm việc theo từng trang (trang danh sách việc làm); không dùng cho "Việc gần tôi"
  jobsPage: ({ shifts, ...rest }: JobQuery & { page: number; size: number }) =>
    get<JobPage>('/jobs/page', { ...rest, shifts: shifts?.length ? shifts.join(',') : undefined }),
  job: (id: number | string) => get<JobDetail>(`/jobs/${id}`),
  company: (id: number | string) => get<{ company: Company; openJobs: Job[] }>(`/companies/${id}`),
}

/** Trạng thái hồ sơ sau khi nhà tuyển dụng cập nhật. */
export interface ApplicationProgress {
  stage: ApplicationStage | null
  stageAt: string | null
  interviewInvitedAt: string | null
}

export const studentApi = {
  // Báo xấu tin tuyển dụng cho quản trị viên (mỗi tin một lần)
  reportState: (jobId: number) => get<{ reported: boolean }>(`/student/jobs/${jobId}/report`),
  // Kèm tối đa 3 ảnh minh chứng (không bắt buộc): phần "report" là JSON, phần "images" là ảnh
  reportJob: (jobId: number, reason: string, images: File[] = []) => {
    if (images.length === 0) return post<{ reported: boolean }>(`/student/jobs/${jobId}/report`, { reason })
    const form = new FormData()
    form.append('report', new Blob([JSON.stringify({ reason })], { type: 'application/json' }))
    images.forEach(f => form.append('images', f))
    return post<{ reported: boolean }>(`/student/jobs/${jobId}/report`, form)
  },
  profile: () => get<StudentProfile>('/student/profile'),
  updateProfile: (body: Omit<StudentProfile, 'email' | 'cvFileName' | 'cvUploadedAt' | 'searchable' | 'schoolVerified'>) =>
    put<StudentProfile>('/student/profile', body),
  // CV (PDF): tải lên / xóa trả về hồ sơ mới; xem thì tải file về dạng blob (cần gửi kèm token)
  uploadCv: (file: File) => {
    const form = new FormData()
    form.append('file', file)
    return api.post<StudentProfile>('/student/cv', form).then(r => r.data)
  },
  deleteCv: () => api.delete<StudentProfile>('/student/cv').then(r => r.data),
  cvBlob: () => api.get<Blob>('/student/cv', { responseType: 'blob' }).then(r => r.data),
  // Hồ sơ giấy tờ (lý lịch bổ sung, văn bằng, CCCD, giấy khám sức khỏe): chỉ chính chủ xem, tự xuất ra PDF, Word, file nén
  dossier: () => get<Dossier>('/student/dossier'),
  saveDossier: (info: DossierInfo) => put<Dossier>('/student/dossier', info),
  uploadDossierDoc: (kind: DossierKind, file: File, extra: { title?: string; issuer?: string; issuedYear?: number } = {}) => {
    const form = new FormData()
    form.append('kind', kind)
    form.append('file', file)
    if (extra.title) form.append('title', extra.title)
    if (extra.issuer) form.append('issuer', extra.issuer)
    if (extra.issuedYear) form.append('issuedYear', String(extra.issuedYear))
    return api.post<DossierDoc>('/student/dossier/documents', form).then(r => r.data)
  },
  deleteDossierDoc: (id: number) => del(`/student/dossier/documents/${id}`),
  dossierFile: (id: number) => api.get<Blob>(`/student/dossier/documents/${id}/file`, { responseType: 'blob' }).then(r => r.data),
  exportDossier: (parts: DossierPart[], format: DossierFormat) =>
    api.get<Blob>('/student/dossier/export', { params: { parts: parts.join(','), format }, responseType: 'blob' }).then(r => r.data),
  // Tạo CV trực tuyến: bản nháp, HTML xem trước, file PDF, đặt làm CV hiện tại
  cvDraft: () => get<CvDraft>('/student/cv-builder'),
  saveCvDraft: (content: CvContent) => api.put<CvDraft>('/student/cv-builder', content).then(r => r.data),
  cvPreview: (content: CvContent) =>
    api.post<string>('/student/cv-builder/preview', content, { responseType: 'text' }).then(r => r.data),
  cvPdf: (content: CvContent) =>
    api.post<Blob>('/student/cv-builder/pdf', content, { responseType: 'blob' }).then(r => r.data),
  useBuiltCv: (content: CvContent) => post<StudentProfile>('/student/cv-builder/use', content),
  applications: () => get<MyApplication[]>('/student/applications'),
  apply: (jobId: number, message?: string) => post<MyApplication>('/student/applications', { jobId, message }),
  cancel: (id: number, reason: string) => post<MyApplication>(`/student/applications/${id}/cancel`, { reason }),
  // Nhà tuyển dụng nào đã xem hồ sơ của mình
  viewers: () => get<ProfileViewer[]>('/student/viewers'),
  // Lời mời ứng tuyển từ mục Tìm ứng viên của nhà tuyển dụng; bật / tắt cho nhà tuyển dụng tìm thấy hồ sơ
  invites: () => get<JobInvite[]>('/student/invites'),
  setSearchable: (searchable: boolean) => put<StudentProfile>('/student/profile/searchable', { searchable }),
  // Gợi ý việc làm: danh sách, độ phù hợp với một tin, "không quan tâm", ghi lần bấm, tùy chỉnh gợi ý
  // Có vị trí (lat, lng) thì chỉ lấy việc trong bán kính radiusKm và chấm điểm theo khoảng cách
  recommendations: (limit = 30, near?: { lat: number; lng: number; radiusKm: number }) =>
    get<RecommendationResult>('/student/recommendations', { limit, ...near }),
  match: (jobId: number) => get<JobMatch>(`/student/recommendations/jobs/${jobId}`),
  dismiss: (jobId: number) => post<void>(`/student/recommendations/${jobId}/dismiss`),
  undoDismiss: (jobId: number) => del(`/student/recommendations/${jobId}/dismiss`),
  recommendationClick: (jobId: number) => post<void>(`/student/recommendations/${jobId}/click`),
  jobPrefs: () => get<JobPrefs>('/student/job-preferences'),
  saveJobPrefs: (prefs: JobPrefs) => api.put<JobPrefs>('/student/job-preferences', prefs).then(r => r.data),
  savedJobs: () => get<Job[]>('/student/saved-jobs'),
  save: (jobId: number) => put<void>(`/student/saved-jobs/${jobId}`),
  unsave: (jobId: number) => del(`/student/saved-jobs/${jobId}`),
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
  // Ngành học phù hợp, cách nhau bằng dấu phẩy (không bắt buộc)
  targetMajors: string | null
  hoursPerShift: number | null
  daysMin: number
  daysMax: number
}

export interface CandidateParams {
  q?: string
  city?: string
  school?: string
  studyYear?: number
  shift?: Shift
  hasCv?: boolean
  jobId?: number
  page: number
  size: number
}

export const employerApi = {
  profile: () => get<CompanyProfile>('/employer/profile'),
  updateProfile: (body: Omit<CompanyProfile, 'accountEmail' | 'verificationStatus' | 'rejectReason'>) =>
    put<CompanyProfile>('/employer/profile', body),
  dashboard: () => get<EmployerDashboard>('/employer/dashboard'),
  // Theo dõi tuyển dụng: lượt xem, hồ sơ, tiến độ từng tin
  stats: () => get<EmployerStats>('/employer/stats'),
  jobs: () => get<MyJob[]>('/employer/jobs'),
  createJob: (body: JobCreateBody) => post<Job>('/employer/jobs', body),
  // Sửa tin: lấy dữ liệu đang có, rồi gửi bản đã sửa (tin quay về chờ duyệt)
  job: (id: number | string) => get<JobEdit>(`/employer/jobs/${id}`),
  updateJob: (id: number, body: JobCreateBody) => put<Job>(`/employer/jobs/${id}`, body),
  closeJob: (id: number) => post<Job>(`/employer/jobs/${id}/close`),
  // Ảnh đính kèm tin (chỉ đổi được khi tin đang chờ duyệt): thêm nhiều ảnh, bỏ một ảnh theo thứ tự từ 0
  addJobImages: (id: number, files: File[]) => {
    const form = new FormData()
    files.forEach(f => form.append('images', f))
    return post<{ imageCount: number }>(`/employer/jobs/${id}/images`, form)
  },
  removeJobImage: (id: number, index: number) => api.delete<{ imageCount: number }>(`/employer/jobs/${id}/images/${index}`).then(r => r.data),
  // Phí đăng tin: bảng giá, lấy mã QR cho một tin chờ thanh toán, hỏi trạng thái giao dịch
  pricing: () => get<Pricing>('/employer/pricing'),
  // Góp ý gửi quản trị viên (gồm đề xuất ngành nghề mới)
  feedback: () => get<Feedback[]>('/employer/feedback'),
  sendFeedback: (body: { kind: FeedbackKind; suggestedName: string | null; content: string }) =>
    post<Feedback>('/employer/feedback', body),
  startPayment: (jobId: number) => post<PaymentInfo>(`/employer/jobs/${jobId}/payment`),
  // Mở khóa xem hồ sơ ứng viên không giới hạn trong 24 giờ (10.000 đ)
  startCandidatePass: () => post<PaymentInfo>('/employer/candidate-pass/payment'),
  payment: (id: number) => get<PaymentInfo>(`/employer/payments/${id}`),
  // Lịch sử thanh toán của mình
  payments: () => get<PaymentRow[]>('/employer/payments'),
  // Tìm ứng viên: danh sách (jobId: xếp theo mức phù hợp với tin đó), hồ sơ chi tiết, CV hiện tại, mời ứng tuyển
  candidates: (params: CandidateParams) => get<CandidateSearch>('/employer/candidates', params),
  candidate: (id: number | string) => get<CandidateDetail>(`/employer/candidates/${id}`),
  candidateCvBlob: (id: number) =>
    api.get<Blob>(`/employer/candidates/${id}/cv`, { responseType: 'blob' }).then(r => r.data),
  inviteCandidate: (id: number, jobId: number) => post<CandidateDetail>(`/employer/candidates/${id}/invite`, { jobId }),
  applicants: (jobId: number | string) =>
    get<{ job: Job; accepted: number; applicants: Applicant[] }>(`/employer/jobs/${jobId}/applications`),
  applicantCvBlob: (applicationId: number) =>
    api.get<Blob>(`/employer/applications/${applicationId}/cv`, { responseType: 'blob' }).then(r => r.data),
  // Gắn trạng thái cho hồ sơ đang chờ; gửi email mời phỏng vấn do nhà tuyển dụng tự soạn
  setStage: (applicationId: number, stage: ApplicationStage) =>
    post<ApplicationProgress>(`/employer/applications/${applicationId}/stage`, { stage }),
  inviteInterview: (applicationId: number, subject: string, content: string) =>
    post<ApplicationProgress>(`/employer/applications/${applicationId}/interview-invite`, { subject, content }),
  review: (applicationId: number, decision: Extract<ApplicationStatus, 'accepted' | 'rejected'>, feedback?: string) =>
    post<Applicant>(`/employer/applications/${applicationId}/review`, { decision, feedback }),
}

// Nhắn tin: sinh viên đã ứng tuyển, hoặc nhà tuyển dụng đã nhận ứng viên, mới mở được cuộc trò chuyện
export const chatApi = {
  conversations: () => get<Conversation[]>('/chat/conversations'),
  conversation: (id: number | string) => get<Conversation>(`/chat/conversations/${id}`),
  open: (applicationId: number) => post<Conversation>('/chat/conversations', { applicationId }),
  // after = id tin cuối đã có: chỉ lấy tin mới hơn (hỏi định kỳ vài giây một lần)
  messages: (id: number | string, after = 0) => get<ChatMessage[]>(`/chat/conversations/${id}/messages`, { after }),
  send: (id: number | string, content: string) => post<ChatMessage>(`/chat/conversations/${id}/messages`, { content }),
  unread: () => get<{ count: number }>('/chat/unread').then(r => r.count),
}

// Thông báo của người đang đăng nhập (mọi vai trò)
export const notificationApi = {
  list: (limit = 30) => get<AppNotification[]>('/notifications', { limit }),
  unread: () => get<{ count: number }>('/notifications/unread').then(r => r.count),
  // Mở chuông = đã xem hết
  readAll: () => post<void>('/notifications/read-all'),
  // Có gửi email khi có thông báo quan trọng không (người dùng tự bật / tắt)
  emailSetting: () => get<{ enabled: boolean; email: string | null }>('/notifications/email-setting'),
  setEmailSetting: (enabled: boolean) => put<{ enabled: boolean; email: string | null }>('/notifications/email-setting', { enabled }),
}

// Giải trình với quản trị viên: chỉ tài khoản sinh viên, nhà tuyển dụng đang bị khóa dùng (trang /locked)
export const supportApi = {
  messages: (after = 0) => get<SupportMessage[]>('/support/messages', { after }),
  send: (content: string) => post<SupportMessage>('/support/messages', { content }),
  unread: () => get<{ count: number }>('/support/unread').then(r => r.count),
}

// Hộp thư hỗ trợ của quản trị viên
export const adminSupportApi = {
  threads: () => get<SupportThread[]>('/admin/support/threads'),
  thread: (id: number | string) => get<SupportThread>(`/admin/support/threads/${id}`),
  openForUser: (userId: number) => post<SupportThread>(`/admin/support/users/${userId}`),
  messages: (id: number | string, after = 0) => get<SupportMessage[]>(`/admin/support/threads/${id}/messages`, { after }),
  send: (id: number | string, content: string) => post<SupportMessage>(`/admin/support/threads/${id}/messages`, { content }),
  unread: () => get<{ count: number }>('/admin/support/unread').then(r => r.count),
}

// Yêu cầu xóa tài khoản (sinh viên, nhà tuyển dụng)
export const accountApi = {
  deletionStatus: () => get<DeletionStatus>('/account/deletion'),
  // Bước 1: kiểm tra và gửi mã xác nhận về email. Bước 2: nhập mã là xóa
  sendDeletionOtp: (reason: string) => post<{ waitSeconds: number }>('/account/deletion/otp', { reason }),
  confirmDeletion: (code: string, reason: string) => post<void>('/account/deletion/confirm', { code, reason }),
}

export const adminApi = {
  // Các tài khoản đã tự xóa, kèm lý do
  deletedAccounts: () => get<DeletionRequestRow[]>('/admin/deletion-requests'),
  // Báo xấu tin tuyển dụng: gỡ tin (kèm lý do cho nhà tuyển dụng) hoặc bỏ qua (kèm ghi chú cho sinh viên)
  reports: (status: ReportStatus) => get<JobReport[]>('/admin/reports', { status }),
  // Ảnh minh chứng sinh viên gửi kèm báo xấu, chỉ quản trị viên xem được
  reportImage: (reportId: number, index: number) =>
    api.get<Blob>(`/admin/reports/${reportId}/images/${index}`, { responseType: 'blob' }).then(r => r.data),
  // Giao dịch thanh toán của mọi nhà tuyển dụng; status bỏ trống là mọi trạng thái
  payments: (status?: PaymentStatus) => get<PaymentList>('/admin/payments', { status }),
  // Đánh giá bị người bị đánh giá báo cáo: xem theo tình trạng, gỡ hoặc giữ lại
  reviews: (state: 'pending' | 'removed' | 'kept') => get<Review[]>('/admin/reviews', { state }),
  keepReview: (id: number, reason?: string) => post<Review>(`/admin/reviews/${id}/keep`, { reason }),
  hideReview: (id: number, reason?: string) => post<Review>(`/admin/reviews/${id}/hide`, { reason }),
  // Danh mục ngành nghề
  categories: () => get<CategoryRow[]>('/admin/categories'),
  createCategory: (name: string) => post<CategoryRow>('/admin/categories', { name }),
  renameCategory: (id: number, name: string) => put<CategoryRow>(`/admin/categories/${id}`, { name }),
  deleteCategory: (id: number) => del(`/admin/categories/${id}`),
  // Danh mục thành phố (địa điểm)
  cityRows: () => get<CityRow[]>('/admin/cities'),
  createCity: (name: string) => post<CityRow>('/admin/cities', { name }),
  renameCity: (id: number, name: string) => put<CityRow>(`/admin/cities/${id}`, { name }),
  deleteCity: (id: number) => del(`/admin/cities/${id}`),
  // Góp ý của nhà tuyển dụng
  feedback: (status: FeedbackStatus) => get<Feedback[]>('/admin/feedback', { status }),
  acceptFeedback: (id: number, body: { name?: string; note?: string }) =>
    post<Feedback>(`/admin/feedback/${id}/accept`, body),
  declineFeedback: (id: number, note?: string) => post<Feedback>(`/admin/feedback/${id}/decline`, { note }),
  removeReportedJob: (reportId: number, note?: string) => post(`/admin/reports/${reportId}/remove-job`, { note }),
  dismissReport: (reportId: number, note?: string) => post(`/admin/reports/${reportId}/dismiss`, { note }),
  dashboard: () => get<AdminDashboard>('/admin/dashboard'),
  // Thống kê, báo cáo theo khoảng ngày (from, to dạng yyyy-mm-dd, tính cả hai đầu)
  stats: (from: string, to: string) => get<AdminStats>('/admin/stats', { from, to }),
  recommendationMetrics: () => get<RecommendationMetrics>('/admin/stats/recommendations'),
  jobs: (status: JobStatus) => get<ReviewJob[]>('/admin/jobs', { status }),
  jobsPage: (status: JobStatus, page: number, size: number) => getPaged<ReviewJob>('/admin/jobs', { status, page, size }),
  approveJob: (id: number) => post<Job>(`/admin/jobs/${id}/approve`),
  rejectJob: (id: number, reason: string) => post<Job>(`/admin/jobs/${id}/reject`, { reason }),
  // Gỡ thẳng một tin đang hiển thị (không cần có báo xấu), bắt buộc nêu lý do
  removeJob: (id: number, reason: string) => post<Job>(`/admin/jobs/${id}/remove`, { reason }),
  verifyCompany: (id: number) => post<Company>(`/admin/companies/${id}/verify`),
  rejectCompany: (id: number, reason: string) => post<Company>(`/admin/companies/${id}/reject`, { reason }),
  users: (role?: Role, q?: string) => get<UserRow[]>('/admin/users', { role: role || undefined, q: q || undefined }),
  usersPage: (role: Role | undefined, q: string, status: string, page: number, size: number) =>
    getPaged<UserRow>('/admin/users', { role: role || undefined, q: q || undefined, status: status || undefined, page, size }),
  lockUser: (id: number, reason?: string) => post(`/admin/users/${id}/lock`, { reason }),
  unlockUser: (id: number) => post(`/admin/users/${id}/unlock`),
  // Khóa tin nhắn (riêng với khóa tài khoản)
  lockChat: (id: number, reason?: string) => post(`/admin/users/${id}/chat-lock`, { reason }),
  unlockChat: (id: number) => post(`/admin/users/${id}/chat-unlock`),
}

// Chia sẻ hồ sơ giấy tờ: nhà tuyển dụng yêu cầu và xem, sinh viên đồng ý, từ chối, thu hồi
export const dossierShareApi = {
  forStudent: (studentId: number) => get<ShareView>(`/employer/dossier-shares/${studentId}`),
  request: (studentId: number, parts: DossierSharePart[]) =>
    api.post<ShareView>(`/employer/dossier-shares/${studentId}`, { parts }).then(r => r.data),
  content: (studentId: number) => get<SharedDossier>(`/employer/dossier-shares/${studentId}/content`),
  file: (studentId: number, documentId: number) =>
    api.get<Blob>(`/employer/dossier-shares/${studentId}/documents/${documentId}/file`, { responseType: 'blob' }).then(r => r.data),
  forCompany: (companyId: number) => get<ShareView>(`/student/dossier-shares/${companyId}`),
  grant: (companyId: number, parts: DossierSharePart[]) =>
    api.post<ShareView>(`/student/dossier-shares/${companyId}/grant`, { parts }).then(r => r.data),
  decline: (companyId: number) => api.post<ShareView>(`/student/dossier-shares/${companyId}/decline`).then(r => r.data),
  revoke: (companyId: number) => api.post<ShareView>(`/student/dossier-shares/${companyId}/revoke`).then(r => r.data),
}

// Trợ lý AI (sinh viên, nhà tuyển dụng). remaining: số câu còn được hỏi hôm nay
export const assistantApi = {
  status: () => get<{ available: boolean; remaining: number }>('/assistant/status'),
  // AI trả lời chậm hơn API thường nên cho chờ lâu hơn
  chat: (message: string) =>
    api.post<{ reply: string; remaining: number }>('/assistant/chat', { message }, { timeout: 90_000 }).then(r => r.data),
  reset: () => del('/assistant/conversation'),
}

export const reviewApi = {
  // Trang "Đánh giá" của tài khoản đang đăng nhập
  board: (role: 'student' | 'employer') => get<ReviewBoard>(`/${role}/reviews`),
  // Nhà tuyển dụng đánh giá sinh viên, sinh viên đánh giá nhà tuyển dụng. Có ảnh minh chứng (chấm từ 2 sao trở xuống)
  // thì gửi dạng form: phần "review" là JSON
  submit: (role: 'student' | 'employer', body: {
    applicationId: number; rating: number; criterion1: number; criterion2: number; comment: string | null
  }, images: File[] = []) => {
    if (images.length === 0) return post<Review>(`/${role}/reviews`, body)
    const form = new FormData()
    form.append('review', new Blob([JSON.stringify(body)], { type: 'application/json' }))
    images.forEach(f => form.append('images', f))
    return post<Review>(`/${role}/reviews`, form)
  },
  // Bấm "Đã làm xong" (nhà tuyển dụng hoặc sinh viên)
  confirm: (role: 'student' | 'employer', body: { applicationId: number }) =>
    post<ReviewEngagement>(`/${role}/reviews/confirm`, body),
  // Người bị đánh giá phản hồi công khai dưới một đánh giá về mình, viết một lần
  reply: (role: 'student' | 'employer', id: number, content: string) => post<Review>(`/${role}/reviews/${id}/reply`, { content }),
  // Người bị đánh giá báo cáo một đánh giá từ 3 sao trở xuống là sai sự thật: tường thuật và tối đa 3 ảnh minh chứng
  report: (role: 'student' | 'employer', id: number, reason: string, images: File[] = []) => {
    const form = new FormData()
    form.append('reason', reason)
    images.forEach(f => form.append('images', f))
    return post<Review>(`/${role}/reviews/${id}/report`, form)
  },
  // Đánh giá về một nhà tuyển dụng, công khai (không có tên sinh viên viết)
  ofCompany: (companyId: number | string) => get<ReviewSummary>(`/companies/${companyId}/reviews`),
  reportImage: (id: number, index: number) =>
    api.get<Blob>(`/reviews/${id}/report-images/${index}`, { responseType: 'blob' }).then(r => r.data),
  evidenceImage: (id: number, index: number) =>
    api.get<Blob>(`/reviews/${id}/evidence-images/${index}`, { responseType: 'blob' }).then(r => r.data),
  // Đánh giá về một sinh viên (nhà tuyển dụng, quản trị viên xem)
  ofStudent: (studentId: number) => get<ReviewSummary>(`/reviews/students/${studentId}`),
}

// Đánh giá dịch vụ của hệ thống (đăng tin trả phí, mở khóa xem hồ sơ, trợ lý AI, gợi ý việc làm)
export const ratingApi = {
  submit: (role: 'student' | 'employer', body: { service: ServiceKey; refKey: string | null; rating: number; comment: string | null }) =>
    post<MyServiceRating>(`/${role}/service-ratings`, body),
  // Các đánh giá mình đã gửi
  mine: (role: 'student' | 'employer') => get<MyServiceRating[]>(`/${role}/service-ratings/mine`),
  // Quản trị viên: điểm từng dịch vụ và các đánh giá mới nhất
  admin: (service?: ServiceKey) => get<ServiceRatingOverview>('/admin/service-ratings', { service }),
}
