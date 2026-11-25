import { router } from 'expo-router'
import { useState } from 'react'
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native'
import { Badge, Center, Chip, ErrorBox, Loading, LoginPrompt } from '../components/ui'
import { studentApi } from '../lib/api'
import { formatDate } from '../lib/format'
import { colors, radius } from '../lib/theme'
import { useApi } from '../lib/useApi'
import { useAuth } from '../lib/useAuth'

/** Lời mời ứng tuyển từ nhà tuyển dụng và danh sách nhà tuyển dụng đã xem hồ sơ của bạn. */
export default function ViewersScreen() {
  const { user } = useAuth()
  const [tab, setTab] = useState<'invites' | 'viewers'>('invites')
  if (!user) return <LoginPrompt />
  if (user.role !== 'student') return <Center><Text style={{ color: colors.textMuted }}>Chức năng này dành cho tài khoản sinh viên.</Text></Center>
  return (
    <View style={{ flex: 1 }}>
      <View style={styles.tabs}>
        <Chip label="Lời mời ứng tuyển" selected={tab === 'invites'} onPress={() => setTab('invites')} />
        <Chip label="Ai đã xem hồ sơ" selected={tab === 'viewers'} onPress={() => setTab('viewers')} />
      </View>
      {tab === 'invites' ? <Invites /> : <Viewers />}
    </View>
  )
}

function Invites() {
  const list = useApi(() => studentApi.invites(), [])
  if (list.loading && !list.data) return <Loading />
  if (list.error && !list.data) return <ErrorBox message={list.error} onRetry={list.reload} />
  return (
    <FlatList
      data={list.data ?? []}
      keyExtractor={(i, idx) => `${i.jobId}-${idx}`}
      refreshControl={<RefreshControl refreshing={false} onRefresh={() => void list.reload()} colors={[colors.brand600]} />}
      contentContainerStyle={{ padding: 16, gap: 12 }}
      ListEmptyComponent={<Text style={styles.empty}>Chưa có lời mời nào. Hãy hoàn thiện hồ sơ và bật cho nhà tuyển dụng tìm thấy hồ sơ để nhận lời mời.</Text>}
      renderItem={({ item }) => (
        <Pressable style={styles.card} onPress={() => router.push(`/jobs/${item.jobId}`)}>
          <Badge tone={item.applied ? 'green' : item.open ? 'amber' : 'slate'}>{item.applied ? 'Bạn đã ứng tuyển' : item.open ? 'Đang chờ bạn ứng tuyển' : 'Tin đã đóng'}</Badge>
          <Text style={styles.title}>{item.jobTitle}</Text>
          <Text style={styles.muted}>{item.companyName} mời bạn ngày {formatDate(item.invitedAt)}</Text>
        </Pressable>
      )}
    />
  )
}

function Viewers() {
  const list = useApi(() => studentApi.viewers(), [])
  if (list.loading && !list.data) return <Loading />
  if (list.error && !list.data) return <ErrorBox message={list.error} onRetry={list.reload} />
  return (
    <FlatList
      data={list.data ?? []}
      keyExtractor={(v, idx) => `${v.companyId}-${idx}`}
      refreshControl={<RefreshControl refreshing={false} onRefresh={() => void list.reload()} colors={[colors.brand600]} />}
      contentContainerStyle={{ padding: 16, gap: 12 }}
      ListEmptyComponent={<Text style={styles.empty}>Chưa có nhà tuyển dụng nào xem hồ sơ của bạn.</Text>}
      renderItem={({ item }) => (
        <Pressable style={styles.card} onPress={() => router.push(`/companies/${item.companyId}`)}>
          <Text style={styles.title}>{item.companyName}</Text>
          <Text style={styles.muted}>
            {item.source === 'application' ? `Xem hồ sơ ứng tuyển${item.jobTitle ? ` "${item.jobTitle}"` : ''}` : 'Xem hồ sơ khi tìm ứng viên'} · {formatDate(item.viewedAt)}
          </Text>
        </Pressable>
      )}
    />
  )
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', gap: 8, padding: 16, paddingBottom: 4 },
  empty: { textAlign: 'center', color: colors.textMuted, padding: 24, lineHeight: 20 },
  card: { backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 14, gap: 4 },
  title: { fontSize: 16, fontWeight: '700', color: colors.text, marginTop: 2 },
  muted: { fontSize: 13, color: colors.textMuted, lineHeight: 18 },
})
