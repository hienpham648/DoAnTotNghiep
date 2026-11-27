import { router } from 'expo-router'
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native'
import { EmployerOnly } from '../../employer/Guard'
import { FilledBar } from '../../components/Candidate'
import DailyChart from '../../components/DailyChart'
import { Badge, ErrorBox, Loading, Section } from '../../components/ui'
import { employerApi } from '../../lib/api'
import { daysLeft, formatDate } from '../../lib/format'
import { JOB_STATUS, JOB_TIER } from '../../lib/labels'
import { colors, radius } from '../../lib/theme'
import type { EmployerStats } from '../../lib/types'
import { useApi } from '../../lib/useApi'

type JobRow = EmployerStats['jobs'][number]

const isOpen = (j: JobRow) => j.status === 'approved' && daysLeft(j.deadline) >= 0 && j.accepted < j.slots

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
        <DailyChart days={days} daily={daily} />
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
  bold: { fontWeight: '700', color: colors.text },
  job: { gap: 6, paddingVertical: 8, borderTopWidth: 1, borderTopColor: colors.divider },
  jobTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  numbers: { gap: 2 },
})
