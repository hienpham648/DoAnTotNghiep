import { Ionicons } from '@expo/vector-icons'
import { useEffect } from 'react'
import { FlatList, Pressable, RefreshControl, StyleSheet, Switch, Text, View } from 'react-native'
import { Center, ErrorBox, Loading, LoginPrompt } from '../components/ui'
import { notificationApi, notificationSettingsApi } from '../lib/api'
import { formatTime } from '../lib/format'
import { openLink } from '../lib/links'
import { colors } from '../lib/theme'
import { clearNotifications, refreshUnread } from '../lib/unread'
import { useApi } from '../lib/useApi'
import { useAuth } from '../lib/useAuth'

/** Thông báo của tài khoản (đơn được nhận, lời mời, tin nhắn...). Mở màn hình này là đã xem hết. */
export default function NotificationsScreen() {
  const { user } = useAuth()
  if (!user) return <LoginPrompt title="Hãy đăng nhập để xem thông báo" />
  if (user.role === 'admin') return <Center><Text style={{ color: colors.textMuted }}>Quản trị viên dùng trang web.</Text></Center>
  return <List />
}

/** Có gửi email khi có việc quan trọng không (người dùng tự bật, tắt). */
function EmailSetting() {
  const setting = useApi(() => notificationSettingsApi.emailSetting(), [])
  if (!setting.data) return null
  const on = setting.data.enabled
  return (
    <View style={styles.setting}>
      <View style={{ flex: 1 }}>
        <Text style={styles.title}>Gửi email khi có việc quan trọng</Text>
        {setting.data.email ? <Text style={styles.time}>{setting.data.email}</Text> : null}
      </View>
      <Switch value={on} trackColor={{ true: colors.brand600 }}
        onValueChange={v => {
          setting.setData(prev => (prev ? { ...prev, enabled: v } : prev))
          void notificationSettingsApi.setEmailSetting(v).catch(() => setting.setData(prev => (prev ? { ...prev, enabled: !v } : prev)))
        }} />
    </View>
  )
}

function List() {
  const list = useApi(() => notificationApi.list(), [])
  // Chỉ đánh dấu đã xem sau khi danh sách đã hiện (để vẫn thấy tin nào mới)
  useEffect(() => {
    if (list.data?.some(n => !n.read)) {
      // Dấu đỏ ở thanh tab và trang Tài khoản mất ngay, máy chủ ghi nhận đã đọc ở nền
      clearNotifications()
      void notificationApi.readAll().then(() => refreshUnread()).catch(() => undefined)
    }
  }, [list.data])

  if (list.loading && !list.data) return <Loading />
  if (list.error && !list.data) return <ErrorBox message={list.error} onRetry={list.reload} />
  return (
    <FlatList
      data={list.data ?? []}
      keyExtractor={n => String(n.id)}
      ListHeaderComponent={<EmailSetting />}
      refreshControl={<RefreshControl refreshing={false} onRefresh={() => void list.reload()} colors={[colors.brand600]} />}
      ListEmptyComponent={<Text style={styles.empty}>Chưa có thông báo nào.</Text>}
      renderItem={({ item }) => (
        <Pressable style={[styles.row, !item.read && { backgroundColor: colors.brand50 }]} onPress={() => openLink(item.link, item.type)}>
          <Ionicons name="notifications-outline" size={22} color={colors.brand600} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[styles.title, !item.read && { fontWeight: '800' }]}>{item.title}</Text>
            {item.body ? <Text style={styles.body}>{item.body}</Text> : null}
            <Text style={styles.time}>{formatTime(item.createdAt)}</Text>
          </View>
        </Pressable>
      )}
    />
  )
}

const styles = StyleSheet.create({
  setting: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, backgroundColor: colors.card, borderBottomWidth: 1, borderBottomColor: colors.divider },
  empty: { textAlign: 'center', color: colors.textMuted, padding: 32 },
  row: { flexDirection: 'row', gap: 12, padding: 16, backgroundColor: colors.card, borderBottomWidth: 1, borderBottomColor: colors.divider },
  title: { fontSize: 15, fontWeight: '600', color: colors.text },
  body: { fontSize: 14, color: colors.textMuted, lineHeight: 20 },
  time: { fontSize: 12, color: colors.textMuted },
})
