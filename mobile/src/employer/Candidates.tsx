import { Ionicons } from '@expo/vector-icons'
import { router } from 'expo-router'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native'
import Avatar from '../components/Avatar'
import { KindBadge, ShiftStrip } from '../components/Candidate'
import PaymentSheet from '../components/PaymentSheet'
import { Badge, Button, ErrorBox, Loading, SelectField } from '../components/ui'
import { employerApi } from '../lib/api'
import { formatDate } from '../lib/format'
import { educationLine } from '../lib/labels'
import { colors, radius } from '../lib/theme'
import type { CandidateCard, Job, MyJob } from '../lib/types'
import { useReloadOnFocus } from '../lib/useApi'

const PAGE = 10

/** Tin đang tuyển, còn hạn nộp và chưa đủ người: chọn được để xếp ứng viên theo mức phù hợp và để mời ứng tuyển. */
export function openJobs(list: MyJob[] | undefined | null): Job[] {
  const today = new Date().toISOString().slice(0, 10)
  return (list ?? []).filter(m => m.job.status === 'approved' && m.job.deadline >= today && m.accepted < m.job.slots)
    .map(m => m.job)
}

/** Số hồ sơ còn xem được hôm nay, hoặc hạn của gói mở khóa. Xem hết thì có nút mở khóa 24 giờ (10.000 đ). */
export function ViewQuota({ viewsLeft, passUntil, onUnlocked }: { viewsLeft: number; passUntil: string | null; onUnlocked: () => void }) {
  const [paying, setPaying] = useState(false)
  // Trả tiền xong thì đợi người dùng đóng hộp thanh toán mới tải lại trang, để màn hình "thành công" không bị tắt ngang
  const bought = useRef(false)
  function closeSheet() {
    setPaying(false)
    if (!bought.current) return
    bought.current = false
    onUnlocked()
  }
  return (
    <View style={{ gap: 8 }}>
      {passUntil ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Ionicons name="lock-open-outline" size={16} color={colors.success} />
          <Text style={{ fontSize: 13, color: colors.success }}>Xem không giới hạn đến {new Date(passUntil).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })}</Text>
        </View>
      ) : (
        <>
          <Text style={{ fontSize: 13, color: colors.textMuted }}>Hôm nay còn xem được {viewsLeft} hồ sơ</Text>
          {viewsLeft <= 0 && <Button label="Mở khóa 24 giờ · 10.000 đ" icon="lock-open-outline" onPress={() => setPaying(true)} />}
        </>
      )}
      {paying && <PaymentSheet candidatePass onClose={closeSheet} onPaid={() => { bought.current = true }} />}
    </View>
  )
}

/** Tìm ứng viên: chọn một tin đang tuyển thì xếp theo mức phù hợp với tin đó. Mở hồ sơ tính vào giới hạn xem mỗi ngày. */
export default function EmployerCandidates() {
  const jobs = useRef<Job[] | null>(null)
  const [jobList, setJobList] = useState<Job[]>([])
  const [jobId, setJobId] = useState<string | null>(null)
  const [items, setItems] = useState<CandidateCard[]>([])
  const [quota, setQuota] = useState<{ viewsLeft: number; passUntil: string | null } | null>(null)
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const seq = useRef(0)

  useEffect(() => {
    employerApi.jobs().then(r => { jobs.current = openJobs(r); setJobList(openJobs(r)) }).catch(() => undefined)
  }, [])

  const load = useCallback(async (p: number, replace: boolean) => {
    const id = ++seq.current
    setLoading(true)
    setError('')
    try {
      const r = await employerApi.candidates({ jobId: jobId ? Number(jobId) : undefined, page: p, size: PAGE })
      if (id !== seq.current) return
      setItems(cur => (replace ? r.items : [...cur, ...r.items]))
      setTotal(r.total)
      setQuota({ viewsLeft: r.viewsLeft, passUntil: r.passUntil })
      setPage(p)
    } catch (e) {
      if (id === seq.current) setError(e instanceof Error ? e.message : 'Có lỗi xảy ra, vui lòng thử lại.')
    } finally {
      if (id === seq.current) setLoading(false)
    }
  }, [jobId])

  useEffect(() => { void load(1, true) }, [load])

  // Mở một hồ sơ rồi quay lại: cập nhật ngay số lượt còn lại và thẻ "đã xem", vẫn giữ chỗ đang cuộn
  const shownNow = useRef({ jobId, page })
  shownNow.current = { jobId, page }
  const refresh = useCallback(() => {
    const id = seq.current
    const { jobId: job, page: pages } = shownNow.current
    employerApi.candidates({ jobId: job ? Number(job) : undefined, page: 1, size: Math.min(pages * PAGE, 100) })
      .then(r => {
        if (id !== seq.current) return
        const fresh = new Map(r.items.map(c => [c.studentId, c]))
        setItems(cur => cur.map(c => fresh.get(c.studentId) ?? c))
        setQuota({ viewsLeft: r.viewsLeft, passUntil: r.passUntil })
      })
      .catch(() => undefined)
  }, [])
  useReloadOnFocus(refresh)

  return (
    <FlatList
      data={items}
      keyExtractor={c => String(c.studentId)}
      refreshControl={<RefreshControl refreshing={false} onRefresh={() => void load(1, true)} colors={[colors.brand600]} />}
      contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}
      onEndReachedThreshold={0.4}
      onEndReached={() => { if (!loading && !error && items.length < total) void load(page + 1, false) }}
      ListHeaderComponent={(
        <View style={{ gap: 12 }}>
          {quota && (
            <View style={styles.quota}>
              <ViewQuota viewsLeft={quota.viewsLeft} passUntil={quota.passUntil} onUnlocked={() => void load(1, true)} />
            </View>
          )}
          <SelectField label="Phù hợp với tin" value={jobId} onChange={setJobId} placeholder="Tất cả ứng viên"
            options={jobList.map(j => ({ value: String(j.id), label: j.title }))} />
        </View>
      )}
      ListEmptyComponent={loading ? <Loading /> : error ? <ErrorBox message={error} onRetry={() => void load(1, true)} /> : <Text style={styles.empty}>Chưa có ứng viên nào.</Text>}
      ListFooterComponent={<ActivityIndicator color={colors.brand600} style={{ marginVertical: 16, opacity: loading && items.length > 0 ? 1 : 0 }} />}
      renderItem={({ item }) => <Card c={item} jobId={jobId} />}
    />
  )
}

