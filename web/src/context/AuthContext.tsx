import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { authApi } from '../lib/api'
import { session } from '../lib/session'
import type { CurrentUser } from '../types'

interface AuthValue {
  user: CurrentUser | null
  // Gọi API đăng nhập; ném lỗi (axios) nếu sai, trang đăng nhập tự hiển thị thông báo
  login: (email: string, password: string) => Promise<CurrentUser>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CurrentUser | null>(() => session.get()?.user ?? null)

  // Đồng bộ khi phiên đổi ở nơi khác (ví dụ làm mới token thất bại thì tự đăng xuất)
  useEffect(() => session.subscribe(s => setUser(s?.user ?? null)), [])

  return (
    <AuthContext.Provider value={{ user, login: authApi.login, logout: authApi.logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth phải dùng bên trong AuthProvider')
  return ctx
}
