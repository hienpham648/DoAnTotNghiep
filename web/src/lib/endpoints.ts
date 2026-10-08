import type {
  AdminDashboard, AdminStats, AppNotification, Applicant, CandidatePick, ChatMessage, Conversation, ApplicationStatus, Category, Company, CompanyProfile, EmployerDashboard, EmployerStats, Job, JobDetail, JobStatus,
  MyApplication, MyJob, Role, SalaryUnit, Shift, StudentProfile, SupportMessage, SupportThread, TalentContact, TalentPost, UserRow,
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

export interface TalentQuery {
  q?: string
  city?: string
  category?: string
  shifts?: Shift[]
  limit?: number
}

// Tin tìm việc của sinh viên: xem công khai; liên hệ và CV chỉ nhà tuyển dụng / quản trị viên
export const talentApi = {
  search: ({ shifts, ...rest }: TalentQuery = {}) =>
    get<TalentPost[]>('/talent-posts', { ...rest, shifts: shifts?.length ? shifts.join(',') : undefined }),
  searchPage: ({ shifts, ...rest }: TalentQuery, page: number, size: number) =>
    getPaged<TalentPost>('/talent-posts', { ...rest, shifts: shifts?.length ? shifts.join(',') : undefined, page, size }),
  get: (id: number | string) => get<TalentPost>(`/talent-posts/${id}`),
  contact: (id: number) => get<TalentContact>(`/talent-posts/${id}/contact`),
  cvBlob: (id: number) => api.get<Blob>(`/talent-posts/${id}/cv`, { responseType: 'blob' }).then(r => r.data),
}

export interface PostCreateBody {
  title: string
  categoryId: number
  city: string
  shifts: Shift[]
  expectedSalary: number | null
  salaryUnit: SalaryUnit | ''
  description: string
}

export const studentApi = {
  // Báo xấu tin tuyển dụng cho quản trị viên (mỗi tin một lần)
  reportState: (jobId: number) => get<{ reported: boolean }>(`/student/jobs/${jobId}/report`),
  reportJob: (jobId: number, reason: string) => post<{ reported: boolean }>(`/student/jobs/${jobId}/report`, { reason }),
  myPosts: () => get<TalentPost[]>('/student/posts'),
  createPost: (body: PostCreateBody) => post<TalentPost>('/student/posts', body),
  updatePost: (id: number, body: PostCreateBody) => put<TalentPost>(`/student/posts/${id}`, body),
  closePost: (id: number) => post<TalentPost>(`/student/posts/${id}/close`),
  profile: () => get<StudentProfile>('/student/profile'),
  updateProfile: (body: Omit<StudentProfile, 'email' | 'cvFileName' | 'cvUploadedAt'>) =>
    put<StudentProfile>('/student/profile', body),
  // CV (PDF): tải lên / xóa trả về hồ sơ mới; xem thì tải file về dạng blob (cần gửi kèm token)
  uploadCv: (file: File) => {
    const form = new FormData()
    form.append('file', file)
    return api.post<StudentProfile>('/student/cv', form).then(r => r.data)
  },
  deleteCv: () => api.delete<StudentProfile>('/student/cv').then(r => r.data),
  cvBlob: () => api.get<Blob>('/student/cv', { responseType: 'blob' }).then(r => r.data),
  applications: () => get<MyApplication[]>('/student/applications'),
  apply: (jobId: number, message?: string) => post<MyApplication>('/student/applications', { jobId, message }),
  cancel: (id: number) => post<MyApplication>(`/student/applications/${id}/cancel`),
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
  // Phí đăng tin: bảng giá, lấy mã QR cho một tin chờ thanh toán, hỏi trạng thái giao dịch
  pricing: () => get<Pricing>('/employer/pricing'),
  // Góp ý gửi quản trị viên (gồm đề xuất ngành nghề mới)
  feedback: () => get<Feedback[]>('/employer/feedback'),
  sendFeedback: (body: { kind: FeedbackKind; suggestedName: string | null; content: string }) =>
    post<Feedback>('/employer/feedback', body),
  startPayment: (jobId: number) => post<PaymentInfo>(`/employer/jobs/${jobId}/payment`),
  payment: (id: number) => get<PaymentInfo>(`/employer/payments/${id}`),
  // Lịch sử thanh toán của mình
  payments: () => get<PaymentRow[]>('/employer/payments'),
  applicants: (jobId: number | string) =>
    get<{ job: Job; accepted: number; applicants: Applicant[] }>(`/employer/jobs/${jobId}/applications`),
  applicantCvBlob: (applicationId: number) =>
    api.get<Blob>(`/employer/applications/${applicationId}/cv`, { responseType: 'blob' }).then(r => r.data),
  // Chốt ứng viên từ tin tìm việc: chốt xong mở luôn cuộc trò chuyện
  picks: () => get<CandidatePick[]>('/employer/picks'),
  pick: (postId: number) => post<CandidatePick>('/employer/picks', { postId }),
  pickStatus: (postId: number) => get<{ picked: boolean; conversationId: number | null; companyVerified: boolean }>(`/employer/picks/by-post/${postId}`),
  review: (applicationId: number, decision: Extract<ApplicationStatus, 'accepted' | 'rejected'>, feedback?: string) =>
    post<Applicant>(`/employer/applications/${applicationId}/review`, { decision, feedback }),
}

// Nhắn tin: sinh viên đã ứng tuyển, hoặc nhà tuyển dụng đã chốt ứng viên, mới mở được cuộc trò chuyện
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

export const adminApi = {
  // Báo xấu tin tuyển dụng: gỡ tin (kèm lý do cho nhà tuyển dụng) hoặc bỏ qua (kèm ghi chú cho sinh viên)
  reports: (status: ReportStatus) => get<JobReport[]>('/admin/reports', { status }),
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
  posts: (status: JobStatus) => get<TalentPost[]>('/admin/posts', { status }),
  postsPage: (status: JobStatus, page: number, size: number) => getPaged<TalentPost>('/admin/posts', { status, page, size }),
  approvePost: (id: number) => post<TalentPost>(`/admin/posts/${id}/approve`),
  rejectPost: (id: number, reason: string) => post<TalentPost>(`/admin/posts/${id}/reject`, { reason }),
  dashboard: () => get<AdminDashboard>('/admin/dashboard'),
  // Thống kê, báo cáo theo khoảng ngày (from, to dạng yyyy-mm-dd, tính cả hai đầu)
  stats: (from: string, to: string) => get<AdminStats>('/admin/stats', { from, to }),
  jobs: (status: JobStatus) => get<ReviewJob[]>('/admin/jobs', { status }),
  jobsPage: (status: JobStatus, page: number, size: number) => getPaged<ReviewJob>('/admin/jobs', { status, page, size }),
  approveJob: (id: number) => post<Job>(`/admin/jobs/${id}/approve`),
  rejectJob: (id: number, reason: string) => post<Job>(`/admin/jobs/${id}/reject`, { reason }),
  // Gỡ thẳng một tin đang hiển thị (không cần có báo xấu), bắt buộc nêu lý do
  removeJob: (id: number, reason: string) => post<Job>(`/admin/jobs/${id}/remove`, { reason }),
  verifyCompany: (id: number) => post<Company>(`/admin/companies/${id}/verify`),
  rejectCompany: (id: number, reason: string) => post<Company>(`/admin/companies/${id}/reject`, { reason }),
  users: (role?: Role, q?: string) => get<UserRow[]>('/admin/users', { role: role || undefined, q: q || undefined }),
  usersPage: (role: Role | undefined, q: string, page: number, size: number) =>
    getPaged<UserRow>('/admin/users', { role: role || undefined, q: q || undefined, page, size }),
  lockUser: (id: number, reason?: string) => post(`/admin/users/${id}/lock`, { reason }),
  unlockUser: (id: number) => post(`/admin/users/${id}/unlock`),
  // Khóa tin nhắn (riêng với khóa tài khoản)
  lockChat: (id: number, reason?: string) => post(`/admin/users/${id}/chat-lock`, { reason }),
  unlockChat: (id: number) => post(`/admin/users/${id}/chat-unlock`),
}

// Đánh giá sau khi làm việc, hai chiều (nhà tuyển dụng đánh giá sinh viên và ngược lại)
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
  submit: (role: 'student' | 'employer', body: { applicationId: number | null; pickId: number | null; rating: number; comment: string | null }) =>
    post<Review>(`/${role}/reviews`, body),
  // Nhà tuyển dụng xác nhận sinh viên đã làm xong; từ lúc đó hai bên đánh giá nhau được
  confirm: (body: { applicationId: number | null; pickId: number | null }) =>
    post<ReviewEngagement>('/employer/reviews/confirm', body),
  // Báo cáo một đánh giá về mình cho quản trị viên
  // Báo cáo một đánh giá về mình: nội dung tường thuật và tối đa 3 ảnh minh chứng
  report: (role: 'student' | 'employer', id: number, reason: string, images: File[] = []) => {
    const form = new FormData()
    form.append('reason', reason)
    images.forEach(f => form.append('images', f))
    return post<Review>(`/${role}/reviews/${id}/report`, form)
  },
  reportImage: (id: number, index: number) =>
    api.get<Blob>(`/reviews/${id}/report-images/${index}`, { responseType: 'blob' }).then(r => r.data),
  // Đánh giá về một sinh viên (nhà tuyển dụng, quản trị viên xem) và về một nhà tuyển dụng (công khai)
  ofStudent: (studentId: number) => get<ReviewSummary>(`/reviews/students/${studentId}`),
  ofCompany: (companyId: number) => get<ReviewSummary>(`/companies/${companyId}/reviews`),
}
