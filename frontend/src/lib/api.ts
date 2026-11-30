import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios'
import type { CurrentUser, Role } from '../types'
import { session } from './session'

// Địa chỉ gốc của API. Chạy trên máy để trống: lời gọi đi qua /api và Vite chuyển tiếp sang http://localhost:8080.
// Triển khai web trên Vercel, backend ở máy khác thì đặt VITE_API_URL=https://api.<tên miền> (không có dấu / ở cuối)
export const API_ORIGIN = ((import.meta.env.VITE_API_URL as string | undefined) ?? '').replace(/\/+$/, '')
export const API_BASE = `${API_ORIGIN}/api`
export const api = axios.create({ baseURL: API_BASE })

export interface ApiError {
  message?: string
  code?: string
}

const GENERIC_ERROR = 'Có lỗi xảy ra, vui lòng thử lại.'

// Thông báo do web hoặc hệ thống viết cho người dùng đều có dấu tiếng Việt. Chữ không có dấu là lỗi gốc của
// trình duyệt hay thư viện ("Failed to fetch", "Request failed with status code 500"), không đưa lên màn hình.
const isForUser = (text: unknown): text is string => typeof text === 'string' && /[À-ỹ]/.test(text)

/** Câu báo lỗi để hiện cho người dùng, lấy từ { "message": "...", "code": "..." } hệ thống trả về. */
export function errorMessage(err: unknown, fallback = GENERIC_ERROR): string {
  if (axios.isAxiosError(err)) {
    const message = (err.response?.data as ApiError | undefined)?.message
    if (isForUser(message)) return message
    if (!err.response) return 'Không kết nối được hệ thống. Vui lòng thử lại sau ít phút.'
    if (err.response.status === 429) return 'Bạn thao tác quá nhanh. Vui lòng chờ một lát rồi thử lại.'
    if ([502, 503, 504].includes(err.response.status)) return 'Hệ thống đang bận, vui lòng thử lại sau ít phút.'
    return fallback
  }
  return err instanceof Error && isForUser(err.message) ? err.message : fallback
}

export function errorCode(err: unknown): string | undefined {
  return axios.isAxiosError(err) ? (err.response?.data as ApiError | undefined)?.code : undefined
}

// ---------------------------------------------------------------------
// Gắn access token vào mọi yêu cầu, tự làm mới khi token hết hạn
// ---------------------------------------------------------------------
api.interceptors.request.use(config => {
  const s = session.get()
  if (s) config.headers.Authorization = `Bearer ${s.accessToken}`
  return config
})

// Chỉ làm mới một lần dù nhiều yêu cầu cùng hết hạn, vì backend thu hồi mọi phiên
// nếu một refresh token bị dùng hai lần
let refreshing: Promise<void> | null = null

async function refreshSession() {
  const s = session.get()
  if (!s) throw new Error('Chưa đăng nhập')
  try {
    const { data } = await axios.post<TokenResponse>(`${API_BASE}/auth/refresh`, { refreshToken: s.refreshToken })
    session.set(toSession(data))
  } catch (err) {
    session.set(null)
    throw err
  }
}

/** Còn bao nhiêu mili giây nữa thì access token hết hạn (đọc thẳng từ token, không gọi server); lỗi đọc coi như đã hết. */
function msUntilExpiry(token: string): number {
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))) as { exp?: number }
    return (payload.exp ?? 0) * 1000 - Date.now()
  } catch {
    return 0
  }
}

