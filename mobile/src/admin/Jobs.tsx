import { useCallback, useEffect, useState } from 'react'
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native'
import { Badge, Button, Chip, ErrorBox, Loading } from '../components/ui'
import { adminApi, errorMessage } from '../lib/api'
import { formatDate, formatSalary } from '../lib/format'
import { colors, radius } from '../lib/theme'
import type { AdminReviewJob, JobStatus } from '../lib/types'
import { useReloadOnFocus } from '../lib/useApi'
import ReasonModal from './ReasonModal'

const PAGE = 10
/** Chỉ giữ các dòng đủ dữ liệu (phòng khi máy chủ trả thiếu), tránh làm hỏng cả màn hình. */
const list = (rows: AdminReviewJob[] | null | undefined) => (Array.isArray(rows) ? rows.filter(x => x && x.job) : [])
const TABS: { key: JobStatus; label: string }[] = [
  { key: 'pending', label: 'Chờ duyệt' },
  { key: 'approved', label: 'Đang tuyển' },
  { key: 'rejected', label: 'Bị từ chối' },
]
const FIELD: Record<string, string> = {
  title: 'Tiêu đề', description: 'Mô tả', requirements: 'Yêu cầu', benefits: 'Quyền lợi', salaryMin: 'Lương thấp nhất', salaryMax: 'Lương cao nhất',
  address: 'Địa chỉ', city: 'Thành phố', slots: 'Số lượng', deadline: 'Hạn nộp',
}

/** Duyệt tin tuyển dụng: xem nội dung, duyệt hoặc từ chối tin chờ duyệt, gỡ tin đang hiển thị. */
export default function AdminJobs() {
  const [tab, setTab] = useState<JobStatus>('pending')
  const [items, setItems] = useState<AdminReviewJob[]>([])
  const [page, setPage] = useState(0)
  const [more, setMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState('')
  const [ask, setAsk] = useState<{ job: AdminReviewJob; kind: 'reject' | 'remove' } | null>(null)
  const [busy, setBusy] = useState<number | null>(null)

  const load = useCallback(async (status: JobStatus) => {
    setLoading(true)
    setError('')
    try {
      const rows = list(await adminApi.jobs(status, 1, PAGE))
      setItems(rows)
      setPage(1)
      setMore(rows.length === PAGE)
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void load(tab) }, [tab, load])
  // Hàm phải giữ nguyên giữa các lần vẽ, nếu không màn hình sẽ tự tải lại liên tục
  const reloadOnFocus = useCallback(() => void load(tab), [load, tab])
  useReloadOnFocus(reloadOnFocus)

  async function loadMore() {
    if (!more || loadingMore || loading) return
    setLoadingMore(true)
    try {
      const rows = list(await adminApi.jobs(tab, page + 1, PAGE))
      setItems(prev => [...prev, ...rows])
      setPage(page + 1)
      setMore(rows.length === PAGE)
    } catch {
      setMore(false)
    } finally {
      setLoadingMore(false)
    }
  }

  async function approve(id: number) {
    setBusy(id)
    try {
      await adminApi.approveJob(id)
      setItems(prev => prev.filter(x => x.job.id !== id))
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setBusy(null)
    }
  }

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.tabs}>
        {TABS.map(t => <Chip key={t.key} label={t.label} selected={tab === t.key} onPress={() => setTab(t.key)} />)}
      </View>
      {loading ? <Loading /> : error && !items.length ? <ErrorBox message={error} onRetry={() => void load(tab)} /> : (
        <FlatList
          data={items}
          keyExtractor={x => String(x.job.id)}
          contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40 }}
          refreshControl={<RefreshControl refreshing={false} onRefresh={() => void load(tab)} colors={[colors.brand600]} />}
          onEndReached={() => void loadMore()}
          onEndReachedThreshold={0.4}
          ListEmptyComponent={<Text style={styles.empty}>Không có tin nào.</Text>}
          ListHeaderComponent={error ? <ErrorBox message={error} /> : undefined}
          ListFooterComponent={loadingMore ? <ActivityIndicator color={colors.brand600} /> : undefined}
          renderItem={({ item }) => <JobItem item={item} tab={tab} busy={busy === item.job.id}
            onApprove={() => void approve(item.job.id)} onAsk={kind => setAsk({ job: item, kind })} />}
        />
      )}
      <ReasonModal
        visible={ask != null}
        title={ask?.kind === 'reject' ? 'Từ chối tin' : 'Gỡ tin đang hiển thị'}
        hint={ask ? `${ask.job.job.title} · ${ask.job.job.companyName}. Lý do được gửi cho nhà tuyển dụng.` : undefined}
        minLength={5}
        confirmLabel={ask?.kind === 'reject' ? 'Từ chối' : 'Gỡ tin'}
        danger
        onClose={() => setAsk(null)}
        onConfirm={async reason => {
          const a = ask as NonNullable<typeof ask>
          if (a.kind === 'reject') await adminApi.rejectJob(a.job.job.id, reason)
          else await adminApi.removeJob(a.job.job.id, reason)
          setItems(prev => prev.filter(x => x.job.id !== a.job.job.id))
        }}
      />
    </View>
  )
}

