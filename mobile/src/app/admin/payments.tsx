import { useState } from 'react'
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native'
import { Badge, Center, Chip, ErrorBox, Loading } from '../../components/ui'
import { adminApi } from '../../lib/api'
import { formatDate, formatMoney } from '../../lib/format'
import { colors, radius } from '../../lib/theme'
import type { AdminPaymentStatus } from '../../lib/types'
import { useApi } from '../../lib/useApi'
import { useAuth } from '../../lib/useAuth'

const STATUS: { key: AdminPaymentStatus | ''; label: string }[] = [
  { key: '', label: 'Tất cả' }, { key: 'paid', label: 'Đã thanh toán' }, { key: 'pending', label: 'Chờ thanh toán' }, { key: 'expired', label: 'Hết hạn' }, { key: 'cancelled', label: 'Đã hủy' },
]
const TONE: Record<AdminPaymentStatus, 'green' | 'amber' | 'slate' | 'red'> = { paid: 'green', pending: 'amber', expired: 'slate', cancelled: 'red' }
const LABEL: Record<AdminPaymentStatus, string> = { paid: 'Đã thanh toán', pending: 'Chờ thanh toán', expired: 'Hết hạn', cancelled: 'Đã hủy' }

/** Giao dịch và doanh thu của mọi nhà tuyển dụng. */
export default function AdminPayments() {
  const { user } = useAuth()
  if (user?.role !== 'admin') return <Center><Text style={{ color: colors.textMuted }}>Chức năng này dành cho quản trị viên.</Text></Center>
  return <Payments />
}

function Payments() {
  const [status, setStatus] = useState<AdminPaymentStatus | ''>('')
  const list = useApi(() => adminApi.payments(status || undefined), [status])
  if (list.loading && !list.data) return <Loading />
  if (list.error || !list.data) return <ErrorBox message={list.error} onRetry={list.reload} />
  const d = list.data
  const items = Array.isArray(d.items) ? d.items : []
  return (
    <FlatList
      data={items}
      keyExtractor={p => String(p.id)}
      contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 40 }}
      refreshControl={<RefreshControl refreshing={false} onRefresh={() => void list.reload()} colors={[colors.brand600]} />}
      ListHeaderComponent={
        <View style={{ gap: 10, marginBottom: 4 }}>
          <View style={styles.summary}>
            <Text style={styles.sumLabel}>Tổng doanh thu</Text>
            <Text style={styles.sumValue}>{formatMoney(d.revenue ?? 0)}</Text>
            <Text style={styles.sumNote}>{d.paidCount} trên {d.totalCount} giao dịch đã thanh toán · gói mở khóa hồ sơ {formatMoney(d.passRevenue ?? 0)} ({d.passCount} gói)</Text>
          </View>
          <View style={styles.chips}>{STATUS.map(s => <Chip key={s.key} label={s.label} selected={status === s.key} onPress={() => setStatus(s.key)} />)}</View>
        </View>
      }
      ListEmptyComponent={<Text style={styles.empty}>Không có giao dịch nào.</Text>}
      renderItem={({ item: p }) => (
        <View style={styles.card}>
          <View style={styles.between}>
            <Text style={styles.title} numberOfLines={1}>{p.jobTitle}</Text>
            <Text style={styles.amount}>{formatMoney(p.amount)}</Text>
          </View>
          <Text style={styles.muted}>{p.companyName}</Text>
          <View style={styles.between}>
            <Badge tone={TONE[p.status]}>{LABEL[p.status]}</Badge>
            <Text style={styles.muted}>{(p.paidAt ?? p.createdAt) ? formatDate((p.paidAt ?? p.createdAt) as string) : ''} · mã {p.orderCode}</Text>
          </View>
        </View>
      )}
    />
  )
}

const styles = StyleSheet.create({
  summary: { backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 14, gap: 2 },
  sumLabel: { color: colors.textMuted, fontSize: 13 },
  sumValue: { fontSize: 26, fontWeight: '800', color: colors.success },
  sumNote: { color: colors.textMuted, fontSize: 13 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  empty: { textAlign: 'center', color: colors.textMuted, marginTop: 32 },
  card: { backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 14, gap: 6 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  title: { fontSize: 15, fontWeight: '700', color: colors.text, flexShrink: 1 },
  amount: { fontWeight: '800', color: colors.brand700 },
  muted: { color: colors.textMuted, fontSize: 13 },
})
