import { Ionicons } from '@expo/vector-icons'
import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'
import { Alert, FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native'
import { FilledBar } from '../components/Candidate'
import PaymentSheet from '../components/PaymentSheet'
import { Badge, Button, Chip, ErrorBox, Loading } from '../components/ui'
import { employerApi } from '../lib/api'
import { daysLeft, formatDate, formatMoney, formatSalary } from '../lib/format'
import { JOB_STATUS, JOB_TIER } from '../lib/labels'
import { colors, radius } from '../lib/theme'
import type { Job, JobStatus, MyJob } from '../lib/types'
import { useApi, useReloadOnFocus } from '../lib/useApi'

/** Trạng thái hiển thị: tin đã duyệt nhưng quá hạn nộp thì tính là hết hạn, còn hạn mà nhận đủ người thì là đã đủ người. */
type View_ = JobStatus | 'expired' | 'filled'

function viewOf({ job, accepted }: MyJob): View_ {
  if (job.status !== 'approved') return job.status ?? 'pending'
  if (daysLeft(job.deadline) < 0) return 'expired'
  return accepted >= job.slots ? 'filled' : 'approved'
}

const TABS: { value: View_ | 'all'; label: string }[] = [
  { value: 'approved', label: 'Đang tuyển' },
  { value: 'pending', label: 'Chờ duyệt' },
  { value: 'awaiting_payment', label: 'Chờ thanh toán' },
  { value: 'filled', label: 'Đã đủ người' },
  { value: 'expired', label: 'Hết hạn' },
  { value: 'closed', label: 'Đã đóng' },
  { value: 'rejected', label: 'Bị từ chối' },
  { value: 'all', label: 'Tất cả' },
]

/** Tin tuyển dụng của tôi: lọc theo trạng thái, thanh toán, sửa, đóng tin, mở danh sách ứng viên. */
export default function EmployerJobs() {
  const jobs = useApi(() => employerApi.jobs(), [])
  useReloadOnFocus(jobs.reload)
  // Mặc định mở "Đang tuyển". Bấm từ thông báo thì có ?tab=<trạng thái>, dùng xong xóa đi để lần sau bấm lại vẫn nhận
  const [tab, setTab] = useState<View_ | 'all'>('approved')
  const { tab: wanted } = useLocalSearchParams<{ tab?: string }>()
  useEffect(() => {
    const asked = TABS.find(t => t.value === wanted)?.value
    if (!asked) return
    setTab(asked)
    router.setParams({ tab: undefined })
  }, [wanted])
  const [paying, setPaying] = useState<number | null>(null)
  const [actionError, setActionError] = useState('')

  if (jobs.loading && !jobs.data) return <Loading />
  if (jobs.error && !jobs.data) return <ErrorBox message={jobs.error} onRetry={jobs.reload} />
  const list = jobs.data ?? []
  const countOf = (value: View_ | 'all') => (value === 'all' ? list.length : list.filter(m => viewOf(m) === value).length)
  // Mục đang chọn không còn tin nào (mục đó bị ẩn) thì về "Đang tuyển"
  const current = tab !== 'all' && countOf(tab) === 0 ? 'approved' : tab
  const shown = current === 'all' ? list : list.filter(m => viewOf(m) === current)

  function confirmClose(job: Job) {
    const label = job.status === 'awaiting_payment' ? 'Hủy tin' : 'Đóng tin'
    Alert.alert(label, `${label} "${job.title}"? Tin sẽ không còn nhận hồ sơ.`, [
      { text: 'Giữ lại', style: 'cancel' },
      {
        text: label, style: 'destructive',
        onPress: () => {
          setActionError('')
          employerApi.closeJob(job.id)
            .then(updated => jobs.setData(all => all?.map(m => (m.job.id === job.id ? { ...m, job: updated } : m)) ?? null))
            .catch(e => setActionError(e instanceof Error ? e.message : 'Có lỗi xảy ra, vui lòng thử lại.'))
        },
      },
    ])
  }

  return (
    <View style={{ flex: 1 }}>
      <View style={{ padding: 16, paddingBottom: 4 }}>
        <Button label="Đăng tin mới" icon="add" onPress={() => router.push('/employer/job-form')} />
      </View>
      {list.length > 0 && (
        <View style={{ height: 60 }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
          {TABS.map(t => {
            const count = countOf(t.value)
            // "Đang tuyển" và "Tất cả" luôn hiện, mục khác chỉ hiện khi có tin
            if (t.value !== 'all' && t.value !== 'approved' && count === 0) return null
            return <Chip key={t.value} label={`${t.label} (${count})`} selected={current === t.value} onPress={() => setTab(t.value)} />
          })}
          </ScrollView>
        </View>
      )}
      {actionError ? <ErrorBox message={actionError} /> : null}
      <FlatList
        data={shown}
        keyExtractor={m => String(m.job.id)}
        refreshControl={<RefreshControl refreshing={false} onRefresh={() => void jobs.reload()} colors={[colors.brand600]} />}
        contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}
        ListEmptyComponent={<Text style={styles.empty}>{list.length ? (current === 'approved' ? 'Không có tin nào đang tuyển.' : 'Không có tin nào.') :'Bạn chưa đăng tin nào. Bấm "Đăng tin mới" để bắt đầu.'}</Text>}
        renderItem={({ item }) => <JobRow item={item} onPay={() => setPaying(item.job.id)} onClose={() => confirmClose(item.job)} />}
      />
      {paying != null && <PaymentSheet jobId={paying} onClose={() => { setPaying(null); void jobs.reload() }} onPaid={() => void jobs.reload()} />}
    </View>
  )
}

function JobRow({ item, onPay, onClose }: { item: MyJob; onPay: () => void; onClose: () => void }) {
  const { job, applicants, accepted } = item
  const view = viewOf(item)
  const s = view === 'expired' ? { label: 'Hết hạn', tone: 'slate' as const }
    : view === 'filled' ? { label: 'Đã đủ người', tone: 'blue' as const }
    : JOB_STATUS[job.status ?? 'pending']
  const isPublic = job.status === 'approved' || job.status === 'closed'
  const left = daysLeft(job.deadline)
  const canEdit = job.status === 'pending' || job.status === 'rejected' || job.status === 'awaiting_payment'
  const canClose = job.status === 'approved' || job.status === 'awaiting_payment'
  const dim = view === 'expired' || view === 'closed'

  return (
    <View style={[styles.card, dim && { opacity: 0.75 }]}>
      <Pressable disabled={!isPublic} onPress={() => router.push(`/jobs/${job.id}`)}>
        <Text style={styles.title}>{job.title}</Text>
      </Pressable>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
        <Badge tone={s.tone}>{s.label}</Badge>
        {job.tier !== 'standard' && <Badge tone={job.tier === 'urgent' ? 'red' : 'amber'}>{JOB_TIER[job.tier].label}</Badge>}
        {job.freePost && <Badge tone="slate">Tin miễn phí</Badge>}
      </View>
      <Text style={styles.salary}>{formatSalary(job)}</Text>
      <View style={styles.meta}>
        <Ionicons name="location-outline" size={14} color={colors.textMuted} />
        <Text style={styles.muted}>{job.city}</Text>
        <Ionicons name="calendar-outline" size={14} color={colors.textMuted} style={{ marginLeft: 8 }} />
        <Text style={[styles.muted, view === 'approved' && left <= 3 && { color: colors.danger, fontWeight: '700' }]}>
          {formatDate(job.deadline)}{view === 'approved' ? ` · ${left === 0 ? 'hết hạn hôm nay' : `còn ${left} ngày`}` : ''}
        </Text>
      </View>
      {(job.status === 'rejected' || job.status === 'closed') && job.rejectReason ? <Text style={styles.reason}>Lý do: {job.rejectReason}</Text> : null}
      {job.status === 'awaiting_payment' && <Text style={styles.pay}>Đã được duyệt. Thanh toán {formatMoney(job.price ?? 0)} đ để tin hiển thị.</Text>}
      <View style={{ marginTop: 10 }}><FilledBar accepted={accepted} slots={job.slots} /></View>
      <View style={styles.actions}>
        {job.status === 'awaiting_payment'
          ? <Button label="Thanh toán" style={{ flex: 1 }} onPress={onPay} />
          : <Button label={`Ứng viên (${applicants})`} icon="people-outline" variant="outline" style={{ flex: 1 }} onPress={() => router.push(`/employer/applicants/${job.id}`)} />}
        {canEdit && <Button label="Sửa" icon="create-outline" variant="outline" onPress={() => router.push({ pathname: '/employer/job-form', params: { id: String(job.id) } })} />}
        {canClose && <Button label={job.status === 'awaiting_payment' ? 'Hủy tin' : 'Đóng'} variant="danger" onPress={onClose} />}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  tabs: { gap: 8, paddingHorizontal: 16, paddingVertical: 8, alignItems: 'center' },
  empty: { textAlign: 'center', color: colors.textMuted, padding: 32, lineHeight: 20 },
  card: { backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 14 },
  title: { fontSize: 16, fontWeight: '700', color: colors.text },
  salary: { fontSize: 14, fontWeight: '700', color: colors.brand700, marginTop: 8 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  muted: { fontSize: 13, color: colors.textMuted },
  reason: { fontSize: 13, color: colors.danger, marginTop: 6 },
  pay: { fontSize: 13, color: colors.brand700, marginTop: 6 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 12 },
})
