import { router } from 'expo-router'
import { useCallback, useState } from 'react'
import { Alert, FlatList, Linking, Modal, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native'
import JobCard from '../../components/JobCard'
import { Badge, Button, Center, Chip, ErrorBox, Field, Loading, LoginPrompt, ModalSafe, NavBarSpacer, Notice } from '../../components/ui'
import { chatApi, reviewApi, studentApi } from '../../lib/api'
import { formatDate, formatSalary } from '../../lib/format'
import { applicationLabel } from '../../lib/labels'
import { colors, radius } from '../../lib/theme'
import type { MyApplication } from '../../lib/types'
import { useApi, useReloadOnFocus } from '../../lib/useApi'
import { useAuth } from '../../lib/useAuth'
import { reloadSaved, useSaved } from '../../lib/saved'
import EmployerCandidates from '../../employer/Candidates'

const REASONS = [
  'Tôi đã nhận được việc khác',
  'Lịch học thay đổi, không sắp xếp được thời gian',
  'Công việc không như tôi mong đợi',
  'Tôi nộp nhầm tin',
]

/** Nhà tuyển dụng thấy Tìm ứng viên, sinh viên thấy việc của mình. */
export default function MineTab() {
  const { user } = useAuth()
  return user?.role === 'employer' ? <EmployerCandidates /> : <MineScreen />
}

type Tab = 'pending' | 'accepted' | 'saved' | 'rejected' | 'completed' | 'cancelled'

/** Đơn thuộc mục nào: được nhận mà đã làm xong thì nằm ở "Đã hoàn thành", không còn ở "Được nhận". */
function inTab(a: MyApplication, tab: Exclude<Tab, 'saved'>) {
  if (tab === 'completed') return a.status === 'accepted' && !!a.completedAt
  if (tab === 'accepted') return a.status === 'accepted' && !a.completedAt
  return a.status === tab
}

const EMPTY: Record<Tab, string> = {
  pending: 'Không có hồ sơ nào đang chờ nhà tuyển dụng trả lời.',
  accepted: 'Chưa có hồ sơ nào được nhận.',
  saved: 'Chưa lưu việc nào. Bấm biểu tượng trái tim trên thẻ việc làm để lưu.',
  rejected: 'Không có hồ sơ nào bị đánh giá chưa phù hợp.',
  completed: 'Chưa có công việc nào hoàn thành. Làm xong thì xác nhận ở mục Đánh giá, hai bên xác nhận là hoàn thành.',
  cancelled: 'Bạn chưa rút hồ sơ nào.',
}

function MineScreen() {
  const { user } = useAuth()
  const [tab, setTab] = useState<Tab>('pending')
  const list = useApi(() => studentApi.applications(), [], user?.role === 'student')
  useReloadOnFocus(list.reload)
  const { savedJobs } = useSaved()
  if (!user) return <LoginPrompt title="Hãy đăng nhập để xem việc đã ứng tuyển và việc đã lưu" />
  if (user.role !== 'student') return <Center><Text style={{ color: colors.textMuted }}>Chức năng này dành cho tài khoản sinh viên.</Text></Center>
  const apps = list.data ?? []
  const count = (t: Exclude<Tab, 'saved'>) => apps.filter(a => inTab(a, t)).length
  const tabs: { value: Tab; label: string; n: number }[] = [
    { value: 'pending', label: 'Đã ứng tuyển', n: count('pending') },
    { value: 'accepted', label: 'Được nhận', n: count('accepted') },
    { value: 'saved', label: 'Đã lưu', n: savedJobs.length },
    { value: 'rejected', label: 'Chưa phù hợp', n: count('rejected') },
    { value: 'completed', label: 'Đã hoàn thành', n: count('completed') },
    { value: 'cancelled', label: 'Đã rút hồ sơ', n: count('cancelled') },
  ]
  return (
    <View style={{ flex: 1 }}>
      <View style={{ height: 64 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
          {tabs.map(t => <Chip key={t.value} label={`${t.label} (${t.n})`} selected={tab === t.value} onPress={() => setTab(t.value)} />)}
        </ScrollView>
      </View>
      {tab === 'saved' ? <Saved /> : <Applications list={list} status={tab} />}
    </View>
  )
}

/** Việc đã lưu lấy từ kho dùng chung trên máy: bấm lưu ở đâu thì ở đây có ngay, không phải chờ máy chủ. Kéo xuống để đồng bộ lại. */
function Saved() {
  const { savedJobs, loaded } = useSaved()
  if (!loaded) return <Loading />
  return (
    <FlatList
      data={savedJobs}
      keyExtractor={j => String(j.id)}
      renderItem={({ item }) => <JobCard job={item} />}
      refreshControl={<RefreshControl refreshing={false} onRefresh={() => void reloadSaved().catch(() => undefined)} colors={[colors.brand600]} />}
      ListEmptyComponent={<Text style={styles.empty}>{EMPTY.saved}</Text>}
      contentContainerStyle={{ paddingTop: 4, paddingBottom: 24 }}
    />
  )
}

function Applications({ list, status }: { list: ReturnType<typeof useApi<MyApplication[]>>; status: Exclude<Tab, 'saved'> }) {
  const [withdrawing, setWithdrawing] = useState<MyApplication | null>(null)
  const [error, setError] = useState('')
  const [doneBusy, setDoneBusy] = useState<number | null>(null)
  // Việc nào mình đã bấm "Đã làm xong" rồi (lấy từ trang Đánh giá)
  const board = useApi(() => reviewApi.board('student'), [])
  useReloadOnFocus(board.reload)
  const confirmedIds = new Set((board.data?.pending ?? []).filter(e => e.confirmed).map(e => e.id))

  function confirmDone(app: MyApplication) {
    Alert.alert('Đã làm xong?', 'Xác nhận bạn đã làm xong việc này? Bấm rồi không rút lại được.', [
      { text: 'Chưa', style: 'cancel' },
      {
        text: 'Đã làm xong',
        onPress: () => {
          setError('')
          setDoneBusy(app.id)
          reviewApi.confirm(app.id, 'student')
            .then(() => Promise.all([list.reload(), board.reload()]))
            .catch(e => setError(e instanceof Error ? e.message : 'Có lỗi xảy ra, vui lòng thử lại.'))
            .finally(() => setDoneBusy(null))
        },
      },
    ])
  }

  async function openChat(app: MyApplication) {
    setError('')
    try {
      const c = await chatApi.open(app.id)
      router.push(`/chat/${c.id}`)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Có lỗi xảy ra, vui lòng thử lại.')
    }
  }

  const done = useCallback((updated: MyApplication) => {
    list.setData(prev => (prev ? prev.map(a => (a.id === updated.id ? updated : a)) : prev))
    setWithdrawing(null)
  }, [list])

  if (list.loading && !list.data) return <Loading />
  if (list.error && !list.data) return <ErrorBox message={list.error} onRetry={list.reload} />
  return (
    <>
      <FlatList
        data={(list.data ?? []).filter(a => inTab(a, status))}
        keyExtractor={a => String(a.id)}
        refreshControl={<RefreshControl refreshing={false} onRefresh={() => void list.reload()} colors={[colors.brand600]} />}
        ListHeaderComponent={error ? <ErrorBox message={error} /> : undefined}
        ListEmptyComponent={<Text style={styles.empty}>{EMPTY[status]}</Text>}
        contentContainerStyle={{ paddingTop: 4, paddingBottom: 24 }}
        renderItem={({ item: app }) => {
          const st = applicationLabel(app)
          return (
            <View style={styles.card}>
              <Pressable onPress={() => router.push(`/jobs/${app.job.id}`)} style={{ gap: 4 }}>
                <Badge tone={st.tone}>{st.label}</Badge>
                <Text style={styles.title} numberOfLines={2}>{app.job.title}</Text>
                <Text style={styles.company} numberOfLines={1}>{app.job.companyName}</Text>
                <Text style={styles.salary}>{formatSalary(app.job)}</Text>
                <Text style={styles.muted}>Ứng tuyển ngày {formatDate(app.appliedAt)}</Text>
              </Pressable>
              {app.status === 'accepted' && app.completedAt && (
                <Text style={[styles.muted, { marginTop: 8 }]}>Công việc đã hoàn thành ngày {formatDate(app.completedAt)}. Bạn vẫn nhắn tin được với nhà tuyển dụng, và xem đánh giá ở mục Đánh giá.</Text>
              )}
              {app.status === 'accepted' && !app.completedAt && (
                <View style={{ marginTop: 10 }}>
                  <Notice tone="green">
                    Chúc mừng, bạn đã được nhận! Hãy chú ý điện thoại, email và tin nhắn để nhà tuyển dụng liên hệ.
                    {app.contact?.phone ? `\nSố điện thoại: ${app.contact.phone}` : ''}
                    {app.contact?.email ? `\nEmail: ${app.contact.email}` : ''}
                  </Notice>
                  {app.contact?.phone && <Button label="Gọi nhà tuyển dụng" icon="call-outline" variant="outline" style={{ marginTop: 8 }} onPress={() => void Linking.openURL(`tel:${app.contact!.phone}`)} />}
                  {confirmedIds.has(app.id)
                    ? <Text style={[styles.muted, { marginTop: 8 }]}>Bạn đã xác nhận làm xong, chờ nhà tuyển dụng xác nhận.</Text>
                    : <Button label="Đã làm xong" icon="checkmark-done-outline" variant="outline" busy={doneBusy === app.id} style={{ marginTop: 8 }} onPress={() => confirmDone(app)} />}
                </View>
              )}
              {app.feedback ? <Text style={styles.feedback}>Phản hồi: {app.feedback}</Text> : null}
              {app.status === 'cancelled' && app.cancelReason ? <Text style={styles.muted}>Lý do rút: {app.cancelReason}</Text> : null}
              <View style={styles.actions}>
                {app.status !== 'cancelled' && <Button label="Nhắn tin" icon="chatbubble-outline" variant="outline" style={{ flex: 1 }} onPress={() => void openChat(app)} />}
                {app.withdrawable && <Button label="Rút hồ sơ" variant="danger" style={{ flex: 1 }} onPress={() => setWithdrawing(app)} />}
              </View>
            </View>
          )
        }}
      />
      {withdrawing && <WithdrawModal app={withdrawing} onClose={() => setWithdrawing(null)} onDone={done} />}
    </>
  )
}

/** Rút hồ sơ: bắt buộc chọn lý do, lý do được gửi cho nhà tuyển dụng. */
function WithdrawModal({ app, onClose, onDone }: { app: MyApplication; onClose: () => void; onDone: (a: MyApplication) => void }) {
  const [choice, setChoice] = useState('')
  const [other, setOther] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const reason = choice === 'other' ? other.trim() : choice

  async function submit() {
    if (!reason) return setError('Hãy chọn hoặc nhập lý do rút hồ sơ.')
    setBusy(true)
    setError('')
    try {
      onDone(await studentApi.cancel(app.id, reason))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Có lỗi xảy ra, vui lòng thử lại.')
      setBusy(false)
    }
  }

  return (
    <Modal visible animationType="slide" transparent onRequestClose={onClose}>
      <ModalSafe style={{ flex: 1 }}>
      <View style={styles.backdrop}>
        <ScrollView style={styles.sheet} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 12 }}>
          <Text style={styles.sheetTitle}>Rút hồ sơ</Text>
          <Text style={styles.muted}>{app.job.title} - {app.job.companyName}. Lý do sẽ được gửi cho nhà tuyển dụng.</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {REASONS.map(r => <Chip key={r} label={r} selected={choice === r} onPress={() => setChoice(r)} />)}
            <Chip label="Lý do khác" selected={choice === 'other'} onPress={() => setChoice('other')} />
          </View>
          {choice === 'other' && <Field label="Lý do" value={other} onChangeText={setOther} maxLength={300} multiline />}
          {error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button label="Đóng" variant="outline" style={{ flex: 1 }} onPress={onClose} />
            <Button label="Rút hồ sơ" variant="danger" style={{ flex: 1 }} busy={busy} onPress={() => void submit()} />
          </View>
        </ScrollView>
        <NavBarSpacer />
      </View>
      </ModalSafe>
    </Modal>
  )
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 16, paddingBottom: 8 },
  empty: { textAlign: 'center', color: colors.textMuted, padding: 32, lineHeight: 20 },
  card: { backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 14, marginHorizontal: 16, marginBottom: 12 },
  title: { fontSize: 16, fontWeight: '700', color: colors.text, marginTop: 4 },
  company: { fontSize: 14, color: colors.textMuted },
  salary: { fontSize: 15, fontWeight: '700', color: colors.brand700, marginTop: 2 },
  muted: { fontSize: 13, color: colors.textMuted, marginTop: 2 },
  feedback: { fontSize: 14, color: colors.text, marginTop: 10, lineHeight: 20 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 12 },
  backdrop: { flex: 1, backgroundColor: 'rgba(15,23,42,0.45)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.card, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: '85%' },
  sheetTitle: { fontSize: 18, fontWeight: '800', color: colors.text },
})
