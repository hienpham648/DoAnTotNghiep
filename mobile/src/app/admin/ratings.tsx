import { useState } from 'react'
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native'
import { AdminOnly } from '../../admin/Guard'
import { Badge, Chip, ErrorBox, Loading } from '../../components/ui'
import { adminApi } from '../../lib/api'
import { ago } from '../../lib/format'
import { colors, radius } from '../../lib/theme'
import type { ServiceKey } from '../../lib/types'
import { useApi } from '../../lib/useApi'

/** Đánh giá dịch vụ của người dùng (gợi ý việc làm, trợ lý AI, phí đăng tin, gói mở khóa hồ sơ). */
export default function RatingsScreen() {
  return <AdminOnly><Ratings /></AdminOnly>
}

function Ratings() {
  const [service, setService] = useState<ServiceKey | ''>('')
  const list = useApi(() => adminApi.serviceRatings(service || undefined), [service])
  if (list.loading && !list.data) return <Loading />
  if (list.error || !list.data) return <ErrorBox message={list.error} onRetry={list.reload} />
  const d = list.data
  return (
    <FlatList
      data={d.items ?? []}
      keyExtractor={r => String(r.id)}
      contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 40 }}
      refreshControl={<RefreshControl refreshing={false} onRefresh={() => void list.reload()} colors={[colors.brand600]} />}
      ListHeaderComponent={
        <View style={{ gap: 10, marginBottom: 4 }}>
          <View style={styles.chips}>
            <Chip label="Tất cả" selected={service === ''} onPress={() => setService('')} />
            {(d.summary ?? []).map(s => <Chip key={s.service} label={s.label} selected={service === s.service} onPress={() => setService(s.service)} />)}
          </View>
          {(d.summary ?? []).map(s => (
            <View key={s.service} style={styles.sum}>
              <Text style={styles.sumName}>{s.label}</Text>
              <Text style={styles.muted}>{s.count} đánh giá · trung bình {s.average != null ? s.average.toFixed(1) : '-'} sao{s.low > 0 ? ` · ${s.low} đánh giá thấp` : ''}</Text>
            </View>
          ))}
        </View>
      }
      ListEmptyComponent={<Text style={styles.empty}>Chưa có đánh giá nào.</Text>}
      renderItem={({ item: r }) => (
        <View style={styles.card}>
          <View style={styles.between}>
            <Badge tone={r.rating <= 2 ? 'red' : r.rating >= 4 ? 'green' : 'amber'}>{r.rating} sao</Badge>
            <Text style={styles.muted}>{r.serviceLabel} · {ago(r.createdAt)}</Text>
          </View>
          <Text style={styles.name}>{r.userName} ({r.userRole === 'student' ? 'sinh viên' : 'nhà tuyển dụng'})</Text>
          {r.comment ? <Text style={styles.body}>{r.comment}</Text> : <Text style={styles.muted}>Không có nhận xét.</Text>}
        </View>
      )}
    />
  )
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  sum: { backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 12, gap: 2 },
  sumName: { fontWeight: '800', color: colors.text },
  muted: { color: colors.textMuted, fontSize: 13 },
  empty: { textAlign: 'center', color: colors.textMuted, marginTop: 32 },
  card: { backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 12, gap: 5 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  name: { fontWeight: '700', color: colors.text },
  body: { color: colors.textSoft, fontSize: 14, lineHeight: 20 },
})
