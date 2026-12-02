import { Ionicons } from '@expo/vector-icons'
import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import Avatar from '../../components/Avatar'
import ThemeRow from '../../components/ThemeRow'
import { avatarApi, pickAvatar } from '../../lib/avatar'
import { useApi } from '../../lib/useApi'
import { useUnreadCounts } from '../../lib/unread'
import { LoginPrompt, MenuRow } from '../../components/ui'
import { notificationApi, errorMessage } from '../../lib/api'
import { authApi } from '../../lib/api'
import { colors } from '../../lib/theme'
import { useAuth } from '../../lib/useAuth'

/** Trang Tài khoản: thông tin người dùng và các lối vào theo vai trò (sinh viên: hồ sơ, giấy tờ; nhà tuyển dụng: hồ sơ doanh nghiệp, thanh toán). */
export default function AccountScreen() {
  const { user } = useAuth()
  const unread = useUnreadCounts().notif

  if (!user) {
    return (
      <View style={{ flex: 1 }}>
        <LoginPrompt />
        <View style={[styles.menu, { marginBottom: 24 }]}><ThemeRow /></View>
      </View>
    )
  }
  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
      <View style={styles.card}>
        {user.id != null && user.role !== 'admin' && <EditableAvatar id={user.id} role={user.role === 'employer' ? 'employer' : 'student'} />}
        <View style={{ flex: 1 }}>
          <Text style={styles.name} numberOfLines={1}>{user.name}</Text>
          <Text style={styles.email} numberOfLines={1}>{user.email}</Text>
        </View>
      </View>
      {user.role === 'admin' ? (
        <View style={styles.menu}>
          <MenuRow icon="stats-chart-outline" label="Thống kê" onPress={() => router.push('/admin/stats')} />
          <MenuRow icon="receipt-outline" label="Giao dịch và doanh thu" onPress={() => router.push('/admin/payments')} />
          <MenuRow icon="chatbubbles-outline" label="Hỗ trợ người dùng" onPress={() => router.push('/admin/support')} />
          <MenuRow icon="list-outline" label="Ngành nghề và thành phố" onPress={() => router.push('/admin/categories')} />
          <MenuRow icon="bulb-outline" label="Góp ý của nhà tuyển dụng" onPress={() => router.push('/admin/feedback')} />
          <MenuRow icon="star-half-outline" label="Đánh giá dịch vụ" onPress={() => router.push('/admin/ratings')} />
          <MenuRow icon="person-remove-outline" label="Tài khoản đã xóa" onPress={() => router.push('/admin/deleted')} />
          <MenuRow icon="key-outline" label="Đổi mật khẩu" onPress={() => router.push('/password')} />
        </View>
      ) : user.role === 'employer' ? (
        <View style={styles.menu}>
          <MenuRow icon="business-outline" label="Hồ sơ doanh nghiệp" onPress={() => router.push('/employer/company')} />
          <MenuRow icon="bar-chart-outline" label="Theo dõi tuyển dụng" onPress={() => router.push('/employer/stats')} />
          <MenuRow icon="receipt-outline" label="Lịch sử thanh toán" onPress={() => router.push('/employer/payments')} />
          <MenuRow icon="star-outline" label="Đánh giá" onPress={() => router.push('/reviews')} />
          <MenuRow icon="notifications-outline" label="Thông báo" badge={unread} onPress={() => router.push('/notifications')} />
          <MenuRow icon="sparkles-outline" label="Trợ lý AI" onPress={() => router.push('/assistant')} />
          <MenuRow icon="bulb-outline" label="Góp ý" onPress={() => router.push('/employer/feedback')} />
          <MenuRow icon="key-outline" label="Đổi mật khẩu" onPress={() => router.push('/password')} />
        </View>
      ) : (
        <View style={styles.menu}>
          <MenuRow icon="person-circle-outline" label="Hồ sơ của tôi" onPress={() => router.push('/profile')} />
          <MenuRow icon="document-text-outline" label="Tạo CV" onPress={() => router.push('/cv-builder')} />
          <MenuRow icon="folder-open-outline" label="Hồ sơ giấy tờ" onPress={() => router.push('/dossier')} />
          <MenuRow icon="star-outline" label="Đánh giá" onPress={() => router.push('/reviews')} />
          <MenuRow icon="eye-outline" label="Lời mời và lượt xem hồ sơ" onPress={() => router.push('/viewers')} />
          <MenuRow icon="notifications-outline" label="Thông báo" badge={unread} onPress={() => router.push('/notifications')} />
          <MenuRow icon="sparkles-outline" label="Trợ lý AI" onPress={() => router.push('/assistant')} />
          <MenuRow icon="key-outline" label="Đổi mật khẩu" onPress={() => router.push('/password')} />
        </View>
      )}
      <View style={[styles.menu, { marginTop: 16 }]}>
        <ThemeRow />
        <MenuRow icon="help-circle-outline" label="Hướng dẫn sử dụng" onPress={() => router.push(user.role === 'employer' ? '/guide?audience=employer' : '/guide')} />
        <MenuRow icon="reader-outline" label="Điều khoản sử dụng" onPress={() => router.push('/legal?doc=terms')} />
        <MenuRow icon="shield-checkmark-outline" label="Chính sách bảo mật" onPress={() => router.push('/legal?doc=privacy')} />
      </View>
      <View style={[styles.menu, { marginTop: 16 }]}>
        {user.role !== 'admin' && <MenuRow icon="trash-outline" label="Xóa tài khoản" danger onPress={() => router.push('/delete-account')} />}
        <MenuRow icon="log-out-outline" label="Đăng xuất" danger onPress={() => void authApi.logout()} />
      </View>
    </ScrollView>
  )
}