function JobItem({ item, tab, busy, onApprove, onAsk }: {
  item: AdminReviewJob
  tab: JobStatus
  busy: boolean
  onApprove: () => void
  onAsk: (kind: 'reject' | 'remove') => void
}) {
  const [open, setOpen] = useState(false)
  const { job } = item
  return (
    <View style={styles.card}>
      <Text style={styles.title}>{job.title}</Text>
      <Text style={styles.muted}>{job.companyName}{job.companyVerified ? ' · đã xác minh' : ' · chưa xác minh'}</Text>
      <View style={styles.badges}>
        <Badge tone="blue">{job.category}</Badge>
        <Badge tone="slate">{job.city}</Badge>
        {item.edited ? <Badge tone="amber">Tin đã sửa</Badge> : null}
        {item.imageCount > 0 ? <Badge tone="slate">{item.imageCount} ảnh</Badge> : null}
      </View>
      <Text style={styles.salary}>{formatSalary(job)} · {job.slots} người · hạn {job.deadline ? formatDate(job.deadline) : 'chưa rõ'}</Text>
      {item.edited && (item.changes ?? []).length > 0 && (
        <View style={styles.changes}>
          <Text style={styles.changesTitle}>Nội dung đã thay đổi</Text>
          {(item.changes ?? []).map(c => (
            <Text key={c.field} style={styles.muted} numberOfLines={open ? undefined : 2}>
              <Text style={styles.bold}>{FIELD[c.field] ?? c.field}: </Text>{c.before || '(trống)'} → {c.after || '(trống)'}
            </Text>
          ))}
        </View>
      )}
      <Text style={styles.body} numberOfLines={open ? undefined : 4}>{item.description}</Text>
      {open && item.requirements ? <Text style={styles.body}><Text style={styles.bold}>Yêu cầu: </Text>{item.requirements}</Text> : null}
      {open && item.benefits ? <Text style={styles.body}><Text style={styles.bold}>Quyền lợi: </Text>{item.benefits}</Text> : null}
      {open && item.targetMajors ? <Text style={styles.body}><Text style={styles.bold}>Ngành phù hợp: </Text>{item.targetMajors}</Text> : null}
      <Text style={styles.link} onPress={() => setOpen(o => !o)}>{open ? 'Thu gọn' : 'Xem đầy đủ'}</Text>
      {tab === 'pending' && (
        <View style={styles.actions}>
          <Button label="Từ chối" variant="outline" onPress={() => onAsk('reject')} disabled={busy} style={{ flex: 1 }} />
          <Button label="Duyệt tin" onPress={onApprove} busy={busy} style={{ flex: 1 }} />
        </View>
      )}
      {tab === 'approved' && <Button label="Gỡ tin" variant="danger" onPress={() => onAsk('remove')} disabled={busy} />}
    </View>
  )
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', gap: 8, padding: 12, paddingBottom: 0 },
  empty: { textAlign: 'center', color: colors.textMuted, marginTop: 32 },
  card: { backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 14, gap: 6 },
  title: { fontSize: 16, fontWeight: '800', color: colors.text },
  muted: { color: colors.textMuted, fontSize: 13 },
  bold: { color: colors.text, fontWeight: '700' },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  salary: { color: colors.brand700, fontWeight: '700' },
  body: { color: colors.textSoft, fontSize: 14, lineHeight: 20 },
  link: { color: colors.brand700, fontWeight: '700', fontSize: 13 },
  changes: { backgroundColor: colors.amberBg, borderColor: colors.amberBorder, borderWidth: 1, borderRadius: radius.sm, padding: 10, gap: 3 },
  changesTitle: { color: colors.amberText, fontWeight: '700', fontSize: 13 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 4 },
})
