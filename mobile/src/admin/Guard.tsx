import type { ReactNode } from 'react'
import { Text } from 'react-native'
import { Center, LoginPrompt } from '../components/ui'
import { colors } from '../lib/theme'
import { useAuth } from '../lib/useAuth'

/** Chỉ tài khoản quản trị viên đã đăng nhập mới thấy nội dung bên trong. */
export function AdminOnly({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  if (!user) return <LoginPrompt />
  if (user.role !== 'admin') return <Center><Text style={{ color: colors.textMuted }}>Chức năng này dành cho quản trị viên.</Text></Center>
  return <>{children}</>
}
