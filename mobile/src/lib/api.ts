import { File } from 'expo-file-system'
import { session, type Session } from './session'
import type {
  CvContent, CvDraft, DeletionStatus, MyServiceRating, ServiceKey, SupportMessage,
  AppNotification, Category, ChatMessage, JobInvite, ProfileViewer, ReviewBoard, Review, ReviewEngagement, ReviewSummary, Company, Conversation, CurrentUser, Dossier, DossierDoc, DossierFormat, DossierInfo, DossierKind,
  DossierPart, DossierSharePart, SharedDossier, ShareView, Job, JobDetail, Applicant, ApplicationStage, ApplicationStatus, CandidateDetail, CandidateSearch, CompanyProfile, EmployerDashboard, EmployerStats,
  Feedback, FeedbackKind, JobCreateBody, AdminReview, AdminCategoryRow, AdminCityRow, AdminFeedback, AdminSupportThread, AdminSupportMessage, AdminServiceRatingOverview, AdminDeletionRow, AdminStats, FeedbackStatus, AdminDashboard, AdminUserRow, AdminReviewJob, AdminJobReport, AdminPaymentList, AdminPaymentStatus, ReportStatus, JobStatus, JobEdit, MyJob, PaymentInfo, PaymentRow, Pricing, JobMatch, JobPage, JobPrefs, MyApplication, RecommendationResult, Role, StudentProfile,
} from './types'

// Địa chỉ gốc của API. Mặc định là máy chủ thật; muốn thử với backend khác thì đặt EXPO_PUBLIC_API_URL khi chạy.
export const API_BASE = (process.env.EXPO_PUBLIC_API_URL ?? 'https://viecsv-api.duckdns.org/api').replace(/\/+$/, '')

const TIMEOUT_MS = 20_000
const NO_NETWORK = 'Không kết nối được hệ thống. Vui lòng thử lại sau ít phút.'
const GENERIC = 'Có lỗi xảy ra, vui lòng thử lại.'

export class ApiError extends Error {
  constructor(message: string, readonly status: number, readonly code?: string) {
    super(message)
  }
}

// Thông báo do app hoặc hệ thống viết cho người dùng đều có dấu tiếng Việt. Chữ không có dấu là lỗi gốc của
// điện thoại hay thư viện ("Network request failed", "Cannot read property..."), không đưa lên màn hình.
const isForUser = (text: unknown): text is string => typeof text === 'string' && /[À-ỹ]/.test(text)

/** Câu báo lỗi để hiện cho người dùng. fallback: câu dùng khi lỗi không có thông báo viết cho người dùng. */
export function errorMessage(e: unknown, fallback = GENERIC): string {
  return e instanceof Error && isForUser(e.message) ? e.message : fallback
}

/** Câu dùng khi hệ thống trả lỗi mà không kèm thông báo (ví dụ bị chặn vì gửi quá nhanh, hoặc đang bận). */
function statusMessage(status: number) {
  if (status === 429) return 'Bạn thao tác quá nhanh. Vui lòng chờ một lát rồi thử lại.'
  if ([502, 503, 504].includes(status)) return 'Hệ thống đang bận, vui lòng thử lại sau ít phút.'
  return GENERIC
}

type Params = Record<string, string | number | boolean | undefined>
interface Options {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  body?: unknown
  /** Tải file lên (multipart). Không tự đặt Content-Type, để hệ thống thêm đường phân cách. */
  form?: FormData
  params?: Params
  /** false: không gửi token (đăng nhập, làm mới token). */
  auth?: boolean
  /** Thời gian chờ tối đa, mặc định 20 giây (trợ lý AI trả lời chậm hơn). */
  timeoutMs?: number
  /** Máy chủ trả chữ thuần (không phải JSON), ví dụ HTML xem trước CV. */
  text?: boolean
}

function query(params?: Params) {
  if (!params) return ''
  const parts = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== '')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
  return parts.length ? `?${parts.join('&')}` : ''
}

