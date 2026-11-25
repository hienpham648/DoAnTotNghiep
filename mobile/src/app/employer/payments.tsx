import { useState } from 'react'
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native'
import { EmployerOnly } from '../../employer/Guard'
import PaymentSheet from '../../components/PaymentSheet'
import ServiceRating from '../../components/ServiceRating'
import { Badge, Button, ErrorBox, Loading } from '../../components/ui'
import { employerApi } from '../../lib/api'
import { formatMoney } from '../../lib/format'
import { JOB_TIER, PAYMENT_STATUS } from '../../lib/labels'
import { colors, radius } from '../../lib/theme'
import { useApi } from '../../lib/useApi'

/** Lịch sử thanh toán: mọi giao dịch đã tạo. Giao dịch còn đang chờ thì mở lại được mã QR để thanh toán tiếp. */
export default function PaymentsScreen() {
  return <EmployerOnly><Payments /></EmployerOnly>
}

function Payments() {
  const list = useApi(() => employerApi.payments(), [])
  const [openId, setOpenId] = useState<number | null>(null)
  if (list.loading && !list.data) return <Loading />
  if (list.error || !list.data) return <ErrorBox message={list.error} onRetry={list.reload} />
  const paid = list.data.filter(p => p.status === 'paid')

  return (
    <View style={{ flex: 1 }}>
      <FlatList
        data={list.data}
        keyExtractor={p => String(p.id)}
        refreshControl={<RefreshControl refreshing={false} onRefresh={() => void list.reload()} colors={[colors.brand600]} />}
        contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}
        ListHeaderComponent={(
          <View style={styles.stats}>
            <Stat label="Tổng đã thanh toán" value={`${formatMoney(paid.reduce((sum, p) => sum + p.amount, 0))} đ`} />
            <Stat label="Giao dịch thành công" value={String(paid.length)} />
            <Stat label="Đang chờ" value={String(list.data.filter(p => p.status === 'pending').length)} />
          </View>
        )}
        ListEmptyComponent={<Text style={styles.empty}>Bạn chưa có giao dịch nào. Giao dịch được tạo khi bạn bấm Thanh toán ở một tin đã được duyệt. Tin thường đầu tiên của tài khoản được đăng miễn phí nên không có giao dịch.</Text>}
        renderItem={({ item: p }) => {
          const s = PAYMENT_STATUS[p.status]
          return (
            <View style={styles.card}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                <Text style={styles.title} numberOfLines={2}>{p.kind === 'candidate_pass' ? 'Mở khóa xem hồ sơ 24 giờ' : p.jobTitle}</Text>
                <Badge tone={s.tone}>{s.label}</Badge>
              </View>
              <Text style={styles.amount}>{formatMoney(p.amount)} đ</Text>
              <Text style={styles.muted}>
                {p.tier ? `${JOB_TIER[p.tier].label} · ` : ''}Tạo {new Date(p.createdAt).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                {p.paidAt ? ` · trả ${new Date(p.paidAt).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}` : ''}
              </Text>
              {p.status === 'pending' && <Button label="Thanh toán tiếp" style={{ marginTop: 10 }} onPress={() => setOpenId(p.id)} />}
              {p.status === 'paid' && <View style={{ marginTop: 8 }}><ServiceRating role="employer" service={p.kind === 'candidate_pass' ? 'candidate_pass' : 'job_fee'} refKey={`p${p.id}`} /></View>}
            </View>
          )
        }}
      />
      {openId != null && <PaymentSheet paymentId={openId} onClose={() => { setOpenId(null); void list.reload() }} onPaid={() => void list.reload()} />}
    </View>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.muted}>{label}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  stats: { flexDirection: 'row', gap: 10, backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 14, marginBottom: 4 },
  statValue: { fontSize: 17, fontWeight: '800', color: colors.text },
  muted: { fontSize: 12, color: colors.textMuted, lineHeight: 17 },
  empty: { textAlign: 'center', color: colors.textMuted, padding: 24, lineHeight: 20 },
  card: { backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 14, gap: 3 },
  title: { flex: 1, fontSize: 15, fontWeight: '700', color: colors.text },
  amount: { fontSize: 16, fontWeight: '800', color: colors.brand700 },
})
