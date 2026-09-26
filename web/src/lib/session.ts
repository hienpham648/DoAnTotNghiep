import type { CurrentUser } from '../types'

// Lưu phiên đăng nhập (token + thông tin người dùng) ở localStorage để tải lại trang không bị đăng xuất.
// Ghi chú khi bảo vệ: localStorage đơn giản nhưng dễ bị đọc nếu web dính lỗi XSS;
// cách an toàn hơn là cookie httpOnly, có thể nâng cấp sau.
const KEY = 'viecsv.session'

export interface Session {
  accessToken: string
  refreshToken: string
  user: CurrentUser
}

type Listener = (session: Session | null) => void
const listeners = new Set<Listener>()

let current: Session | null = (() => {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as Session) : null
  } catch {
    return null
  }
})()

// Người dùng tự bấm "Đăng xuất" (khác với hết phiên): trang cần đăng nhập đưa về trang chủ thay vì trang đăng nhập.
// Đăng nhập lại thì xóa dấu.
let manualLogout = false

export const session = {
  get: () => current,
  markManualLogout() {
    manualLogout = true
  },
  wasManualLogout: () => manualLogout,
  set(next: Session | null) {
    current = next
    if (next) manualLogout = false
    try {
      if (next) localStorage.setItem(KEY, JSON.stringify(next))
      else localStorage.removeItem(KEY)
    } catch {
      // Trình duyệt chặn localStorage: phiên chỉ sống đến khi tải lại trang
    }
    listeners.forEach(fn => fn(next))
  },
  // Cập nhật thông tin hiển thị (ví dụ đổi tên trong hồ sơ) mà không cần đăng nhập lại
  updateUser(patch: Partial<CurrentUser>) {
    if (current) session.set({ ...current, user: { ...current.user, ...patch } })
  },
  // Được báo khi phiên thay đổi (ví dụ làm mới token thất bại thì tự đăng xuất)
  subscribe(fn: Listener) {
    listeners.add(fn)
    return () => {
      listeners.delete(fn)
    }
  },
}
