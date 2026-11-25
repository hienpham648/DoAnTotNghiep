import { router } from 'expo-router'
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native'
import { EmployerOnly } from '../../employer/Guard'
import { FilledBar } from '../../components/Candidate'
import { Badge, ErrorBox, Loading, Section } from '../../components/ui'
import { employerApi } from '../../lib/api'
import { daysLeft, formatDate } from '../../lib/format'
import { JOB_STATUS, JOB_TIER } from '../../lib/labels'
import { colors, radius } from '../../lib/theme'
import type { EmployerStats } from '../../lib/types'
import { useApi } from '../../lib/useApi'

type JobRow = EmployerStats['jobs'][number]

const isOpen = (j: JobRow) => j.status === 'approved' && daysLeft(j.deadline) >= 0

/** Theo dõi tuyển dụng: tổng số, biểu đồ hồ sơ nhận được theo ngày, tiến độ từng tin đang tuyển. */
export default function StatsScreen() {
  return <EmployerOnly><Stats /></EmployerOnly>
}

function Stats() {
  const stats = useApi(() => employerApi.stats(), [])
  if (stats.loading && !stats.data) return <Loading />
  if (stats.error || !stats.data) return <ErrorBox message={stats.error} onRetry={stats.reload} />
  const { totals, days, daily, jobs } = stats.data
  const open = jobs.filter(isOpen)
  const max = Math.max(1, ...daily.map(d => d.applications))

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 40 }}
      refreshControl={<RefreshControl refreshing={false} onRefresh={() => void stats.reload()} colors={[colors.brand600]} />}>
      <View style={styles.grid}>
        <Stat label="Tin đang tuyển" value={String(totals.openJobs)} />
        <Stat label="Lượt xem tin" value={totals.views.toLocaleString('vi-VN')} />
        <Stat label="Hồ sơ nhận được" value={String(totals.applications)} note={totals.pending > 0 ? `${totals.pending} chờ xử lý` : undefined} />
        <Stat label="Đã nhận" value={String(totals.accepted)} />
      </View>

      <Section title={`Hồ sơ nhận được trong ${days} ngày gần nhất`}>
        {daily.every(d => d.applications === 0) ? (
          <Text style={styles.muted}>Chưa nhận được hồ sơ nào trong {days} ngày gần nhất.</Text>
        ) : (
          <View style={styles.chart}>
            {daily.map(d => (
              <View key={d.date} style={styles.col}>
                <View style={[styles.bar, { height: Math.max(3, (d.applications / max) * 90) }, d.applications === 0 && { backgroundColor: colors.border }]} />
              </View>
            ))}
          </View>
        )}
        {daily.length > 0 && !daily.every(d => d.applications === 0) && (
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={styles.small}>{formatDate(daily[0].date)}</Text>
            <Text style={styles.small}>Nhiều nhất {max} hồ sơ/ngày</Text>
            <Text style={styles.small}>{formatDate(daily[daily.length - 1].date)}</Text>
          </View>
        )}
      </Section>

      <Section title={`Tin đang tuyển (${open.length})`}>
        {!jobs.length ? <Text style={styles.muted}>Bạn chưa đăng tin nào.</Text>
          : !open.length ? <Text style={styles.muted}>Không có tin nào đang tuyển.</Text>
            : open.map(j => {
              const left = daysLeft(j.deadline)
              return (
                <Pressable key={j.id} style={styles.job} onPress={() => router.push(`/employer/applicants/${j.id}`)}>
                  <Text style={styles.jobTitle}>{j.title}</Text>
                  <View style={{ flexDirection: 'row', gap: 6, marginTop: 4 }}>
                    <Badge tone={JOB_STATUS[j.status].tone}>{JOB_STATUS[j.status].label}</Badge>
                    {j.tier !== 'standard' && <Badge tone={j.tier === 'urgent' ? 'red' : 'amber'}>{JOB_TIER[j.tier].label}</Badge>}
                  </View>
                  <View style={styles.numbers}>
                    <Text style={styles.muted}>Lượt xem <Text style={styles.bold}>{j.views.toLocaleString('vi-VN')}</Text></Text>
                    <Text style={styles.muted}>Hồ sơ <Text style={styles.bold}>{j.applications}</Text>{j.pending > 0 ? <Text style={{ color: colors.warningText }}> ({j.pending} chờ)</Text> : null}</Text>
                    <Text style={[styles.muted, left <= 3 && { color: colors.danger, fontWeight: '700' }]}>{formatDate(j.deadline)} · {left === 0 ? 'hết hạn hôm nay' : `còn ${left} ngày`}</Text>
                  </View>
                  <FilledBar accepted={j.accepted} slots={j.slots} />
                </Pressable>
              )
            })}
      </Section>
    </ScrollView>
  )
}

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.muted}>{label}</Text>
      {note ? <Text style={{ fontSize: 12, color: colors.warningText }}>{note}</Text> : null}
    </View>
  )
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  stat: { flexGrow: 1, flexBasis: '45%', backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 14 },
  statValue: { fontSize: 24, fontWeight: '800', color: colors.text },
  muted: { fontSize: 13, color: colors.textMuted, lineHeight: 18 },
  small: { fontSize: 11, color: colors.textMuted },
  bold: { fontWeight: '700', color: colors.text },
  chart: { flexDirection: 'row', alignItems: 'flex-end', gap: 2, height: 96 },
  col: { flex: 1, justifyContent: 'flex-end' },
  bar: { backgroundColor: colors.brand500, borderTopLeftRadius: 2, borderTopRightRadius: 2 },
  job: { gap: 6, paddingVertical: 8, borderTopWidth: 1, borderTopColor: colors.divider },
  jobTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  numbers: { gap: 2 },
})
