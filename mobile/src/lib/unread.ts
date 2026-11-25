import { useSyncExternalStore } from 'react'
import { chatApi, notificationApi } from './api'

// Số tin nhắn và thông báo chưa đọc, dùng chung cho dấu đỏ ở thanh tab, trang Tài khoản và các màn hình đọc.
// Đọc xong thì gọi refreshUnread (hoặc clearNotifications) để dấu đỏ mất ngay, không phải chờ lần hỏi định kỳ.
interface Counts {
  chat: number
  notif: number
}

let counts: Counts = { chat: 0, notif: 0 }
const listeners = new Set<() => void>()

function set(next: Counts) {
  if (next.chat === counts.chat && next.notif === counts.notif) return
  counts = next
  listeners.forEach(fn => fn())
}

function subscribe(fn: () => void) {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}

/** Hỏi lại máy chủ số chưa đọc. */
export async function refreshUnread() {
  const [chat, notif] = await Promise.all([chatApi.unread().catch(() => counts.chat), notificationApi.unread().catch(() => counts.notif)])
  set({ chat, notif })
}

/** Đã mở xem thông báo: dấu đỏ thông báo mất ngay. */
export function clearNotifications() {
  set({ ...counts, notif: 0 })
}

/** Đăng xuất thì xóa số cũ. */
export function resetUnread() {
  set({ chat: 0, notif: 0 })
}

export function useUnreadCounts() {
  return useSyncExternalStore(subscribe, () => counts)
}
