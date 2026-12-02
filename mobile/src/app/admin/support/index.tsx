import { router } from 'expo-router'
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native'
import { AdminOnly } from '../../../admin/Guard'
import { Badge, ErrorBox, Loading } from '../../../components/ui'
import { adminApi } from '../../../lib/api'
import { ago } from '../../../lib/format'
import { colors, radius } from '../../../lib/theme'
import { useApi, useReloadOnFocus } from '../../../lib/useApi'
import { useCallback } from 'react'

/** Hỗ trợ: các cuộc nhắn tin với người dùng bị khóa tài khoản hoặc khóa nhắn tin. */
export default function SupportList() {
  return <AdminOnly><List /></AdminOnly>
}

function List() {
  const list = useApi(() => adminApi.supportThreads(), [])
  const reload = list.reload
  const onFocus = useCallback(() => void reload(), [reload])
  useReloadOnFocus(onFocus)
  if (list.loading && !list.data) return <Loading />
  if (list.error || !list.data) return <ErrorBox message={list.error} onRetry={list.reload} />
  return (
    <FlatList
      data={Array.isArray(list.data) ? list.data : []}
      keyExtractor={t => String(t.id)}
      contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 40 }}
      refreshControl={<RefreshControl refreshing={false} onRefresh={() => void list.reload()} colors={[colors.brand600]} />}
      ListEmptyComponent={<Text style={styles.empty}>Chưa có cuộc hỗ trợ nào.</Text>}
      renderItem={({ item: t }) => (
        <Pressable style={styles.card} onPress={() => router.push(`/admin/support/${t.id}`)}>
          <View style={styles.between}>
            <Text style={styles.name} numberOfLines={1}>{t.userName}</Text>
            {t.unread > 0 ? <Badge tone="red">{String(t.unread)}</Badge> : null}
          </View>
          <Text style={styles.muted}>{t.role === 'student' ? 'Sinh viên' : 'Nhà tuyển dụng'}{t.locked ? ' · tài khoản bị khóa' : t.chatLocked ? ' · bị khóa nhắn tin' : ''}</Text>
          <Text style={styles.body} numberOfLines={2}>{t.lastFromAdmin ? 'Bạn: ' : ''}{t.lastMessage ?? 'Chưa có tin nhắn'}</Text>
          {t.lastMessageAt ? <Text style={styles.time}>{ago(t.lastMessageAt)}</Text> : null}
        </Pressable>
      )}
    />
  )
}

const styles = StyleSheet.create({
  empty: { textAlign: 'center', color: colors.textMuted, marginTop: 32 },
  card: { backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 12, gap: 4 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  name: { fontWeight: '800', color: colors.text, flexShrink: 1 },
  muted: { color: colors.textMuted, fontSize: 13 },
  body: { color: colors.textSoft, fontSize: 14 },
  time: { color: colors.textFaint, fontSize: 12 },
})
