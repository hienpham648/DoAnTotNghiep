import { Ionicons } from '@expo/vector-icons'
import { router } from 'expo-router'
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native'
import Avatar from '../components/Avatar'
import { Badge, Button, ErrorBox, Loading, Section } from '../components/ui'
import { FilledBar } from '../components/Candidate'
import { employerApi } from '../lib/api'
import { ago, daysLeft } from '../lib/format'
import { employerApplicationLabel } from '../lib/labels'
import { colors, radius } from '../lib/theme'
import type { EmployerDashboard, EmployerStats } from '../lib/types'
import { useApi, useReloadOnFocus } from '../lib/useApi'
import { useAuth } from '../lib/useAuth'

/** Tổng quan của nhà tuyển dụng: việc cần làm, hồ sơ mới, tiến độ các tin đang tuyển. */
export default function EmployerHome() {
  const { user } = useAuth()
  const dash = useApi(() => employerApi.dashboard(), [])
  const stats = useApi(() => employerApi.stats(), [])
  const reload = () => {
    void dash.reload()
    void stats.reload()
  }
  useReloadOnFocus(reload)

  if (dash.loading && !dash.data) return <Loading />
  if (dash.error && !dash.data) return <ErrorBox message={dash.error} onRetry={dash.reload} />
  const d = dash.data!
  const jobs = stats.data?.jobs ?? null

  return (
    <ScrollView
      contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 32 }}
      refreshControl={<RefreshControl refreshing={false} onRefresh={reload} colors={[colors.brand600]} />}
    >
      <View style={styles.hero}>
        {user?.id != null && <Avatar userId={user.id} size={56} role="employer" />}
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.name} numberOfLines={1}>{user?.name}</Text>
          <Text style={styles.sub}>
            <Text style={styles.bold}>{d.openJobs}</Text> tin đang tuyển · <Text style={styles.bold}>{d.acceptedApplications}</Text> người đã nhận
          </Text>
          {d.verificationStatus === 'verified' && <Text style={[styles.sub, { color: colors.success }]}>Đã xác minh</Text>}
        </View>
      </View>

      {d.verificationStatus !== 'verified' && (
        <Pressable style={[styles.banner, d.verificationStatus === 'rejected' && { backgroundColor: colors.redBg, borderColor: colors.redBorder }]} onPress={() => router.push('/employer/company')}>
          <Ionicons name={d.verificationStatus === 'rejected' ? 'close-circle' : 'time'} size={22} color={d.verificationStatus === 'rejected' ? colors.danger : colors.amberText} />
          <Text style={[styles.bannerText, d.verificationStatus === 'rejected' && { color: colors.redText }]}>
            {d.verificationStatus === 'rejected'
              ? `Hồ sơ doanh nghiệp chưa được xác minh. Lý do: ${d.rejectReason ?? 'không rõ'}. Hãy bổ sung rồi lưu lại để gửi xét lại.`
              : 'Doanh nghiệp đang chờ xác minh. Điền đủ hồ sơ doanh nghiệp để được xác minh nhanh hơn, sau đó bạn mới đăng tin được.'}
          </Text>
        </Pressable>
      )}

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button label="Đăng tin" icon="add" style={{ flex: 1 }} onPress={() => router.push('/employer/job-form')} />
        <Button label="Tìm ứng viên" icon="search" variant="outline" style={{ flex: 1 }} onPress={() => router.push('/mine')} />
      </View>

      <Todo dash={d} jobs={jobs} />

      <Section title="Hồ sơ mới">
        {d.recent.length === 0 ? (
          <Text style={styles.muted}>Chưa có ai ứng tuyển.</Text>
        ) : d.recent.map(app => {
          const s = employerApplicationLabel(app)
          const about = [app.school, app.major].filter(Boolean).join(' · ')
          return (
            <Pressable key={app.id} style={styles.recent} onPress={() => router.push(`/employer/applicants/${app.jobId}`)}>
              <View style={{ flex: 1, gap: 1 }}>
                <Text style={styles.recentName}>{app.studentName} <Text style={styles.time}>{ago(app.appliedAt)}</Text></Text>
                {about ? <Text style={styles.muted} numberOfLines={1}>{about}</Text> : null}
                <Text style={styles.muted} numberOfLines={1}>Ứng tuyển "{app.jobTitle}"</Text>
              </View>
              <Badge tone={s.tone}>{s.label}</Badge>
            </Pressable>
          )
        })}
      </Section>

      {jobs && <Progress jobs={jobs} />}
    </ScrollView>
  )
}

