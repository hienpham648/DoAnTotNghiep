import type { ReactNode } from 'react'
import { Text } from 'react-native'
import { Center, LoginPrompt } from '../components/ui'
import { colors } from '../lib/theme'
import { useAuth } from '../lib/useAuth'

/** Chỉ tài khoản nhà tuyển dụng đã đăng nhập mới thấy nội dung bên trong. */
export function EmployerOnly({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  if (!user) return <LoginPrompt />
  if (user.role !== 'employer') return <Center><Text style={{ color: colors.textMuted }}>Chức năng này dành cho tài khoản nhà tuyển dụng.</Text></Center>
  return <>{children}</>
}