async function attempt(path: string, opts: Options): Promise<Response> {
  // Đường trả HTML (xem trước CV) chỉ nhận yêu cầu chấp nhận text/html, gửi Accept json thì máy chủ từ chối (406)
  const headers: Record<string, string> = { Accept: opts.text ? 'text/html' : 'application/json' }
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json'
  const s = session.get()
  if (s && opts.auth !== false) headers.Authorization = `Bearer ${s.accessToken}`
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), opts.timeoutMs ?? TIMEOUT_MS)
  try {
    return await fetch(`${API_BASE}${path}${query(opts.params)}`, {
      method: opts.method ?? 'GET',
      headers,
      body: opts.form ?? (opts.body === undefined ? undefined : JSON.stringify(opts.body)),
      signal: controller.signal,
    })
  } catch {
    throw new ApiError(NO_NETWORK, 0)
  } finally {
    clearTimeout(timer)
  }
}

async function toError(res: Response): Promise<ApiError> {
  try {
    const data = (await res.json()) as { message?: string; code?: string }
    // Quản trị viên vừa khóa tài khoản: đánh dấu để app chuyển sang màn hình "Tài khoản bị khóa"
    const s = session.get()
    if (res.status === 403 && data.code === 'ACCOUNT_LOCKED' && s && !s.user.locked) session.set({ ...s, user: { ...s.user, locked: true } })
    return new ApiError(isForUser(data.message) ? data.message : statusMessage(res.status), res.status, data.code)
  } catch {
    return new ApiError(statusMessage(res.status), res.status)
  }
}

// Chỉ làm mới một lần dù nhiều yêu cầu cùng hết hạn, vì backend thu hồi mọi phiên nếu một refresh token bị dùng hai lần
let refreshing: Promise<void> | null = null

interface TokenResponse {
  accessToken: string
  refreshToken: string
  user: { id: number; email: string; role: Role; name: string; locked: boolean; lockReason: string | null; chatLocked: boolean; chatLockReason: string | null }
}

function toSession(data: TokenResponse): Session {
  const u = data.user
  const user: CurrentUser = { id: u.id, name: u.name, email: u.email, role: u.role, locked: u.locked, lockReason: u.lockReason,
    chatLocked: u.chatLocked, chatLockReason: u.chatLockReason }
  return { accessToken: data.accessToken, refreshToken: data.refreshToken, user }
}

async function refreshSession() {
  const s = session.get()
  if (!s) throw new ApiError('Chưa đăng nhập', 401)
  const res = await attempt('/auth/refresh', { method: 'POST', body: { refreshToken: s.refreshToken }, auth: false })
  if (!res.ok) {
    session.set(null)
    throw await toError(res)
  }
  session.set(toSession((await res.json()) as TokenResponse))
}

const NO_RETRY = ['/auth/login', '/auth/refresh', '/auth/logout']

export async function request<T>(path: string, opts: Options = {}): Promise<T> {
  // Gói tải file (FormData) chỉ gửi được một lần trên điện thoại, gửi lại sau khi bị 401 sẽ báo lỗi mạng.
  // Nên làm mới token trước khi gửi nếu sắp hết hạn, để không phải gửi lại.
  if (opts.form && opts.auth !== false) await freshAccessToken()
  let res = await attempt(path, opts)
  if (res.status === 401 && session.get() && opts.auth !== false && !NO_RETRY.some(p => path.startsWith(p))) {
    refreshing ??= refreshSession().finally(() => { refreshing = null })
    await refreshing
    res = await attempt(path, opts)
  }
  if (!res.ok) throw await toError(res)
  if (opts.text) return (await res.text()) as T
  // Một số đường trả 200 mà không có nội dung (ví dụ xác nhận xóa tài khoản), đọc JSON sẽ lỗi nên kiểm tra trước
  const raw = res.status === 204 ? '' : await res.text()
  return (raw ? JSON.parse(raw) : undefined) as T
}

/** Còn bao nhiêu mili giây nữa thì token hết hạn (đọc thẳng từ token, không gọi máy chủ). */
function msUntilExpiry(token: string): number {
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))) as { exp?: number }
    return (payload.exp ?? 0) * 1000 - Date.now()
  } catch {
    return 0
  }
}

