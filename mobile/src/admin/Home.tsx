import { router } from 'expo-router'
import { useCallback, useState } from 'react'
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native'
import { Badge, Button, ErrorBox, Loading, Section } from '../components/ui'
import { adminApi, errorMessage } from '../lib/api'
import { formatMoney } from '../lib/format'
import { colors, radius } from '../lib/theme'
import { useApi, useReloadOnFocus } from '../lib/useApi'
import ReasonModal from './ReasonModal'

/** Tổng quan của quản trị viên: số liệu chính, việc cần xử lý và nhà tuyển dụng chờ xác minh. */
export default function AdminHome() {
  const d = useApi(() => adminApi.dashboard(), [])
  const [busyId, setBusyId] = useState<number | null>(null)
  const [rejecting, setRejecting] = useState<number | null>(null)
  const reload = d.reload
  const reloadOnFocus = useCallback(() => void reload(), [reload])
  useReloadOnFocus(reloadOnFocus)

  if (d.loading && !d.data) return <Loading />
  if (d.error || !d.data) return <ErrorBox message={d.error} onRetry={d.reload} />
  const s = d.data
  const cats = s.applicationsByCategory ?? []
  const toVerify = s.companiesToVerify ?? []
  const pendingCount = (s.pendingJobs ?? []).length
  const maxCat = Math.max(1, ...cats.map(c => c.count))

  async function verify(id: number) {
    setBusyId(id)
    try {
      await adminApi.verifyCompany(id)
      await d.reload()
    } catch (e) {
      Alert.alert('Không xác minh được', errorMessage(e))
    } finally {
      setBusyId(null)
    }
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 40 }}
      refreshControl={<RefreshControl refreshing={false} onRefresh={() => void d.reload()} colors={[colors.brand600]} />}>
      <View style={styles.grid}>
        <Stat label="Sinh viên" value={s.students.toLocaleString('vi-VN')} />
        <Stat label="Nhà tuyển dụng" value={s.employers.toLocaleString('vi-VN')} />
        <Stat label="Tin đang tuyển" value={s.openJobs.toLocaleString('vi-VN')} />
        <Stat label="Hồ sơ ứng tuyển" value={s.applications.toLocaleString('vi-VN')} />
      </View>

      <View style={styles.revenue}>
        <Text style={styles.revenueLabel}>Doanh thu</Text>
        <Text style={styles.revenueValue}>{s.revenue == null ? 'Tạm chưa có số liệu' : formatMoney(s.revenue)}</Text>
        {s.paidPayments != null && (
          <Text style={styles.revenueNote}>
            {s.paidPayments} giao dịch đã thanh toán{s.passRevenue ? ` · gói mở khóa hồ sơ ${formatMoney(s.passRevenue)}` : ''}
          </Text>
        )}
        <Button label="Xem giao dịch" variant="outline" icon="receipt-outline" onPress={() => router.push('/admin/payments')} style={{ marginTop: 8 }} />
      </View>

      <Section title="Cần xử lý">
        <Row label="Tin chờ duyệt" value={pendingCount} onPress={() => router.navigate('/near')} />
        <Row label="Nhà tuyển dụng chờ xác minh" value={toVerify.length} />
        <Row label="Tin chờ nhà tuyển dụng thanh toán" value={s.awaitingPaymentJobs} />
      </Section>

      <Section title={`Nhà tuyển dụng chờ xác minh (${toVerify.length})`}>
        {!toVerify.length ? <Text style={styles.muted}>Không có nhà tuyển dụng nào đang chờ.</Text>
          : toVerify.filter(x => x && x.company).map(({ company, taxCode, loginEmail }) => (
            <View key={company.id} style={styles.item}>
              <Text style={styles.itemTitle}>{company.name}</Text>
              <Text style={styles.muted}>{[company.industry, company.city].filter(Boolean).join(' · ') || 'Chưa nêu lĩnh vực'}</Text>
              <Text style={styles.muted}>Mã số thuế hoặc CCCD: <Text style={styles.bold}>{taxCode ?? 'chưa có'}</Text></Text>
              {loginEmail ? <Text style={styles.muted}>Email: {loginEmail}</Text> : null}
              <View style={styles.actions}>
                <Button label="Từ chối" variant="outline" onPress={() => setRejecting(company.id)} disabled={busyId === company.id} style={{ flex: 1 }} />
                <Button label="Xác minh" onPress={() => void verify(company.id)} busy={busyId === company.id} style={{ flex: 1 }} />
              </View>
            </View>
          ))}
      </Section>

      <Section title="Hồ sơ ứng tuyển theo ngành nghề">
        {!cats.length ? <Text style={styles.muted}>Chưa có dữ liệu.</Text>
          : cats.slice(0, 8).map(c => (
            <View key={c.name} style={{ gap: 3 }}>
              <View style={styles.between}><Text style={styles.cat}>{c.name}</Text><Text style={styles.bold}>{c.count}</Text></View>
              <View style={styles.track}><View style={[styles.fill, { width: `${Math.max(4, (c.count / maxCat) * 100)}%` }]} /></View>
            </View>
          ))}
      </Section>

      <ReasonModal
        visible={rejecting != null}
        title="Từ chối xác minh"
        hint="Lý do sẽ được gửi cho nhà tuyển dụng để họ bổ sung hồ sơ."
        minLength={5}
        confirmLabel="Từ chối"
        danger
        onClose={() => setRejecting(null)}
        onConfirm={async reason => { await adminApi.rejectCompany(rejecting as number, reason); await d.reload() }}
      />
    </ScrollView>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  )
}

function Row({ label, value, onPress }: { label: string; value: number; onPress?: () => void }) {
  return (
    <View style={styles.between}>
      <Text style={[styles.cat, onPress && { color: colors.brand700 }]} onPress={onPress}>{label}</Text>
      <Badge tone={value > 0 ? 'amber' : 'slate'}>{String(value)}</Badge>
    </View>
  )
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  stat: { flexGrow: 1, flexBasis: '45%', backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 14 },
  statValue: { fontSize: 24, fontWeight: '800', color: colors.brand700 },
  statLabel: { color: colors.textMuted, fontSize: 13, marginTop: 2 },
  revenue: { backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 14, gap: 2 },
  revenueLabel: { color: colors.textMuted, fontSize: 13 },
  revenueValue: { fontSize: 24, fontWeight: '800', color: colors.success },
  revenueNote: { color: colors.textMuted, fontSize: 13 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingVertical: 4 },
  cat: { color: colors.text, flexShrink: 1 },
  muted: { color: colors.textMuted, fontSize: 13 },
  bold: { color: colors.text, fontWeight: '700' },
  item: { gap: 3, paddingVertical: 8, borderTopWidth: 1, borderTopColor: colors.divider },
  itemTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  actions: { flexDirection: 'row', gap: 10, marginTop: 8 },
  track: { height: 6, borderRadius: 3, backgroundColor: colors.chip },
  fill: { height: 6, borderRadius: 3, backgroundColor: colors.brand500 },
})