function Card({ c, jobId }: { c: CandidateCard; jobId: string | null }) {
  return (
    <Pressable style={({ pressed }) => [styles.card, pressed && { backgroundColor: colors.brand50 }]}
      onPress={() => router.push({ pathname: '/employer/candidate/[id]', params: { id: String(c.studentId), jobId: jobId ?? '' } })}>
      <View style={styles.top}>
        {c.viewedAt ? <Avatar userId={c.studentId} size={48} /> : <View style={styles.avatar}><Text style={styles.avatarText}>?</Text></View>}
        <View style={{ flex: 1, gap: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <Text style={styles.name}>{c.fullName}</Text>
            <KindBadge kind={c.profileKind} />
          </View>
          <Text style={styles.muted} numberOfLines={1}>{[c.major, c.studyYear ? `năm ${c.studyYear}` : null].filter(Boolean).join(' · ')}</Text>
          {c.viewedAt ? <Text style={styles.muted} numberOfLines={1}>{c.profileKind === 'graduate' ? educationLine(c) : c.profileKind === 'free' ? '' : c.school}</Text> : null}
          <View style={styles.meta}>
            {c.city ? <Text style={styles.small}>{c.city}</Text> : null}
            {c.reviewCount > 0 && c.rating != null ? <Text style={styles.small}>★ {c.rating.toFixed(1)} ({c.reviewCount})</Text> : null}
            <Text style={[styles.small, !c.hasCv && { color: colors.textFaint }]}>{c.hasCv ? 'Có CV' : 'Chưa có CV'}</Text>
          </View>
        </View>
        {c.viewedAt ? <Text style={styles.small}>Đã xem {formatDate(c.viewedAt)}</Text> : null}
      </View>
      {(c.applied || c.reasons.length > 0) && (
        <View style={styles.tags}>
          {c.applied && <Badge tone="amber">Đã ứng tuyển tin này</Badge>}
          {c.reasons.map(x => <Badge key={x} tone="green">{x}</Badge>)}
        </View>
      )}
      {c.skills.length > 0 && (
        <View style={styles.tags}>
          {c.skills.slice(0, 6).map(k => <Badge key={k} tone="slate">{k}</Badge>)}
        </View>
      )}
      <View style={styles.foot}>
        <ShiftStrip shifts={c.shifts} />
        <Text style={styles.open}>{c.viewedAt ? 'Xem hồ sơ' : 'Mở hồ sơ'}</Text>
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  quota: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: 12 },
  empty: { textAlign: 'center', color: colors.textMuted, padding: 32 },
  card: { backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 14, gap: 10 },
  top: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.brand50, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 18, fontWeight: '700', color: colors.brand600 },
  name: { fontSize: 16, fontWeight: '700', color: colors.text },
  muted: { fontSize: 13, color: colors.textMuted },
  small: { fontSize: 12, color: colors.textMuted },
  meta: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 2 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  foot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  open: { fontSize: 14, fontWeight: '700', color: colors.brand700 },
})