/**
 * Token còn dùng được, tự làm mới nếu sắp hết hạn (dưới 30 giây). Dùng khi gửi token ngoài lớp request
 * (tải ảnh, tải file về điện thoại). Trả null nếu chưa đăng nhập hoặc làm mới thất bại.
 */
export async function freshAccessToken(): Promise<string | null> {
  const s = session.get()
  if (!s) return null
  if (msUntilExpiry(s.accessToken) < 30_000) {
    try {
      refreshing ??= refreshSession().finally(() => { refreshing = null })
      await refreshing
    } catch {
      return null
    }
  }
  return session.get()?.accessToken ?? null
}

/** Đưa một file trên điện thoại vào FormData (cách React Native gửi file: mô tả bằng uri, tên, loại). */
export function appendFile(form: FormData, field: string, file: { uri: string; name: string; type: string }) {
  // Bản Expo hiện tại không còn nhận kiểu mô tả { uri, name, type }, phải đưa file thật (File của expo-file-system) vào
  form.append(field, new File(file.uri) as unknown as Blob, file.name)
}

// ---------------------------------------------------------------------

export const authApi = {
  async login(email: string, password: string) {
    const data = await request<TokenResponse>('/auth/login', { method: 'POST', body: { email, password }, auth: false })
    const next = toSession(data)
    session.set(next)
    return next.user
  },
  /** Thông tin tài khoản mới nhất (màn hình "Tài khoản bị khóa" hỏi định kỳ để biết đã được mở khóa chưa). */
  me: () => request<TokenResponse['user']>('/auth/me'),
  async logout() {
    const s = session.get()
    session.set(null)
    // Báo backend thu hồi phiên; lỗi mạng cũng không sao vì máy này đã xóa token
    if (s) await request('/auth/logout', { method: 'POST', body: { refreshToken: s.refreshToken }, auth: false }).catch(() => undefined)
  },
}

export interface JobQuery {
  q?: string
  city?: string
  category?: string
  employmentType?: string
  tier?: string
  /** true: chỉ tin yêu cầu CV, false: chỉ việc không cần CV */
  cvRequired?: boolean
  shifts?: string[]
  sort?: 'new' | 'deadline'
  page: number
  size: number
}

export const publicApi = {
  jobsPage: ({ shifts, ...rest }: JobQuery) =>
    request<JobPage>('/jobs/page', { params: { ...rest, shifts: shifts?.length ? shifts.join(',') : undefined } }),
  job: (id: number | string) => request<JobDetail>(`/jobs/${id}`),
  cities: () => request<string[]>('/cities'),
  categories: () => request<Category[]>('/categories'),
  company: (id: number | string) => request<{ company: Company; openJobs: Job[] }>(`/companies/${id}`),
  companyReviews: (id: number | string) => request<ReviewSummary>(`/companies/${id}/reviews`),
  /** Đường dẫn ảnh đính kèm tin (thứ tự từ 0). Tin đang hiển thị thì ai cũng xem được. */
  jobImagePath: (id: number | string, index: number) => `/jobs/${id}/images/${index}`,
}

export interface OtpSent {
  email: string
  resendAfterSeconds: number
}

export const accountApi = {
  register: (body: { role?: 'student' | 'employer'; name: string; email: string; phone: string; password: string; acceptTerms: boolean }) =>
    request<OtpSent>('/auth/register', { method: 'POST', body: { ...body, role: body.role ?? 'student' }, auth: false }),
  verifyEmail: (email: string, code: string) =>
    request<{ message: string }>('/auth/verify-email', { method: 'POST', body: { email, code }, auth: false }),
  resendOtp: (email: string) => request<OtpSent>('/auth/resend-otp', { method: 'POST', body: { email }, auth: false }),
  forgotPassword: (email: string) => request<OtpSent>('/auth/forgot-password', { method: 'POST', body: { email }, auth: false }),
  verifyResetCode: (email: string, code: string) =>
    request<{ resetToken: string }>('/auth/forgot-password/verify', { method: 'POST', body: { email, code }, auth: false }),
  resetPassword: (resetToken: string, newPassword: string) =>
    request<{ message: string }>('/auth/reset-password', { method: 'POST', body: { resetToken, newPassword }, auth: false }),
  /** Đổi mật khẩu: máy chủ cấp phiên mới cho máy này, các máy khác bị đăng xuất. */
  async changePassword(currentPassword: string, newPassword: string) {
    const data = await request<TokenResponse>('/auth/change-password', { method: 'POST', body: { currentPassword, newPassword } })
    session.set(toSession(data))
  },
}

