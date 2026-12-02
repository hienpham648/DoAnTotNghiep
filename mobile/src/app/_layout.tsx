import { Stack, usePathname, useRootNavigationState, useRouter, type ErrorBoundaryProps } from 'expo-router'
import { useEffect } from 'react'
import { NavigationBar } from 'expo-navigation-bar'
import { StatusBar } from 'expo-status-bar'
import { Pressable, Text, View } from 'react-native'
import { SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context'
import AppHeader from '../components/AppHeader'
import { colors } from '../lib/theme'
import { useAuth } from '../lib/useAuth'

/** Màn hình bị lỗi khi hiển thị: lời báo dễ hiểu kèm nút thử lại, thay cho màn hình chữ lỗi mặc định của thư viện. */
export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 32, backgroundColor: colors.background }}>
      <Text style={{ fontSize: 18, fontWeight: '800', color: colors.text }}>Màn hình đang gặp trục trặc</Text>
      <Text style={{ color: colors.textMuted, textAlign: 'center' }}>Bạn thử lại giúp mình nhé.</Text>
      <Pressable onPress={() => void retry()} style={{ backgroundColor: colors.brand600, borderRadius: 12, paddingHorizontal: 24, paddingVertical: 12 }}>
        <Text style={{ color: '#fff', fontWeight: '700' }}>Thử lại</Text>
      </Pressable>
    </View>
  )
}

export default function RootLayout() {
  const { user } = useAuth()
  const pathname = usePathname()
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const navReady = !!useRootNavigationState()?.key
  // Tài khoản bị khóa: mọi màn hình đều chuyển về /locked (chỉ nhắn tin với quản trị viên); được mở khóa thì quay về
  useEffect(() => {
    if (!navReady) return
    if (user?.locked && pathname !== '/locked') router.replace('/locked')
    else if (!user?.locked && pathname === '/locked') router.replace('/')
  }, [navReady, user?.locked, pathname, router])

  return (
    // Thanh trạng thái (dải đen phủ lên) và dải nút điều hướng (chừa chỗ ở đây) đều nền đen
    <View style={{ flex: 1, backgroundColor: '#000', paddingBottom: insets.bottom }}>
      <SafeAreaInsetsContext.Provider value={{ top: insets.top, bottom: 0, left: 0, right: 0 }}>
      <StatusBar style="light" />
      <NavigationBar style="dark" />
      <Stack
        screenOptions={{
          header: props => <AppHeader {...props} />,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="login" options={{ title: 'Đăng nhập' }} />
        <Stack.Screen name="jobs/[id]" options={{ title: 'Chi tiết việc làm' }} />
        <Stack.Screen name="chat/[id]" options={{ title: 'Tin nhắn' }} />
        <Stack.Screen name="assistant" options={{ title: 'Trợ lý AI' }} />
        <Stack.Screen name="notifications" options={{ title: 'Thông báo' }} />
        <Stack.Screen name="profile" options={{ title: 'Hồ sơ của tôi' }} />
        <Stack.Screen name="dossier" options={{ title: 'Hồ sơ giấy tờ' }} />
        <Stack.Screen name="reviews" options={{ title: 'Đánh giá' }} />
        <Stack.Screen name="viewers" options={{ title: 'Lời mời và lượt xem hồ sơ' }} />
        <Stack.Screen name="companies/[id]" options={{ title: 'Nhà tuyển dụng' }} />
        <Stack.Screen name="register" options={{ title: 'Đăng ký' }} />
        <Stack.Screen name="forgot-password" options={{ title: 'Quên mật khẩu' }} />
        <Stack.Screen name="password" options={{ title: 'Đổi mật khẩu' }} />
        <Stack.Screen name="cv-builder" options={{ title: 'Tạo CV' }} />
        <Stack.Screen name="guide" options={{ title: 'Hướng dẫn sử dụng' }} />
        <Stack.Screen name="legal" options={{ title: 'Điều khoản sử dụng' }} />
        <Stack.Screen name="delete-account" options={{ title: 'Xóa tài khoản' }} />
        <Stack.Screen name="employer/job-form" options={{ title: 'Tin tuyển dụng' }} />
        <Stack.Screen name="employer/applicants/[id]" options={{ title: 'Ứng viên' }} />
        <Stack.Screen name="employer/candidate/[id]" options={{ title: 'Hồ sơ ứng viên' }} />
        <Stack.Screen name="employer/company" options={{ title: 'Hồ sơ doanh nghiệp' }} />
        <Stack.Screen name="employer/payments" options={{ title: 'Lịch sử thanh toán' }} />
        <Stack.Screen name="employer/stats" options={{ title: 'Theo dõi tuyển dụng' }} />
        <Stack.Screen name="employer/feedback" options={{ title: 'Góp ý' }} />
        <Stack.Screen name="admin/payments" options={{ title: 'Giao dịch và doanh thu' }} />
        <Stack.Screen name="admin/stats" options={{ title: 'Thống kê' }} />
        <Stack.Screen name="admin/categories" options={{ title: 'Ngành nghề và thành phố' }} />
        <Stack.Screen name="admin/feedback" options={{ title: 'Góp ý của nhà tuyển dụng' }} />
        <Stack.Screen name="admin/ratings" options={{ title: 'Đánh giá dịch vụ' }} />
        <Stack.Screen name="admin/deleted" options={{ title: 'Tài khoản đã xóa' }} />
        <Stack.Screen name="admin/support/index" options={{ title: 'Hỗ trợ người dùng' }} />
        <Stack.Screen name="admin/support/[id]" options={{ title: 'Hỗ trợ' }} />
        <Stack.Screen name="locked" options={{ headerShown: false, gestureEnabled: false }} />
      </Stack>
      </SafeAreaInsetsContext.Provider>
      {/* Dải đen phủ lên vùng thanh trạng thái (thanh tiêu đề vẫn tự chừa chỗ, nên không bị cao thêm) */}
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: insets.top, backgroundColor: '#000' }} />
    </View>
  )
}