/** Ảnh đại diện của mình: bấm để chụp, chọn từ thư viện hoặc dùng lại hình mặc định. Có hiệu lực ngay ở mọi chỗ. */
function EditableAvatar({ id, role }: { id: number; role: 'student' | 'employer' }) {
  const state = useApi(() => avatarApi.state(), [])
  const [busy, setBusy] = useState(false)

  async function run(action: () => Promise<{ custom: boolean }>) {
    setBusy(true)
    try {
      state.setData(await action())
    } catch (e) {
      Alert.alert('Không đổi được ảnh', errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  async function choose(source: 'camera' | 'gallery') {
    try {
      const f = await pickAvatar(source)
      if (f) await run(() => avatarApi.upload(id, f))
    } catch (e) {
      Alert.alert('Không đổi được ảnh', errorMessage(e))
    }
  }

  function open() {
    Alert.alert('Ảnh đại diện', 'Ảnh được cắt thành hình vuông.', [
      { text: 'Chụp ảnh', onPress: () => void choose('camera') },
      { text: 'Chọn từ thư viện', onPress: () => void choose('gallery') },
      ...(state.data?.custom ? [{ text: 'Dùng hình mặc định', onPress: () => void run(() => avatarApi.remove(id)) }] : []),
    ], { cancelable: true })
  }

  return (
    <Pressable onPress={open} disabled={busy} accessibilityLabel="Đổi ảnh đại diện">
      <Avatar userId={id} size={64} role={role} />
      <View style={styles.edit}>
        {busy ? <ActivityIndicator size="small" color="#fff" /> : <Ionicons name="camera" size={13} color="#fff" />}
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  edit: { position: 'absolute', right: -4, bottom: -4, width: 24, height: 24, borderRadius: 12, backgroundColor: colors.brand600, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.card },
  card: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.card, margin: 16, padding: 16, borderRadius: 12, borderWidth: 1, borderColor: colors.border },
  avatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.brand50, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 17, fontWeight: '700', color: colors.text },
  email: { fontSize: 14, color: colors.textMuted, marginTop: 2 },
  menu: { backgroundColor: colors.card, marginHorizontal: 16, borderRadius: 12, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  note: { margin: 16, color: colors.textMuted, fontSize: 14, lineHeight: 20 },
})