export type AccountRole = 'student' | 'employer'

export const reviewApi = {
  board: (role: AccountRole = 'student') => request<ReviewBoard>(`/${role}/reviews`),
  confirm: (applicationId: number, role: AccountRole = 'student') =>
    request<ReviewEngagement>(`/${role}/reviews/confirm`, { method: 'POST', body: { applicationId } }),
  submit: (body: { applicationId: number; rating: number; criterion1: number; criterion2: number; comment: string | null },
    images: { uri: string; name: string; type: string }[] = [], role: AccountRole = 'student') => {
    const payload = body
    if (images.length === 0) return request<Review>(`/${role}/reviews`, { method: 'POST', body: payload })
    // Chấm thấp thì kèm ảnh minh chứng: phần "review" là JSON, phần "images" là ảnh
    const form = new FormData()
    form.append('review', new Blob([JSON.stringify(payload)], { type: 'application/json' }) as unknown as Blob)
    images.forEach(f => appendFile(form, 'images', f))
    return request<Review>(`/${role}/reviews`, { method: 'POST', form })
  },
  reply: (id: number, content: string, role: AccountRole = 'student') =>
    request<Review>(`/${role}/reviews/${id}/reply`, { method: 'POST', body: { content } }),
  /** Người bị đánh giá báo cáo một đánh giá từ 3 sao trở xuống là sai sự thật, kèm tối đa 3 ảnh minh chứng. */
  report: (id: number, reason: string, images: { uri: string; name: string; type: string }[] = [], role: AccountRole = 'student') => {
    const form = new FormData()
    form.append('reason', reason)
    images.forEach(f => appendFile(form, 'images', f))
    return request<Review>(`/${role}/reviews/${id}/report`, { method: 'POST', form })
  },
}

export interface ProfileUpdate {
  fullName: string
  phone: string | null
  dateOfBirth: string | null
  school: string | null
  major: string | null
  studyYear: number | null
  city: string | null
  bio: string | null
  skills: string[]
  availability: { day: number; shift: string }[]
  profileKind: string | null
  graduationYear: number | null
}