/** Những việc nên làm ngay; không có gì thì ghi một dòng. */
function Todo({ dash, jobs }: { dash: EmployerDashboard; jobs: EmployerStats['jobs'] | null }) {
  const open = (jobs ?? []).filter(j => j.status === 'approved' && daysLeft(j.deadline) >= 0)
  const waiting = open.filter(j => j.pending > 0).sort((a, b) => b.pending - a.pending)
  const expiring = open.filter(j => daysLeft(j.deadline) <= 3 && j.accepted < j.slots)
  const items: { key: string; icon: React.ComponentProps<typeof Ionicons>['name']; color: string; text: string; to: string }[] = []
  if (dash.pendingApplications > 0) {
    items.push({
      key: 'apps', icon: 'mail-unread-outline', color: colors.warning, to: waiting[0] ? `/employer/applicants/${waiting[0].id}` : '/near',
      text: `${dash.pendingApplications} hồ sơ đang chờ bạn trả lời${waiting[0] ? `, nhiều nhất ở "${waiting[0].title}"` : ''}`,
    })
  }
  expiring.forEach(j => items.push({
    key: `exp-${j.id}`, icon: 'calendar-outline', color: colors.danger, to: '/near',
    text: `"${j.title}" ${daysLeft(j.deadline) === 0 ? 'hết hạn hôm nay' : `còn ${daysLeft(j.deadline)} ngày`}, mới nhận ${j.accepted}/${j.slots} người`,
  }))
  if (dash.pendingJobs > 0) {
    items.push({ key: 'pending', icon: 'time-outline', color: colors.textMuted, to: '/near', text: `${dash.pendingJobs} tin đang chờ quản trị viên duyệt` })
  }
  return (
    <Section title="Việc cần làm">
      {items.length === 0 ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Ionicons name="checkmark-circle" size={20} color={colors.success} />
          <Text style={styles.muted}>Bạn đã xử lý hết hồ sơ.</Text>
        </View>
      ) : items.map(i => (
        <Pressable key={i.key} style={styles.todo} onPress={() => router.push(i.to as never)}>
          <Ionicons name={i.icon} size={20} color={i.color} />
          <Text style={styles.todoText}>{i.text}</Text>
          <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
        </Pressable>
      ))}
    </Section>
  )
}

/** Tiến độ các tin đang tuyển: đã nhận / cần tuyển, lượt xem, hồ sơ chờ. */
function Progress({ jobs }: { jobs: EmployerStats['jobs'] }) {
  const open = jobs.filter(j => j.status === 'approved' && daysLeft(j.deadline) >= 0 && j.accepted < j.slots)
    .sort((a, b) => b.postedAt.localeCompare(a.postedAt)).slice(0, 5)
  return (
    <Section title="Tin đang tuyển">
      {open.length === 0 ? <Text style={styles.muted}>Chưa có tin nào đang tuyển.</Text> : open.map(j => (
        <Pressable key={j.id} style={{ gap: 4 }} onPress={() => router.push(`/employer/applicants/${j.id}`)}>
          <Text style={styles.recentName} numberOfLines={1}>{j.title}</Text>
          <FilledBar accepted={j.accepted} slots={j.slots} />
          <Text style={styles.muted}>{j.views} lượt xem{j.pending > 0 ? ` · ${j.pending} hồ sơ chờ xử lý` : ''}</Text>
        </Pressable>
      ))}
      <Text style={styles.link} onPress={() => router.push('/employer/stats')}>Xem theo dõi tuyển dụng</Text>
    </Section>
  )
}

const styles = StyleSheet.create({
  hero: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.card, padding: 16, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
  avatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.brand50, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 18, fontWeight: '800', color: colors.text },
  sub: { fontSize: 13, color: colors.textMuted },
  bold: { fontWeight: '700', color: colors.text },
  banner: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', backgroundColor: colors.amberBg, borderWidth: 1, borderColor: colors.amberBorder, borderRadius: radius.md, padding: 12 },
  bannerText: { flex: 1, fontSize: 13, color: colors.amberText, lineHeight: 19 },
  muted: { fontSize: 13, color: colors.textMuted, lineHeight: 18 },
  time: { fontSize: 12, fontWeight: '400', color: colors.textFaint },
  recent: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4 },
  recentName: { fontSize: 15, fontWeight: '700', color: colors.text },
  todo: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 },
  todoText: { flex: 1, fontSize: 14, color: colors.text, lineHeight: 20 },
  link: { fontSize: 14, fontWeight: '700', color: colors.brand700, marginTop: 2 },
})
