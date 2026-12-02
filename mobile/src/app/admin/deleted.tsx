import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native'
import { AdminOnly } from '../../admin/Guard'
import { Badge, ErrorBox, Loading } from '../../components/ui'
import { adminApi } from '../../lib/api'
import { ago } from '../../lib/format'
import { colors, radius } from '../../lib/theme'
import { useApi } from '../../lib/useApi'

const LABEL = { pending: 'Chờ xử lý', approved: 'Đã đồng ý', rejected: 'Bị từ chối', cancelled: 'Đã hủy', done: 'Đã xóa' } as const
const TONE = { pending: 'amber', approved: 'green', rejected: 'red', cancelled: 'slate', done: 'slate' } as const

/** Tài khoản đã tự xóa, kèm lý do người dùng nêu. */
export default function DeletedScreen() {
  return <AdminOnly><Deleted /></AdminOnly>
}

function Deleted() {
  const list = useApi(() => adminApi.deletedAccounts(), [])
  if (list.loading && !list.data) return <Loading />
  if (list.error || !list.data) return <ErrorBox message={list.error} onRetry={list.reload} />
  return (
    <FlatList
      data={Array.isArray(list.data) ? list.data : []}
      keyExtractor={r => String(r.id)}
      contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 40 }}
      refreshControl={<RefreshControl refreshing={false} onRefresh={() => void list.reload()} colors={[colors.brand600]} />}
      ListEmptyComponent={<Text style={styles.empty}>Chưa có tài khoản nào xóa.</Text>}
      renderItem={({ item: r }) => (
        <View style={styles.card}>
          <View style={styles.between}>
            <Text style={styles.name} numberOfLines={1}>{r.name ?? 'Tài khoản đã xóa'}</Text>
            <Badge tone={TONE[r.status]}>{LABEL[r.status]}</Badge>
          </View>
          <Text style={styles.muted}>{r.role === 'student' ? 'Sinh viên' : r.role === 'employer' ? 'Nhà tuyển dụng' : 'Không rõ vai trò'}{r.email ? ` · ${r.email}` : ''} · {ago(r.createdAt)}</Text>
          <Text style={styles.body}>Lý do: {r.reason}</Text>
          {r.adminNote ? <Text style={styles.muted}>Ghi chú: {r.adminNote}</Text> : null}
        </View>
      )}
    />
  )
}

const styles = StyleSheet.create({
  empty: { textAlign: 'center', color: colors.textMuted, marginTop: 32 },
  card: { backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 12, gap: 5 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  name: { fontWeight: '800', color: colors.text, flexShrink: 1 },
  muted: { color: colors.textMuted, fontSize: 13 },
  body: { color: colors.textSoft, fontSize: 14, lineHeight: 20 },
})