export const studentApi = {
  reportState: (jobId: number) => request<{ reported: boolean }>(`/student/jobs/${jobId}/report`),
  reportJob: (jobId: number, reason: string, images: { uri: string; name: string; type: string }[] = []) => {
    if (images.length === 0) return request<{ reported: boolean }>(`/student/jobs/${jobId}/report`, { method: 'POST', body: { reason } })
    const form = new FormData()
    form.append('report', new Blob([JSON.stringify({ reason })], { type: 'application/json' }) as unknown as Blob)
    images.forEach(f => appendFile(form, 'images', f))
    return request<{ reported: boolean }>(`/student/jobs/${jobId}/report`, { method: 'POST', form })
  },
  // Tạo CV trực tuyến: bản nháp, HTML xem trước, đặt làm CV hiện tại
  cvDraft: () => request<CvDraft>('/student/cv-builder'),
  saveCvDraft: (content: CvContent) => request<CvDraft>('/student/cv-builder', { method: 'PUT', body: content }),
  cvPreview: (content: CvContent) => request<string>('/student/cv-builder/preview', { method: 'POST', body: content, text: true }),
  useBuiltCv: (content: CvContent) => request<StudentProfile>('/student/cv-builder/use', { method: 'POST', body: content }),
  viewers: () => request<ProfileViewer[]>('/student/viewers'),
  invites: () => request<JobInvite[]>('/student/invites'),
  profile: () => request<StudentProfile>('/student/profile'),
  updateProfile: (body: ProfileUpdate) => request<StudentProfile>('/student/profile', { method: 'PUT', body }),
  setSearchable: (searchable: boolean) =>
    request<StudentProfile>('/student/profile/searchable', { method: 'PUT', body: { searchable } }),
  uploadCv: (file: { uri: string; name: string; type: string }) => {
    const form = new FormData()
    appendFile(form, 'file', file)
    return request<StudentProfile>('/student/cv', { method: 'POST', form })
  },
  deleteCv: () => request<StudentProfile>('/student/cv', { method: 'DELETE' }),

  applications: () => request<MyApplication[]>('/student/applications'),
  apply: (jobId: number, message?: string) =>
    request<MyApplication>('/student/applications', { method: 'POST', body: { jobId, message } }),
  cancel: (id: number, reason: string) =>
    request<MyApplication>(`/student/applications/${id}/cancel`, { method: 'POST', body: { reason } }),

  savedJobs: () => request<Job[]>('/student/saved-jobs'),
  save: (jobId: number) => request<void>(`/student/saved-jobs/${jobId}`, { method: 'PUT' }),
  unsave: (jobId: number) => request<void>(`/student/saved-jobs/${jobId}`, { method: 'DELETE' }),

  // Việc làm phù hợp: có vị trí thì chỉ lấy việc trong bán kính và chấm điểm theo khoảng cách
  recommendations: (limit = 30, near?: { lat: number; lng: number; radiusKm: number }) =>
    request<RecommendationResult>('/student/recommendations', { params: { limit, ...near } }),
  match: (jobId: number) => request<JobMatch>(`/student/recommendations/jobs/${jobId}`),
  dismiss: (jobId: number) => request<void>(`/student/recommendations/${jobId}/dismiss`, { method: 'POST' }),
  undoDismiss: (jobId: number) => request<void>(`/student/recommendations/${jobId}/dismiss`, { method: 'DELETE' }),
  recommendationClick: (jobId: number) => request<void>(`/student/recommendations/${jobId}/click`, { method: 'POST' }),
  saveJobPrefs: (prefs: JobPrefs) => request<JobPrefs>('/student/job-preferences', { method: 'PUT', body: prefs }),

  // Hồ sơ giấy tờ: chỉ chính chủ xem
  dossier: () => request<Dossier>('/student/dossier'),
  saveDossier: (info: DossierInfo) => request<Dossier>('/student/dossier', { method: 'PUT', body: info }),
  uploadDossierDoc: (kind: DossierKind, file: { uri: string; name: string; type: string },
    extra: { title?: string; issuer?: string; issuedYear?: number } = {}) => {
    const form = new FormData()
    form.append('kind', kind)
    appendFile(form, 'file', file)
    if (extra.title) form.append('title', extra.title)
    if (extra.issuer) form.append('issuer', extra.issuer)
    if (extra.issuedYear) form.append('issuedYear', String(extra.issuedYear))
    return request<DossierDoc>('/student/dossier/documents', { method: 'POST', form })
  },
  deleteDossierDoc: (id: number) => request<void>(`/student/dossier/documents/${id}`, { method: 'DELETE' }),
  dossierFilePath: (id: number) => `/student/dossier/documents/${id}/file`,
  dossierExportPath: (parts: DossierPart[], format: DossierFormat) =>
    `/student/dossier/export${query({ parts: parts.join(','), format })}`,
}