/**
 * Access token còn dùng được, tự làm mới nếu sắp hết hạn (dưới 30 giây). Trả null nếu đã đăng xuất hoặc làm mới thất bại.
 * WebSocket không đi qua bộ tự làm mới của axios nên cần hàm này mỗi lần (kết nối lại) để gửi token đúng.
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

const NO_RETRY = ['/auth/login', '/auth/refresh', '/auth/logout']

api.interceptors.response.use(undefined, async (err: AxiosError) => {
  // Quản trị viên vừa khóa tài khoản: đánh dấu để web chuyển sang trang "Tài khoản bị khóa"
  if (err.response?.status === 403 && (err.response.data as { code?: string } | undefined)?.code === 'ACCOUNT_LOCKED') {
    if (session.get() && !session.get()!.user.locked) session.updateUser({ locked: true })
    throw err
  }
  // Vừa bị khóa nhắn tin với quản trị viên: đánh dấu để khung liên hệ thay ô nhập bằng thông báo
  if (err.response?.status === 403 && (err.response.data as { code?: string } | undefined)?.code === 'CHAT_LOCKED') {
    if (session.get() && !session.get()!.user.chatLocked) session.updateUser({ chatLocked: true })
    throw err
  }
  const config = err.config as (InternalAxiosRequestConfig & { _retried?: boolean }) | undefined
  const canRetry = err.response?.status === 401 && config && !config._retried
    && session.get() && !NO_RETRY.some(p => config.url?.startsWith(p))
  if (!canRetry) throw err

  config._retried = true
  refreshing ??= refreshSession().finally(() => { refreshing = null })
  await refreshing
  return api(config)
})

// ---------------------------------------------------------------------
// API xác thực
// ---------------------------------------------------------------------
export interface OtpSentResponse {
  email: string
  resendAfterSeconds: number
}

interface TokenResponse {
  accessToken: string
  refreshToken: string
  expiresIn: number
  user: {
    id: number; email: string; role: Role; name: string; locked: boolean; lockReason: string | null
    chatLocked: boolean; chatLockReason: string | null
  }
}

function toSession(data: TokenResponse) {
  const { user } = data
  const current: CurrentUser = {
    id: user.id, name: user.name, email: user.email, role: user.role, locked: user.locked, lockReason: user.lockReason,
    chatLocked: user.chatLocked, chatLockReason: user.chatLockReason,
  }
  return { accessToken: data.accessToken, refreshToken: data.refreshToken, user: current }
}

export const authApi = {
  register: (body: { role: 'student' | 'employer'; name: string; email: string; phone: string; password: string; acceptTerms: boolean }) =>
    api.post<OtpSentResponse>('/auth/register', body).then(r => r.data),
  verifyEmail: (body: { email: string; code: string }) =>
    api.post<{ message: string }>('/auth/verify-email', body).then(r => r.data),
  resendOtp: (email: string) =>
    api.post<OtpSentResponse>('/auth/resend-otp', { email }).then(r => r.data),
  forgotPassword: (email: string) =>
    api.post<OtpSentResponse>('/auth/forgot-password', { email }).then(r => r.data),
  // Nhập đúng mã thì nhận "vé" đổi mật khẩu (hạn 10 phút) dùng cho bước đặt mật khẩu mới
  verifyResetCode: (body: { email: string; code: string }) =>
    api.post<{ resetToken: string; expiresIn: number }>('/auth/forgot-password/verify', body).then(r => r.data),
  resetPassword: (body: { resetToken: string; newPassword: string }) =>
    api.post<{ message: string }>('/auth/reset-password', body).then(r => r.data),
  // Đổi mật khẩu khi đang đăng nhập; backend cấp phiên mới cho máy này, các máy khác bị đăng xuất
  async changePassword(currentPassword: string, newPassword: string) {
    const { data } = await api.post<TokenResponse>('/auth/change-password', { currentPassword, newPassword })
    session.set(toSession(data))
  },
  async login(email: string, password: string) {
    const { data } = await api.post<TokenResponse>('/auth/login', { email, password })
    const next = toSession(data)
    session.set(next)
    return next.user
  },
  // Thông tin tài khoản mới nhất (trang "Tài khoản bị khóa" hỏi định kỳ để biết đã được mở khóa chưa)
  me: () => api.get<TokenResponse['user']>('/auth/me').then(r => r.data),
  async logout() {
    const s = session.get()
    session.set(null)
    // Báo backend thu hồi phiên; lỗi mạng cũng không sao vì phía web đã xóa token
    if (s) await api.post('/auth/logout', { refreshToken: s.refreshToken }).catch(() => undefined)
  },
}
