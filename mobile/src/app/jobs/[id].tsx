import { Ionicons } from '@expo/vector-icons'
import { router, Stack, useLocalSearchParams } from 'expo-router'
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import Avatar from '../../components/Avatar'
import { usePicker, type Picked } from '../../components/PickerSheet'
import { ActivityIndicator, Image, KeyboardAvoidingView, Linking, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Badge, Button, ErrorBox, Field, ModalSafe, NavBarSpacer, Notice } from '../../components/ui'
import { API_BASE, chatApi, publicApi, studentApi } from '../../lib/api'
import { deadlineText, formatDate, formatSalary, formatWeekly } from '../../lib/format'
import { applicationLabel, EMPLOYMENT_TYPE_LABEL, SHIFT_LABEL, TIER_LABEL } from '../../lib/labels'
import { missingProfileFields } from '../../lib/profile'
import { useSaved } from '../../lib/saved'
import { colors, radius } from '../../lib/theme'
import type { JobDetail } from '../../lib/types'
import { useApi, useReloadOnFocus } from '../../lib/useApi'
import { useAuth } from '../../lib/useAuth'

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  )
}

function Bullets({ items }: { items: string[] }) {
  return (
    <View style={{ gap: 6 }}>
      {items.map((t, i) => (
        <View key={i} style={styles.bulletRow}>
          <Text style={styles.bullet}>•</Text>
          <Text style={styles.body}>{t}</Text>
        </View>
      ))}
    </View>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  )
}

/** Mức độ phù hợp của sinh viên với tin: điểm, điểm cộng và điều còn thiếu. */
function MatchBox({ jobId }: { jobId: number }) {
  const match = useApi(() => studentApi.match(jobId), [jobId])
  // Quay lại từ trang cập nhật hồ sơ thì tính lại mức phù hợp
  useReloadOnFocus(match.reload)
  const m = match.data
  if (!m) return null
  return (
    <Section title="Mức độ phù hợp với bạn">
      <Badge tone={m.score >= 75 ? 'green' : m.score >= 50 ? 'brand' : 'slate'}>Phù hợp {m.score}%</Badge>
      {m.reasons.map(r => <Text key={r} style={[styles.body, { color: colors.success }]}>✓ {r}</Text>)}
      {m.gaps.map(g => <Text key={g} style={[styles.body, { color: colors.warning }]}>! {g}</Text>)}
    </Section>
  )
}