// Chia sẻ hồ sơ giấy tờ: nhà tuyển dụng yêu cầu và xem, sinh viên đồng ý, từ chối, thu hồi
export const dossierShareApi = {
  forStudent: (studentId: number) => request<ShareView>(`/employer/dossier-shares/${studentId}`),
  request: (studentId: number, parts: DossierSharePart[]) =>
    request<ShareView>(`/employer/dossier-shares/${studentId}`, { method: 'POST', body: { parts } }),
  content: (studentId: number) => request<SharedDossier>(`/employer/dossier-shares/${studentId}/content`),
  filePath: (studentId: number, documentId: number) => `/employer/dossier-shares/${studentId}/documents/${documentId}/file`,
  forCompany: (companyId: number) => request<ShareView>(`/student/dossier-shares/${companyId}`),
  grant: (companyId: number, parts: DossierSharePart[]) =>
    request<ShareView>(`/student/dossier-shares/${companyId}/grant`, { method: 'POST', body: { parts } }),
  decline: (companyId: number) => request<ShareView>(`/student/dossier-shares/${companyId}/decline`, { method: 'POST' }),
  revoke: (companyId: number) => request<ShareView>(`/student/dossier-shares/${companyId}/revoke`, { method: 'POST' }),
}

export const chatApi = {
  conversations: () => request<Conversation[]>('/chat/conversations'),
  conversation: (id: number | string) => request<Conversation>(`/chat/conversations/${id}`),
  open: (applicationId: number) =>
    request<Conversation>('/chat/conversations', { method: 'POST', body: { applicationId } }),
  // after = mã tin cuối đã có: chỉ lấy tin mới hơn (hỏi định kỳ vài giây một lần)
  messages: (id: number | string, after = 0) =>
    request<ChatMessage[]>(`/chat/conversations/${id}/messages`, { params: { after } }),
  send: (id: number | string, content: string) =>
    request<ChatMessage>(`/chat/conversations/${id}/messages`, { method: 'POST', body: { content } }),
  unread: () => request<{ count: number }>('/chat/unread').then(r => r.count),
}

export const notificationApi = {
  list: (limit = 40) => request<AppNotification[]>('/notifications', { params: { limit } }),
  unread: () => request<{ count: number }>('/notifications/unread').then(r => r.count),
  readAll: () => request<void>('/notifications/read-all', { method: 'POST' }),
}

export const assistantApi = {
  status: () => request<{ available: boolean; remaining: number }>('/assistant/status'),
  // AI trả lời chậm hơn API thường nên cho chờ lâu hơn
  chat: (message: string) =>
    request<{ reply: string; remaining: number }>('/assistant/chat', { method: 'POST', body: { message }, timeoutMs: 90_000 }),
  reset: () => request<void>('/assistant/conversation', { method: 'DELETE' }),
}

export const notificationSettingsApi = {
  emailSetting: () => request<{ enabled: boolean; email: string | null }>('/notifications/email-setting'),
  setEmailSetting: (enabled: boolean) =>
    request<{ enabled: boolean; email: string | null }>('/notifications/email-setting', { method: 'PUT', body: { enabled } }),
}

export const ratingApi = {
  mine: (role: AccountRole = 'student') => request<MyServiceRating[]>(`/${role}/service-ratings/mine`),
  submit: (body: { service: ServiceKey; refKey: string | null; rating: number; comment: string | null }, role: AccountRole = 'student') =>
    request<MyServiceRating>(`/${role}/service-ratings`, { method: 'POST', body }),
}

export const deletionApi = {
  status: () => request<DeletionStatus>('/account/deletion'),
  sendOtp: (reason: string) => request<{ waitSeconds: number }>('/account/deletion/otp', { method: 'POST', body: { reason } }),
  confirm: (code: string, reason: string) => request<void>('/account/deletion/confirm', { method: 'POST', body: { code, reason } }),
}

export const supportApi = {
  messages: (after = 0) => request<SupportMessage[]>('/support/messages', { params: { after } }),
  send: (content: string) => request<SupportMessage>('/support/messages', { method: 'POST', body: { content } }),
}

export interface CandidateQuery {
  jobId?: number
  page: number
  size: number
}

