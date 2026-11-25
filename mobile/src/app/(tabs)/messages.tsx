import { router } from 'expo-router'
import { useCallback, useEffect } from 'react'
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native'
import Avatar from '../../components/Avatar'
import { Center, ErrorBox, Loading, LoginPrompt } from '../../components/ui'
import { chatApi } from '../../lib/api'
import { formatTime } from '../../lib/format'
import { colors } from '../../lib/theme'
import { refreshUnread } from '../../lib/unread'
import { useApi, useReloadOnFocus } from '../../lib/useApi'
import { useAuth } from '../../lib/useAuth'

/** Danh sách cuộc trò chuyện với nhà tuyển dụng (mỗi đơn ứng tuyển một cuộc). */
export default function MessagesScreen() {
  const { user } = useAuth()
  if (!user) return <LoginPrompt title="Hãy đăng nhập để nhắn tin" />
  if (user.role === 'admin') return <Center><Text style={{ color: colors.textMuted }}>Quản trị viên dùng trang web.</Text></Center>
  return <Conversations employer={user.role === 'employer'} />
}

function Conversations({ employer }: { employer: boolean }) {
  const list = useApi(() => chatApi.conversations(), [])
  const reload = list.reload
  useReloadOnFocus(() => { void reload(); void refreshUnread() })
  // Hỏi lại mỗi 10 giây để thấy tin mới
  useEffect(() => {
    const t = setInterval(() => void reload(), 10_000)
    return () => clearInterval(t)
  }, [reload])
  const onRefresh = useCallback(() => void reload(), [reload])

  if (list.loading && !list.data) return <Loading />
  if (list.error && !list.data) return <ErrorBox message={list.error} onRetry={reload} />
  return (
    <FlatList
      data={list.data ?? []}
      keyExtractor={c => String(c.id)}
      refreshControl={<RefreshControl refreshing={false} onRefresh={onRefresh} colors={[colors.brand600]} />}
      ListEmptyComponent={<Text style={styles.empty}>{employer ? 'Chưa có cuộc trò chuyện nào. Sinh viên đã ứng tuyển nhắn tin cho bạn, hoặc bạn chủ động nhắn sau khi tuyển một ứng viên, tại đây.' : 'Chưa có cuộc trò chuyện nào. Sau khi ứng tuyển, bạn nhắn tin với nhà tuyển dụng tại đây.'}</Text>}
      renderItem={({ item }) => (
        <Pressable style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surfaceAlt }]} onPress={() => router.push(`/chat/${item.id}`)}>
          <Avatar userId={item.partnerId} size={46} role={employer ? 'student' : 'employer'} />
          <View style={{ flex: 1 }}>
            <View style={styles.top}>
              <Text style={styles.name} numberOfLines={1}>{item.partnerName}</Text>
              {item.lastMessageAt && <Text style={styles.time}>{formatTime(item.lastMessageAt)}</Text>}
            </View>
            <Text style={styles.topic} numberOfLines={1}>{item.topic}</Text>
            <Text style={[styles.last, item.unread > 0 && { color: colors.text, fontWeight: '700' }]} numberOfLines={1}>
              {item.lastMessage ? `${item.lastFromMe ? 'Bạn: ' : ''}${item.lastMessage}` : 'Chưa có tin nhắn'}
            </Text>
          </View>
          {item.unread > 0 && <View style={styles.badge}><Text style={styles.badgeText}>{item.unread}</Text></View>}
        </Pressable>
      )}
    />
  )
}

const styles = StyleSheet.create({
  empty: { textAlign: 'center', color: colors.textMuted, padding: 32, lineHeight: 20 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 14, backgroundColor: colors.card, borderBottomWidth: 1, borderBottomColor: colors.divider },
  avatar: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.brand50, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 18, fontWeight: '700', color: colors.brand700 },
  top: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  name: { flex: 1, fontSize: 16, fontWeight: '700', color: colors.text },
  time: { fontSize: 12, color: colors.textMuted },
  topic: { fontSize: 13, color: colors.brand700, marginTop: 1 },
  last: { fontSize: 14, color: colors.textMuted, marginTop: 2 },
  badge: { backgroundColor: colors.danger, borderRadius: 10, minWidth: 20, height: 20, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center' },
  badgeText: { color: '#fff', fontSize: 12, fontWeight: '700' },
})
