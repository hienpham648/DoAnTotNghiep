import { useSyncExternalStore } from 'react'
import { authApi } from './api'
import { session } from './session'

/** Người dùng đang đăng nhập (null nếu chưa), tự cập nhật khi đăng nhập, đăng xuất hoặc hết phiên. */
export function useAuth() {
  const s = useSyncExternalStore(session.subscribe, session.get)
  return { user: s?.user ?? null, login: authApi.login, logout: authApi.logout }
}