export const employerApi = {
  profile: () => request<CompanyProfile>('/employer/profile'),
  updateProfile: (body: Omit<CompanyProfile, 'accountEmail' | 'verificationStatus' | 'rejectReason'>) =>
    request<CompanyProfile>('/employer/profile', { method: 'PUT', body }),
  dashboard: () => request<EmployerDashboard>('/employer/dashboard'),
  stats: () => request<EmployerStats>('/employer/stats'),
  jobs: () => request<MyJob[]>('/employer/jobs'),
  createJob: (body: JobCreateBody) => request<Job>('/employer/jobs', { method: 'POST', body }),
  job: (id: number | string) => request<JobEdit>(`/employer/jobs/${id}`),
  updateJob: (id: number, body: JobCreateBody) => request<Job>(`/employer/jobs/${id}`, { method: 'PUT', body }),
  closeJob: (id: number) => request<Job>(`/employer/jobs/${id}/close`, { method: 'POST' }),
  addJobImages: (id: number, files: { uri: string; name: string; type: string }[]) => {
    const form = new FormData()
    files.forEach(f => appendFile(form, 'images', f))
    return request<{ imageCount: number }>(`/employer/jobs/${id}/images`, { method: 'POST', form })
  },
  removeJobImage: (id: number, index: number) => request<{ imageCount: number }>(`/employer/jobs/${id}/images/${index}`, { method: 'DELETE' }),
  pricing: () => request<Pricing>('/employer/pricing'),
  feedback: () => request<Feedback[]>('/employer/feedback'),
  sendFeedback: (body: { kind: FeedbackKind; suggestedName: string | null; content: string }) =>
    request<Feedback>('/employer/feedback', { method: 'POST', body }),
  startPayment: (jobId: number) => request<PaymentInfo>(`/employer/jobs/${jobId}/payment`, { method: 'POST' }),
  startCandidatePass: () => request<PaymentInfo>('/employer/candidate-pass/payment', { method: 'POST' }),
  payment: (id: number) => request<PaymentInfo>(`/employer/payments/${id}`),
  payments: () => request<PaymentRow[]>('/employer/payments'),
  candidates: ({ jobId, page, size }: CandidateQuery) => request<CandidateSearch>('/employer/candidates', { params: { jobId, page, size } }),
  candidate: (id: number | string) => request<CandidateDetail>(`/employer/candidates/${id}`),
  candidateCvPath: (id: number) => `/employer/candidates/${id}/cv`,
  inviteCandidate: (id: number, jobId: number) =>
    request<CandidateDetail>(`/employer/candidates/${id}/invite`, { method: 'POST', body: { jobId } }),
  applicants: (jobId: number | string) =>
    request<{ job: Job; accepted: number; applicants: Applicant[] }>(`/employer/jobs/${jobId}/applications`),
  applicantCvPath: (applicationId: number) => `/employer/applications/${applicationId}/cv`,
  setStage: (applicationId: number, stage: ApplicationStage) =>
    request<unknown>(`/employer/applications/${applicationId}/stage`, { method: 'POST', body: { stage } }),
  inviteInterview: (applicationId: number, subject: string, content: string) =>
    request<unknown>(`/employer/applications/${applicationId}/interview-invite`, { method: 'POST', body: { subject, content } }),
  review: (applicationId: number, decision: Extract<ApplicationStatus, 'accepted' | 'rejected'>, feedback?: string) =>
    request<Applicant>(`/employer/applications/${applicationId}/review`, { method: 'POST', body: { decision, feedback } }),
}

