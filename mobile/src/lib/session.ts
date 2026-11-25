import * as SecureStore from 'expo-secure-store'
import type { CurrentUser } from './types'

// Phiên đăng nhập (token và thông tin người dùng) lưu trong kho an toàn của điện thoại (Keystore trên Android),
// khác web dùng localStorage. Mở lại app vẫn còn đăng nhập.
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
    const raw = SecureStore.getItem(KEY)
    return raw ? (JSON.parse(raw) as Session) : null
  } catch {
    return null
  }
})()

export const session = {
  get: () => current,
  set(next: Session | null) {
    current = next
    try {
      if (next) SecureStore.setItem(KEY, JSON.stringify(next))
      else void SecureStore.deleteItemAsync(KEY).catch(() => undefined)
    } catch {
      // Không ghi được vào kho an toàn: phiên chỉ sống đến khi tắt app
    }
    listeners.forEach(fn => fn(next))
  },
  subscribe(fn: Listener) {
    listeners.add(fn)
    return () => {
      listeners.delete(fn)
    }
  },
}