/** Chi tiết một tin tuyển dụng, kèm nút lưu, ứng tuyển và nhắn tin cho sinh viên. */
export default function JobDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { user } = useAuth()
  const student = user?.role === 'student'
  const insets = useSafeAreaInsets()
  const { saved, toggle } = useSaved()
  const [data, setData] = useState<JobDetail | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [applyOpen, setApplyOpen] = useState(false)

  const mine = useApi(() => studentApi.applications(), [id], student)
  const profile = useApi(() => studentApi.profile(), [id], student)
  // Quay lại từ trang Hồ sơ (hoặc sau khi ứng tuyển) thì tải lại ngay, không phải kéo để làm mới
  useReloadOnFocus(() => { if (student) { void profile.reload(); void mine.reload() } })

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setData(await publicApi.job(id))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Có lỗi xảy ra, vui lòng thử lại.')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    void load()
  }, [load])

  if (loading) return <ActivityIndicator style={{ marginTop: 48 }} color={colors.brand600} size="large" />
  if (error || !data) return <ErrorBox message={error || 'Không tìm thấy tin tuyển dụng.'} onRetry={() => void load()} />

  const { job, company } = data
  const weekly = formatWeekly(job.weeklyMin, job.weeklyMax)
  const tier = TIER_LABEL[job.tier]
  const isSaved = saved.includes(job.id)
  const existing = mine.data?.find(a => a.job.id === job.id && a.status !== 'cancelled')
  const missing = profile.data ? missingProfileFields(profile.data) : []
  const needsCv = job.cvRequired && !profile.data?.cvFileName

  async function openChat() {
    try {
      const c = await chatApi.open(existing!.id)
      router.push(`/chat/${c.id}`)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Có lỗi xảy ra, vui lòng thử lại.')
    }
  }

  function actionBar() {
    if (!user) return <Button label="Đăng nhập để ứng tuyển" onPress={() => router.push('/login')} />
    if (!student) return <Text style={styles.muted}>Ứng tuyển dành cho tài khoản sinh viên.</Text>
    if (mine.loading && !mine.data) return <ActivityIndicator color={colors.brand600} />
    if (existing) {
      const st = applicationLabel(existing)
      return (
        <View style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text style={styles.body}>Bạn đã ứng tuyển việc này:</Text>
            <Badge tone={st.tone}>{st.label}</Badge>
          </View>
          {existing.completedAt ? <Text style={styles.muted}>Bạn đã làm xong việc này. Muốn làm lại thì nhắn tin với nhà tuyển dụng, không cần nộp hồ sơ lại.</Text> : null}
          <Button label="Nhắn tin với nhà tuyển dụng" icon="chatbubble-outline" onPress={() => void openChat()} />
        </View>
      )
    }
    if (data!.filled) return <Text style={styles.muted}>Tin đã nhận đủ số lượng cần tuyển.</Text>
    if (missing.length > 0) {
      return (
        <View style={{ gap: 8 }}>
          <Notice>Hãy cập nhật hồ sơ trước khi ứng tuyển. Còn thiếu: {missing.join(', ')}.</Notice>
          <Button label="Cập nhật hồ sơ" onPress={() => router.push('/profile')} />
        </View>
      )
    }
    return <Button label="Ứng tuyển ngay" icon="paper-plane-outline" onPress={() => setApplyOpen(true)} />
  }

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen
        options={{
          headerRight: () => student ? (
            <Pressable onPress={() => void toggle(job)} hitSlop={10} accessibilityLabel={isSaved ? 'Bỏ lưu việc' : 'Lưu việc'}>
              <Ionicons name={isSaved ? 'heart' : 'heart-outline'} size={26} color="#fff" />
            </Pressable>
          ) : null,
        }}
      />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 24, gap: 12 }}>
        {data.imageCount > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
            {Array.from({ length: data.imageCount }, (_, i) => (
              <Image key={i} source={{ uri: `${API_BASE}${publicApi.jobImagePath(job.id, i)}` }} style={styles.photo} resizeMode="contain" />
            ))}
          </ScrollView>
        )}

        <View style={styles.card}>
          {tier && <Badge tone={job.tier === 'urgent' ? 'red' : 'amber'}>{tier}</Badge>}
          <Text style={styles.title}>{job.title}</Text>
          <Pressable onPress={() => router.push(`/companies/${company.id}`)}>
            <Text style={[styles.company, { color: colors.brand700 }]}>{company.name}{company.verified ? '  ✓ Đã xác minh' : ''}  ›</Text>
          </Pressable>
          <Text style={styles.salary}>{formatSalary(job)}</Text>
          {weekly && <Text style={styles.muted}>Ước tính khoảng {weekly}</Text>}
          {data.filled && <Text style={styles.filled}>Tin đã nhận đủ số lượng cần tuyển.</Text>}
        </View>

        {student && <MatchBox jobId={job.id} />}

        <Section title="Thông tin chung">
          <Row label="Hình thức" value={EMPLOYMENT_TYPE_LABEL[job.employmentType]} />
          <Row label="Ngành nghề" value={job.category} />
          <Row label="Địa điểm" value={[job.address, job.city].filter(Boolean).join(', ')} />
          {job.shifts.length > 0 && <Row label="Ca làm" value={job.shifts.map(s => SHIFT_LABEL[s]).join(', ')} />}
          <Row label="Số lượng" value={`${job.slots} người`} />
          <Row label="Hạn nộp" value={`${formatDate(job.deadline)} (${job.status === 'closed' ? 'Đã đóng' : deadlineText(job.deadline)})`} />
          <Row label="Yêu cầu CV" value={job.cvRequired ? 'Phải có file CV' : 'Không cần CV'} />
          {job.latitude != null && job.longitude != null && (
            <Button label="Chỉ đường" icon="navigate-outline" variant="outline"
              onPress={() => void Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${job.latitude},${job.longitude}`)} />
          )}
        </Section>

        {data.description.trim() !== '' && <Section title="Mô tả công việc"><Text style={styles.body}>{data.description}</Text></Section>}
        {data.requirements.length > 0 && <Section title="Yêu cầu"><Bullets items={data.requirements} /></Section>}
        {data.benefits.length > 0 && <Section title="Quyền lợi"><Bullets items={data.benefits} /></Section>}

        {student && <ReportJob jobId={job.id} />}

        <Section title="Nhà tuyển dụng">
          <Pressable style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }} onPress={() => router.push(`/companies/${company.id}`)}>
            <Avatar userId={company.id} size={52} role="employer" />
            <Text style={[styles.companyName, { flex: 1 }]}>{company.name}</Text>
          </Pressable>
          {company.industry && <Text style={styles.muted}>{company.industry}</Text>}
          {company.description && <Text style={[styles.body, { marginTop: 6 }]}>{company.description}</Text>}
        </Section>
      </ScrollView>

      <View style={[styles.bar, { paddingBottom: 12 + insets.bottom }]}>{actionBar()}</View>

      {applyOpen && (
        <ApplyModal
          title={job.title}
          company={company.name}
          jobId={job.id}
          cvRequired={job.cvRequired}
          cvFileName={profile.data?.cvFileName ?? null}
          needsCv={needsCv}
          onClose={() => setApplyOpen(false)}
          onDone={() => { setApplyOpen(false); void mine.reload() }}
        />
      )}
    </View>
  )
}

/** Báo xấu tin tuyển dụng cho quản trị viên (mỗi tin một lần), bắt buộc nêu lý do. */
function ReportJob({ jobId }: { jobId: number }) {
  const state = useApi(() => studentApi.reportState(jobId), [jobId])
  const [open, setOpen] = useState(false)
  const { pick, sheet } = usePicker()
  const [images, setImages] = useState<Picked[]>([])
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  if (state.data?.reported) return <Text style={styles.muted}>Bạn đã báo xấu tin này. Quản trị viên sẽ xem xét.</Text>

  async function submit() {
    if (reason.trim().length < 10) return setError('Vui lòng nêu rõ lý do (tối thiểu 10 ký tự).')
    setBusy(true)
    setError('')
    try {
      await studentApi.reportJob(jobId, reason.trim(), images)
      state.setData(() => ({ reported: true }))
      setOpen(false)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Có lỗi xảy ra, vui lòng thử lại.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Pressable onPress={() => setOpen(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'center', padding: 8 }}>
        <Ionicons name="flag-outline" size={18} color={colors.textMuted} />
        <Text style={styles.muted}>Báo xấu tin này</Text>
      </Pressable>
      {open && (
        <Modal visible animationType="slide" transparent onRequestClose={() => setOpen(false)}>
          <ModalSafe style={{ flex: 1 }}>
          <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <ScrollView style={styles.sheet} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 12 }}>
              <Text style={styles.sheetTitle}>Báo xấu tin tuyển dụng</Text>
              <Text style={styles.muted}>Tin lừa đảo, thông tin sai, đòi tiền ứng viên... Quản trị viên sẽ xem xét và gỡ tin nếu đúng.</Text>
              <Field label="Lý do" value={reason} onChangeText={setReason} multiline maxLength={1000} />
              {images.map((f, i) => <Text key={i} style={{ color: colors.brand700, fontSize: 13 }} onPress={() => setImages(list => list.filter((_, j) => j !== i))}>{f.name}  ✕</Text>)}
              {images.length < 3 && (
                <Button label="Thêm ảnh minh chứng (không bắt buộc)" icon="camera-outline" variant="outline"
                  onPress={() => void pick(false).then(f => { if (f) setImages(list => [...list, f]) }).catch(e => setError(e instanceof Error ? e.message : 'Không chọn được ảnh.'))} />
              )}
              {error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Button label="Đóng" variant="outline" style={{ flex: 1 }} onPress={() => setOpen(false)} />
                <Button label="Gửi báo xấu" variant="danger" style={{ flex: 1 }} busy={busy} onPress={() => void submit()} />
              </View>
            </ScrollView>
            <NavBarSpacer />
          </KeyboardAvoidingView>
          </ModalSafe>
        </Modal>
      )}
      {sheet}
    </>
  )
}

/** Hộp ứng tuyển: lời nhắn cho nhà tuyển dụng (không bắt buộc), CV được gửi kèm nếu có. */
function ApplyModal({ title, company, jobId, cvRequired, cvFileName, needsCv, onClose, onDone }: {
  title: string
  company: string
  jobId: number
  cvRequired: boolean
  cvFileName: string | null
  needsCv: boolean
  onClose: () => void
  onDone: () => void
}) {
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit() {
    setBusy(true)
    setError('')
    try {
      await studentApi.apply(jobId, message.trim() || undefined)
      onDone()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Có lỗi xảy ra, vui lòng thử lại.')
      setBusy(false)
    }
  }

  return (
    <Modal visible animationType="slide" transparent onRequestClose={onClose}>
      <ModalSafe style={{ flex: 1 }}>
      <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView style={styles.sheet} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 12 }}>
          <Text style={styles.sheetTitle}>Ứng tuyển</Text>
          <Text style={styles.muted}>{title} - {company}</Text>
          <View style={styles.cvBox}>
            <Ionicons name="document-text-outline" size={20} color={colors.brand600} />
            <Text style={[styles.body, { flex: 1 }]}>
              {cvFileName ? `CV gửi kèm: ${cvFileName}` : cvRequired ? 'Tin này yêu cầu CV nhưng bạn chưa có CV trong hồ sơ.' : 'Bạn chưa có CV, hồ sơ sẽ gửi không kèm CV.'}
            </Text>
          </View>
          {needsCv && <Notice>Hãy tải CV (PDF) lên trong Hồ sơ rồi quay lại ứng tuyển.</Notice>}
          <Field label="Lời nhắn cho nhà tuyển dụng" value={message} onChangeText={setMessage} maxLength={500} multiline placeholder="Không bắt buộc" />
          {error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button label="Đóng" variant="outline" style={{ flex: 1 }} onPress={onClose} />
            {needsCv
              ? <Button label="Mở hồ sơ" style={{ flex: 1 }} onPress={() => { onClose(); router.push('/profile') }} />
              : <Button label="Gửi hồ sơ" style={{ flex: 1 }} busy={busy} onPress={() => void submit()} />}
          </View>
        </ScrollView>
        <NavBarSpacer />
      </KeyboardAvoidingView>
      </ModalSafe>
    </Modal>
  )
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 16, gap: 4 },
  section: { backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 16, gap: 8 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.text, marginBottom: 2 },
  title: { fontSize: 20, fontWeight: '800', color: colors.text, marginTop: 4 },
  company: { fontSize: 15, color: colors.textMuted },
  companyName: { fontSize: 15, fontWeight: '700', color: colors.text },
  salary: { fontSize: 17, fontWeight: '800', color: colors.brand700, marginTop: 6 },
  muted: { fontSize: 13, color: colors.textMuted },
  filled: { fontSize: 13, color: colors.warning, marginTop: 6 },
  body: { fontSize: 14, color: colors.text, lineHeight: 21, flexShrink: 1 },
  bulletRow: { flexDirection: 'row', gap: 8 },
  bullet: { color: colors.brand600, fontSize: 14, lineHeight: 21 },
  infoRow: { flexDirection: 'row', gap: 12 },
  infoLabel: { width: 84, fontSize: 14, color: colors.textMuted },
  infoValue: { flex: 1, fontSize: 14, color: colors.text, fontWeight: '500' },
  bar: { backgroundColor: colors.card, borderTopWidth: 1, borderTopColor: colors.border, paddingHorizontal: 16, paddingTop: 12 },
  backdrop: { flex: 1, backgroundColor: 'rgba(15,23,42,0.45)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.card, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: '85%' },
  sheetTitle: { fontSize: 18, fontWeight: '800', color: colors.text },
  photo: { width: 260, height: 170, borderRadius: radius.md, backgroundColor: colors.border },
  cvBox: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.brand50, borderRadius: 10, padding: 12 },
})