/** Quản trị viên: dùng chung các đường /admin với trang web. */
export const adminApi = {
  dashboard: () => request<AdminDashboard>('/admin/dashboard'),
  users: (role: Role | undefined, q: string, status: string, page: number, size: number) =>
    request<AdminUserRow[]>('/admin/users', { params: { role, q: q || undefined, status: status || undefined, page, size } }),
  lockUser: (id: number, reason?: string) => request<void>(`/admin/users/${id}/lock`, { method: 'POST', body: { reason } }),
  unlockUser: (id: number) => request<void>(`/admin/users/${id}/unlock`, { method: 'POST' }),
  lockChat: (id: number, reason?: string) => request<void>(`/admin/users/${id}/chat-lock`, { method: 'POST', body: { reason } }),
  unlockChat: (id: number) => request<void>(`/admin/users/${id}/chat-unlock`, { method: 'POST' }),
  jobs: (status: JobStatus, page: number, size: number) => request<AdminReviewJob[]>('/admin/jobs', { params: { status, page, size } }),
  approveJob: (id: number) => request<Job>(`/admin/jobs/${id}/approve`, { method: 'POST' }),
  rejectJob: (id: number, reason: string) => request<Job>(`/admin/jobs/${id}/reject`, { method: 'POST', body: { reason } }),
  removeJob: (id: number, reason: string) => request<Job>(`/admin/jobs/${id}/remove`, { method: 'POST', body: { reason } }),
  verifyCompany: (id: number) => request<Company>(`/admin/companies/${id}/verify`, { method: 'POST' }),
  rejectCompany: (id: number, reason: string) => request<Company>(`/admin/companies/${id}/reject`, { method: 'POST', body: { reason } }),
  reports: (status: ReportStatus) => request<AdminJobReport[]>('/admin/reports', { params: { status } }),
  removeReportedJob: (id: number, note?: string) => request<void>(`/admin/reports/${id}/remove-job`, { method: 'POST', body: { note } }),
  dismissReport: (id: number, note?: string) => request<void>(`/admin/reports/${id}/dismiss`, { method: 'POST', body: { note } }),
  reviews: (state: 'pending' | 'removed' | 'kept') => request<AdminReview[]>('/admin/reviews', { params: { state } }),
  keepReview: (id: number, reason?: string) => request<AdminReview>(`/admin/reviews/${id}/keep`, { method: 'POST', body: { reason } }),
  hideReview: (id: number, reason?: string) => request<AdminReview>(`/admin/reviews/${id}/hide`, { method: 'POST', body: { reason } }),
  payments: (status?: AdminPaymentStatus) => request<AdminPaymentList>('/admin/payments', { params: { status } }),
  stats: (from: string, to: string) => request<AdminStats>('/admin/stats', { params: { from, to } }),
  categories: () => request<AdminCategoryRow[]>('/admin/categories'),
  createCategory: (name: string) => request<AdminCategoryRow>('/admin/categories', { method: 'POST', body: { name } }),
  renameCategory: (id: number, name: string) => request<AdminCategoryRow>(`/admin/categories/${id}`, { method: 'PUT', body: { name } }),
  deleteCategory: (id: number) => request<void>(`/admin/categories/${id}`, { method: 'DELETE' }),
  cities: () => request<AdminCityRow[]>('/admin/cities'),
  createCity: (name: string) => request<AdminCityRow>('/admin/cities', { method: 'POST', body: { name } }),
  renameCity: (id: number, name: string) => request<AdminCityRow>(`/admin/cities/${id}`, { method: 'PUT', body: { name } }),
  deleteCity: (id: number) => request<void>(`/admin/cities/${id}`, { method: 'DELETE' }),
  feedback: (status: FeedbackStatus) => request<AdminFeedback[]>('/admin/feedback', { params: { status } }),
  acceptFeedback: (id: number, body: { name?: string; note?: string }) => request<AdminFeedback>(`/admin/feedback/${id}/accept`, { method: 'POST', body }),
  declineFeedback: (id: number, note?: string) => request<AdminFeedback>(`/admin/feedback/${id}/decline`, { method: 'POST', body: { note } }),
  deletedAccounts: () => request<AdminDeletionRow[]>('/admin/deletion-requests'),
  serviceRatings: (service?: ServiceKey) => request<AdminServiceRatingOverview>('/admin/service-ratings', { params: { service } }),
  supportThreads: () => request<AdminSupportThread[]>('/admin/support/threads'),
  supportThread: (id: number | string) => request<AdminSupportThread>(`/admin/support/threads/${id}`),
  supportOpen: (userId: number) => request<AdminSupportThread>(`/admin/support/users/${userId}`, { method: 'POST' }),
  supportMessages: (id: number | string, after = 0) => request<AdminSupportMessage[]>(`/admin/support/threads/${id}/messages`, { params: { after } }),
  supportSend: (id: number | string, content: string) => request<AdminSupportMessage>(`/admin/support/threads/${id}/messages`, { method: 'POST', body: { content } }),
}
