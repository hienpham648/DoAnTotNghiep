import { useMemo, useState } from 'react'
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native'
import { AdminOnly } from '../../admin/Guard'
import { Chip, ErrorBox, Loading, Section } from '../../components/ui'
import { adminApi } from '../../lib/api'
import { formatMoney } from '../../lib/format'
import { colors, radius } from '../../lib/theme'
import type { AdminStats, AdminStatsTotals } from '../../lib/types'
import { useApi } from '../../lib/useApi'

const RANGES = [{ days: 7, label: '7 ngày' }, { days: 30, label: '30 ngày' }, { days: 90, label: '90 ngày' }, { days: 365, label: '1 năm' }]
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** Thống kê hoạt động của hệ thống trong một khoảng ngày, so với kỳ liền trước. */
export default function StatsScreen() {
  return <AdminOnly><Stats /></AdminOnly>
}

function Stats() {
  const [days, setDays] = useState(30)
  const { from, to } = useMemo(() => {
    const end = new Date()
    const start = new Date()
    start.setDate(end.getDate() - (days - 1))
    return { from: iso(start), to: iso(end) }
  }, [days])
  const s = useApi(() => adminApi.stats(from, to), [from, to])
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 40 }}
      refreshControl={<RefreshControl refreshing={false} onRefresh={() => void s.reload()} colors={[colors.brand600]} />}>
      <View style={styles.chips}>{RANGES.map(r => <Chip key={r.days} label={r.label} selected={days === r.days} onPress={() => setDays(r.days)} />)}</View>
      {s.loading && !s.data ? <Loading /> : s.error || !s.data ? <ErrorBox message={s.error} onRetry={s.reload} /> : <Body data={s.data} />}
    </ScrollView>
  )
}

function delta(now: number, before: number) {
  if (before === 0) return now > 0 ? 'mới' : '0%'
  const p = Math.round(((now - before) / before) * 100)
  return `${p > 0 ? '+' : ''}${p}%`
}

function Body({ data }: { data: AdminStats }) {
  const t = data.totals
  const p = data.previous
  const items: { label: string; key: keyof AdminStatsTotals; money?: boolean }[] = [
    { label: 'Tin mới đăng', key: 'jobs' }, { label: 'Hồ sơ ứng tuyển', key: 'applications' },
    { label: 'Sinh viên mới', key: 'students' }, { label: 'Nhà tuyển dụng mới', key: 'employers' },
    { label: 'Giao dịch', key: 'payments' }, { label: 'Doanh thu', key: 'revenue', money: true },
  ]
  return (
    <>
      <View style={styles.grid}>
        {items.map(i => (
          <View key={i.key} style={styles.stat}>
            <Text style={styles.value}>{i.money ? formatMoney(t[i.key]) : t[i.key].toLocaleString('vi-VN')}</Text>
            <Text style={styles.label}>{i.label}</Text>
            <Text style={styles.delta}>{delta(t[i.key], p[i.key])} so với kỳ trước</Text>
          </View>
        ))}
      </View>
      <Group title="Theo ngành nghề" rows={(data.byCategory ?? []).map(c => ({ name: c.name, value: c.applications, note: `${c.jobs} tin` }))} unit="hồ sơ" />
      <Group title="Tin theo thành phố" rows={(data.jobsByCity ?? []).map(c => ({ name: c.name, value: c.count }))} unit="tin" />
      <Group title="Tin theo trạng thái" rows={(data.jobsByStatus ?? []).map(c => ({ name: c.name, value: c.count }))} unit="tin" />
      <Group title="Tin theo loại" rows={(data.jobsByTier ?? []).map(c => ({ name: c.name, value: c.count }))} unit="tin" />
      <Group title="Hồ sơ theo trạng thái" rows={(data.applicationsByStatus ?? []).map(c => ({ name: c.name, value: c.count }))} unit="hồ sơ" />
      <Group title="Nhà tuyển dụng nổi bật" rows={(data.topCompanies ?? []).map(c => ({ name: c.name, value: c.applications, note: `${c.jobs} tin, nhận ${c.accepted}` }))} unit="hồ sơ" />
    </>
  )
}

function Group({ title, rows, unit }: { title: string; rows: { name: string; value: number; note?: string }[]; unit: string }) {
  const max = Math.max(1, ...rows.map(r => r.value))
  return (
    <Section title={title}>
      {!rows.length ? <Text style={styles.muted}>Chưa có dữ liệu.</Text> : rows.slice(0, 8).map(r => (
        <View key={r.name} style={{ gap: 3 }}>
          <View style={styles.between}>
            <Text style={styles.name} numberOfLines={1}>{r.name}</Text>
            <Text style={styles.bold}>{r.value} {unit}</Text>
          </View>
          {r.note ? <Text style={styles.muted}>{r.note}</Text> : null}
          <View style={styles.track}><View style={[styles.fill, { width: `${Math.max(4, (r.value / max) * 100)}%` }]} /></View>
        </View>
      ))}
    </Section>
  )
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  stat: { flexGrow: 1, flexBasis: '45%', backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 12 },
  value: { fontSize: 20, fontWeight: '800', color: colors.brand700 },
  label: { color: colors.textMuted, fontSize: 13, marginTop: 2 },
  delta: { color: colors.textFaint, fontSize: 12, marginTop: 2 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  name: { color: colors.text, flexShrink: 1 },
  bold: { color: colors.text, fontWeight: '700' },
  muted: { color: colors.textMuted, fontSize: 13 },
  track: { height: 6, borderRadius: 3, backgroundColor: colors.chip },
  fill: { height: 6, borderRadius: 3, backgroundColor: colors.brand500 },
})
