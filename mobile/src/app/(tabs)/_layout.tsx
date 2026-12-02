import { Ionicons } from '@expo/vector-icons'
import { router } from 'expo-router'
import { Tabs } from 'expo-router/tabs'
import { useEffect } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { refreshUnread, resetUnread, useUnreadCounts } from '../../lib/unread'
import AppHeader from '../../components/AppHeader'
import type { IconName } from '../../components/ui'
import { colors } from '../../lib/theme'
import { useAuth } from '../../lib/useAuth'

/** Số tin nhắn và thông báo chưa đọc: hỏi lại máy chủ mỗi 30 giây khi đã đăng nhập, và ngay khi đọc xong (kho dùng chung). */
function useUnread(enabled: boolean) {
  const counts = useUnreadCounts()
  useEffect(() => {
    if (!enabled) {
      resetUnread()
      return
    }
    void refreshUnread()
    const t = setInterval(() => void refreshUnread(), 30_000)
    return () => clearInterval(t)
  }, [enabled])
  return counts
}

/** Biểu tượng cho thanh tab (màu do thanh tab truyền vào). */
function icon(name: IconName) {
  return ({ color, size }: { color: unknown; size: number }) => <Ionicons name={name} size={size} color={color as string} />
}

function HeaderActions({ student, unread }: { student: boolean; unread: number }) {
  if (!student) {
    return (
      <Pressable onPress={() => router.push('/login')} hitSlop={10} style={{ marginRight: 16 }}>
        <Text style={styles.headerLink}>Đăng nhập</Text>
      </Pressable>
    )
  }
  return (
    <View style={styles.actions}>
      <Pressable onPress={() => router.push('/assistant')} hitSlop={10} accessibilityLabel="Trợ lý AI">
        <Ionicons name="sparkles-outline" size={24} color="#fff" />
      </Pressable>
      <Pressable onPress={() => router.push('/notifications')} hitSlop={10} accessibilityLabel="Thông báo">
        <Ionicons name="notifications-outline" size={24} color="#fff" />
        {unread > 0 && <View style={styles.dot}><Text style={styles.dotText}>{unread > 9 ? '9+' : unread}</Text></View>}
      </Pressable>
    </View>
  )
}

export default function TabsLayout() {
  const { user } = useAuth()
  const student = user?.role === 'student'
  const employer = user?.role === 'employer'
  const admin = user?.role === 'admin'
  const signedIn = student || employer
  const counts = useUnread(signedIn)

  return (
    <Tabs
      screenOptions={{
        header: props => <AppHeader {...props} />,
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.border },
        tabBarActiveTintColor: colors.brand600,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        headerRight: () => (admin ? null : <HeaderActions student={signedIn} unread={counts.notif} />),
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      {admin ? (
        <Tabs.Screen name="index" options={{ title: 'Tổng quan quản trị', tabBarLabel: 'Tổng quan', tabBarIcon: icon('speedometer-outline') }} />
      ) : employer ? (
        <Tabs.Screen name="index" options={{ title: 'Tổng quan', tabBarLabel: 'Tổng quan', tabBarIcon: icon('grid-outline') }} />
      ) : (
        <Tabs.Screen name="index" options={{ title: 'ViệcSV', tabBarLabel: 'Việc làm', tabBarIcon: icon('briefcase-outline') }} />
      )}
      {admin ? (
        <Tabs.Screen name="near" options={{ title: 'Duyệt tin tuyển dụng', tabBarLabel: 'Duyệt tin', tabBarIcon: icon('checkmark-done-outline') }} />
      ) : employer ? (
        <Tabs.Screen name="near" options={{ title: 'Tin tuyển dụng', tabBarLabel: 'Tin của tôi', tabBarIcon: icon('briefcase-outline') }} />
      ) : (
        <Tabs.Screen name="near" options={{ title: 'Việc làm quanh bạn', tabBarLabel: 'Quanh bạn', tabBarIcon: icon('location-outline') }} />
      )}
      {admin ? (
        <Tabs.Screen name="mine" options={{ title: 'Người dùng', tabBarLabel: 'Người dùng', tabBarIcon: icon('people-outline') }} />
      ) : employer ? (
        <Tabs.Screen name="mine" options={{ title: 'Tìm ứng viên', tabBarLabel: 'Ứng viên', tabBarIcon: icon('people-outline') }} />
      ) : (
        <Tabs.Screen name="mine" options={{ title: 'Việc của tôi', tabBarLabel: 'Của tôi', tabBarIcon: icon('document-text-outline') }} />
      )}
      {admin ? (
        <Tabs.Screen name="messages" options={{ title: 'Báo cáo cần xử lý', tabBarLabel: 'Báo cáo', tabBarIcon: icon('flag-outline') }} />
      ) : (
        <Tabs.Screen name="messages" options={{ title: 'Tin nhắn', tabBarLabel: 'Tin nhắn', tabBarBadge: counts.chat > 0 ? counts.chat : undefined, tabBarIcon: icon('chatbubble-ellipses-outline') }} />
      )}
      <Tabs.Screen name="account" options={{ title: 'Tài khoản', tabBarLabel: 'Tài khoản', tabBarIcon: icon('person-outline') }} />
    </Tabs>
  )
}

const styles = StyleSheet.create({
  headerLink: { color: '#fff', fontWeight: '600', fontSize: 14 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 18, marginRight: 16 },
  dot: { position: 'absolute', top: -6, right: -8, backgroundColor: colors.danger, borderRadius: 9, minWidth: 18, height: 18, paddingHorizontal: 4, alignItems: 'center', justifyContent: 'center' },
  dotText: { color: '#fff', fontSize: 11, fontWeight: '700' },
})
